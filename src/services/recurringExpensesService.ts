import { supabase } from '@/services/supabaseClient';
import { getRecurringImage } from '@/services/recurringImageStorage';
import type { RemotePayment } from '@/services/recurringPaymentsStorage';
import type { Frequency } from '@/utils/recurrence';
import { nextOccurrenceAfter, scheduleNextDue } from '@/utils/recurrence';
import { localDateKey } from '@/utils/localDate';

export type PaymentMethod = 'boleto' | 'pix' | 'auto_debit';

export const PAYMENT_METHODS: readonly { key: PaymentMethod; label: string }[] = [
  { key: 'boleto', label: 'Boleto' },
  { key: 'pix', label: 'Pix' },
  { key: 'auto_debit', label: 'Débito automático' },
];

export const paymentMethodLabel = (method: PaymentMethod) =>
  PAYMENT_METHODS.find((option) => option.key === method)?.label ?? 'Boleto';

export type RecurringExpense = {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  frequency: Frequency;
  intervalCount: number;
  paymentMethod: PaymentMethod;
  startDate: string; // âncora da recorrência (YYYY-MM-DD)
  nextDueDate: string; // vencimento ainda não pago
  endDate: string | null;
  isActive: boolean;
  imageUri: string | null; // arquivo local, nunca vai para o banco
};

export type RecurringExpenseInput = {
  name: string;
  amount: number;
  categoryId: string;
  frequency: Frequency;
  paymentMethod: PaymentMethod;
  startDate: string;
};

type Row = {
  id: string;
  name: string;
  amount: number | string;
  category_id: string;
  frequency: Frequency;
  interval_count: number;
  payment_method: PaymentMethod;
  start_date: string;
  next_due_date: string;
  end_date: string | null;
  is_active: boolean;
};

const COLUMNS =
  'id,name,amount,category_id,frequency,interval_count,payment_method,start_date,next_due_date,end_date,is_active';

const SQL_HINT = 'Rode o SQL 20261218_recurring_expenses.sql no Supabase.';

function failure(error: { message: string; code?: string }, action: string): Error {
  if (error.message.includes('payment_method')) {
    return new Error(`Falta a coluna payment_method em recurring_expenses. ${SQL_HINT}`);
  }
  if (error.message.includes('pay_recurring_expense')) {
    return new Error(`Falta a função de pagamento no banco. ${SQL_HINT}`);
  }
  if (error.code === '23502' && error.message.includes('account_id')) {
    return new Error(`A conta ainda é obrigatória em recurring_expenses. ${SQL_HINT}`);
  }
  if (error.code === 'PGRST116') return new Error('Despesa não encontrada. Ela pode ter sido excluída.');
  return new Error(`Falha ao ${action}: ${error.message}`);
}

const toExpense = (userId: string, row: Row): RecurringExpense => ({
  id: row.id,
  name: row.name,
  amount: Number(row.amount),
  categoryId: row.category_id,
  frequency: row.frequency,
  intervalCount: row.interval_count,
  paymentMethod: row.payment_method,
  startDate: row.start_date,
  nextDueDate: row.next_due_date,
  endDate: row.end_date,
  isActive: row.is_active,
  imageUri: getRecurringImage(userId, row.id),
});

function validate(input: RecurringExpenseInput) {
  if (!input.name.trim()) throw new Error('Informe o nome da despesa.');
  if (!(input.amount > 0)) throw new Error('O valor precisa ser maior que zero.');
  if (!input.categoryId) throw new Error('Escolha uma categoria.');
  if (!input.startDate) throw new Error('Informe a data do primeiro vencimento.');
}

export async function fetchRecurringExpenses(userId: string): Promise<RecurringExpense[]> {
  const { data, error } = await supabase
    .from('recurring_expenses')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw failure(error, 'carregar as despesas recorrentes');
  return (data as unknown as Row[]).map((row) => toExpense(userId, row));
}

export async function createRecurringExpense(userId: string, input: RecurringExpenseInput): Promise<RecurringExpense> {
  validate(input);
  const today = localDateKey(new Date());
  const { data, error } = await supabase
    .from('recurring_expenses')
    .insert({
      user_id: userId,
      name: input.name.trim(),
      amount: input.amount,
      category_id: input.categoryId,
      frequency: input.frequency,
      interval_count: 1,
      payment_method: input.paymentMethod,
      start_date: input.startDate,
      // Primeiro vencimento no futuro (ou hoje): ele mesmo. Data passada: próxima ocorrência.
      next_due_date: scheduleNextDue(input.startDate, input.frequency, 1, today),
      is_active: true,
    })
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'criar a despesa recorrente');
  return toExpense(userId, data as unknown as Row);
}

/*
 * Edita a mesma linha (mesmo id): ocorrências já pagas continuam apontando para ela.
 * O vencimento só é recalculado quando a frequência ou a data de início mudam.
 */
export async function updateRecurringExpense(
  userId: string,
  current: RecurringExpense,
  input: RecurringExpenseInput,
): Promise<RecurringExpense> {
  validate(input);
  const scheduleChanged = input.frequency !== current.frequency || input.startDate !== current.startDate;
  const nextDue = scheduleChanged
    ? scheduleNextDue(input.startDate, input.frequency, current.intervalCount, localDateKey(new Date()))
    : current.nextDueDate;

  const { data, error } = await supabase
    .from('recurring_expenses')
    .update({
      name: input.name.trim(),
      amount: input.amount,
      category_id: input.categoryId,
      frequency: input.frequency,
      payment_method: input.paymentMethod,
      start_date: input.startDate,
      next_due_date: nextDue,
    })
    .eq('id', current.id)
    .eq('user_id', userId)
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'salvar a despesa recorrente');
  return toExpense(userId, data as unknown as Row);
}

export type StatusAction = 'pause' | 'resume' | 'end';

/*
 * Pausar: is_active = false, sem término. Encerrar: is_active = false + end_date = hoje
 * (nunca antes de start_date: o banco recusa um término anterior ao início, o que acontece
 * quando a despesa foi cadastrada com o primeiro vencimento no futuro).
 * Retomar: reativa, limpa o término e pula para a próxima ocorrência de hoje em diante
 * (vencimentos perdidos durante a pausa não viram dívida atrasada).
 */
export async function changeRecurringStatus(
  userId: string,
  current: RecurringExpense,
  action: StatusAction,
): Promise<RecurringExpense> {
  const today = localDateKey(new Date());
  const values =
    action === 'pause'
      ? { is_active: false }
      : action === 'end'
        ? { is_active: false, end_date: today < current.startDate ? current.startDate : today }
        : {
            is_active: true,
            end_date: null,
            next_due_date: scheduleNextDue(current.startDate, current.frequency, current.intervalCount, today),
          };

  const { data, error } = await supabase
    .from('recurring_expenses')
    .update(values)
    .eq('id', current.id)
    .eq('user_id', userId)
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'alterar a situação da despesa');
  return toExpense(userId, data as unknown as Row);
}

/*
 * Exclui só a configuração e as ocorrências dela. Movimentações financeiras já
 * geradas NÃO são apagadas: o vínculo fica no lado da ocorrência (transaction_id).
 */
export async function deleteRecurringExpense(userId: string, id: string): Promise<void> {
  const occurrences = await supabase
    .from('recurring_expense_occurrences')
    .delete()
    .eq('recurring_expense_id', id)
    .eq('user_id', userId);
  if (occurrences.error) throw failure(occurrences.error, 'excluir as ocorrências');

  const { error } = await supabase.from('recurring_expenses').delete().eq('id', id).eq('user_id', userId);
  if (error) throw failure(error, 'excluir a despesa recorrente');
}

/* ---------- Pagamento ---------- */

export type PaidOccurrence = {
  occurrenceId: string;
  dueDate: string;
  amount: number;
  paidAt: string;
  nextDueDate: string;
  isActive: boolean;
};

// Chamada atômica no banco: registra a ocorrência paga e avança o vencimento.
export async function payRecurringExpense(expense: RecurringExpense): Promise<PaidOccurrence> {
  const paidAt = new Date().toISOString();
  const nextDue = nextOccurrenceAfter(expense.startDate, expense.frequency, expense.intervalCount, expense.nextDueDate);

  const { data, error } = await supabase.rpc('pay_recurring_expense', {
    p_expense_id: expense.id,
    p_due_date: expense.nextDueDate,
    p_next_due_date: nextDue,
    p_amount: expense.amount,
    p_paid_at: paidAt,
  });
  if (error) {
    if (error.message.includes('ALREADY_PROCESSED')) throw new AlreadyProcessedError();
    if (error.message.includes('NOT_ACTIVE')) throw new Error('Esta despesa está pausada ou encerrada.');
    if (error.message.includes('NOT_FOUND')) throw new Error('Despesa não encontrada. Ela pode ter sido excluída.');
    if (error.message.includes('NOT_AUTHENTICATED')) throw new Error('Sessão expirada. Entre novamente.');
    throw failure(error, 'registrar o pagamento');
  }

  const result = data as { occurrence_id: string; next_due_date: string; is_active: boolean };
  return {
    occurrenceId: result.occurrence_id,
    dueDate: expense.nextDueDate,
    amount: expense.amount,
    paidAt,
    nextDueDate: result.next_due_date,
    isActive: result.is_active,
  };
}

// O vencimento já foi pago (outro aparelho, toque duplo ou resposta perdida): nada foi duplicado.
export class AlreadyProcessedError extends Error {
  constructor() {
    super('Este vencimento já foi registrado como pago.');
    this.name = 'AlreadyProcessedError';
  }
}

type PaidRow = {
  id: string;
  recurring_expense_id: string;
  due_date: string;
  amount: number | string;
  paid_at: string | null;
  created_at: string;
};

const PAGE_SIZE = 1000;

/*
 * Todas as ocorrências pagas do usuário (fonte da verdade para reconciliar o histórico local).
 * Paginado com ordem estável (vencimento + id) para não pular nem repetir linhas entre páginas.
 */
export async function fetchPaidOccurrences(userId: string): Promise<RemotePayment[]> {
  const result: RemotePayment[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('recurring_expense_occurrences')
      .select('id,recurring_expense_id,due_date,amount,paid_at,created_at')
      .eq('user_id', userId)
      .eq('status', 'paid')
      .order('due_date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw failure(error, 'conferir os pagamentos');

    const rows = data as unknown as PaidRow[];
    for (const row of rows) {
      result.push({
        id: row.id,
        expenseId: row.recurring_expense_id,
        dueDate: row.due_date,
        paidAt: row.paid_at ?? row.created_at,
        amount: Number(row.amount),
        categoryId: null, // quem chama completa com a categoria atual da despesa
        categoryName: null,
      });
    }
    if (rows.length < PAGE_SIZE) return result;
  }
}
