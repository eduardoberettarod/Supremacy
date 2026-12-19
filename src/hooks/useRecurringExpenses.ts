import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { refreshTransactions } from '@/hooks/useTransactions';
import { deleteRecurringImage, saveRecurringImage } from '@/services/recurringImageStorage';
import * as service from '@/services/recurringExpensesService';
import type { RecurringExpense, RecurringExpenseInput, StatusAction } from '@/services/recurringExpensesService';
import { registerOccurrenceTransaction } from '@/services/recurringTransactionsService';
import { ensureDefaultAccount } from '@/services/transactionsService';
import * as payments from '@/services/recurringPaymentsStorage';
import type { PaymentsByExpense, RecurringPayment, RemotePayment } from '@/services/recurringPaymentsStorage';

type State = { expenses: RecurringExpense[]; payments: PaymentsByExpense };

/*
 * Reconcilia o histórico local com as ocorrências pagas do Supabase (fonte da verdade).
 * Recupera pagamentos que o banco registrou mas o aparelho não chegou a gravar (app fechado
 * no meio da operação, resposta perdida, armazenamento limpo). Se o banco estiver
 * inacessível, devolve o histórico local como está e marca failed.
 */
async function syncHistory(
  userId: string,
  expenses: readonly RecurringExpense[],
  remote?: readonly RemotePayment[],
): Promise<{ history: PaymentsByExpense; failed: boolean }> {
  try {
    const paid = remote ?? (await service.fetchPaidOccurrences(userId));
    const categoryByExpense = new Map(expenses.map((expense) => [expense.id, expense.categoryId]));
    const { history } = await payments.reconcilePayments(
      userId,
      paid.map((item) => ({ ...item, categoryId: item.categoryId ?? categoryByExpense.get(item.expenseId) ?? null })),
    );
    return { history, failed: false };
  } catch {
    return { history: await payments.readAllPayments(userId), failed: true };
  }
}

async function fetchState(userId: string): Promise<State> {
  // A falha na busca das ocorrências não derruba a tela: o histórico local continua valendo.
  const [expenses, remote] = await Promise.all([
    service.fetchRecurringExpenses(userId),
    service.fetchPaidOccurrences(userId).catch(() => null),
  ]);
  if (remote === null) return { expenses, payments: await payments.readAllPayments(userId) };
  const { history } = await syncHistory(userId, expenses, remote);
  return { expenses, payments: history };
}

// Cache compartilhado: lista, formulário e detalhe leem o mesmo estado.
const resource = createUserResource<State>(fetchState, 30_000);
const EMPTY_EXPENSES: RecurringExpense[] = [];
const EMPTY_PAYMENTS: PaymentsByExpense = {};

// 'keep' mantém a imagem; 'remove' apaga; uma string é o arquivo novo escolhido na galeria.
export type ImageChange = 'keep' | 'remove' | { uri: string };

export type PayResult = { alreadyProcessed: boolean; historyFailed: boolean; transactionFailed: boolean };

export function useRecurringExpenses() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  const refresh = useCallback(
    (force: boolean) => {
      if (userId) void resource.load(userId, force);
    },
    [userId],
  );
  useRefreshOnFocus(refresh);

  const requireUser = useCallback(() => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    return userId;
  }, [userId]);

  const put = useCallback(
    async (expense: RecurringExpense) => {
      if (!resource.get(userId).data) await resource.load(userId, true);
      resource.mutate(userId, (previous) => {
        const base = previous ?? { expenses: [], payments: {} };
        const exists = base.expenses.some((current) => current.id === expense.id);
        return {
          ...base,
          expenses: exists
            ? base.expenses.map((current) => (current.id === expense.id ? expense : current))
            : [expense, ...base.expenses],
        };
      });
    },
    [userId],
  );

  // A imagem é local: se falhar, a despesa já salva no banco continua válida.
  const applyImage = (expense: RecurringExpense, change: ImageChange) => {
    if (change === 'keep') return { expense, imageFailed: false };
    try {
      if (change === 'remove') {
        deleteRecurringImage(userId, expense.id);
        return { expense: { ...expense, imageUri: null }, imageFailed: false };
      }
      return { expense: { ...expense, imageUri: saveRecurringImage(userId, expense.id, change.uri) }, imageFailed: false };
    } catch {
      return { expense, imageFailed: true };
    }
  };

  const create = async (input: RecurringExpenseInput, imageSource: string | null) => {
    const created = await service.createRecurringExpense(requireUser(), input);
    const result = applyImage(created, imageSource ? { uri: imageSource } : 'keep');
    await put(result.expense);
    return result;
  };

  const update = async (current: RecurringExpense, input: RecurringExpenseInput, image: ImageChange) => {
    const saved = await service.updateRecurringExpense(requireUser(), current, input);
    const result = applyImage(saved, image);
    await put(result.expense);
    return result;
  };

  const changeStatus = async (current: RecurringExpense, action: StatusAction) =>
    put(await service.changeRecurringStatus(requireUser(), current, action));

  /*
   * Pagamento: o banco registra a ocorrência e avança o vencimento numa transação só;
   * depois o histórico local recebe o registro (idempotente pelo id da ocorrência).
   * Se o vencimento já estava pago, a reconciliação traz o registro que faltar no histórico local.
   * Por fim, o pagamento gera a saída correspondente em Movimentações (com o mesmo logo da despesa).
   */
  const pay = async (expense: RecurringExpense, categoryName: string | null): Promise<PayResult> => {
    const uid = requireUser();
    try {
      const paid = await service.payRecurringExpense(expense);
      const record: RecurringPayment = {
        id: paid.occurrenceId,
        dueDate: paid.dueDate,
        paidAt: paid.paidAt,
        amount: paid.amount,
        categoryId: expense.categoryId,
        categoryName,
      };

      // O banco já confirmou. Se a gravação local falhar, uma reconciliação imediata tenta
      // recuperar; se também falhar, a próxima abertura/atualização da tela recupera.
      let historyFailed = false;
      let history: PaymentsByExpense | null = null;
      try {
        history = await payments.addPayment(uid, expense.id, record);
      } catch {
        const known = resource.get(uid).data?.expenses ?? [expense];
        const synced = await syncHistory(uid, known);
        historyFailed = synced.failed;
        history = synced.failed ? null : synced.history;
      }

      resource.mutate(uid, (previous) => {
        const base = previous ?? { expenses: [], payments: {} };
        return {
          expenses: base.expenses.map((current) =>
            current.id === expense.id ? { ...current, nextDueDate: paid.nextDueDate, isActive: paid.isActive } : current,
          ),
          payments: history ?? base.payments,
        };
      });

      // O pagamento já está confirmado: a saída em Movimentações é a etapa seguinte. Se falhar, o
      // pagamento continua válido e a página de Movimentações cria a saída que faltar ao abrir
      // (idempotente: o banco devolve a mesma movimentação se ela já existir).
      let transactionFailed = false;
      try {
        const accountId = await ensureDefaultAccount(uid);
        await registerOccurrenceTransaction(uid, paid.occurrenceId, accountId);
        await refreshTransactions(uid);
      } catch {
        transactionFailed = true;
      }
      return { alreadyProcessed: false, historyFailed, transactionFailed };
    } catch (error) {
      if (!(error instanceof service.AlreadyProcessedError)) throw error;

      // Outro aparelho, toque duplo ou resposta perdida: o banco já tem o pagamento. Traz para cá.
      const known = resource.get(uid).data?.expenses ?? [expense];
      const synced = await syncHistory(uid, known);
      const historyFailed = synced.failed;
      await resource.load(uid, true);
      return { alreadyProcessed: true, historyFailed, transactionFailed: false };
    }
  };

  /*
   * keepHistory = true: o histórico local da despesa continua guardado no aparelho.
   * keepHistory = false: o histórico dela é apagado. A decisão é sempre da pessoa.
   */
  const remove = async (id: string, keepHistory: boolean) => {
    const uid = requireUser();
    await service.deleteRecurringExpense(uid, id);
    try {
      deleteRecurringImage(uid, id);
      if (!keepHistory) await payments.removeExpensePayments(uid, id);
    } catch {
      // arquivo ou registro órfão no aparelho não impede a exclusão
    }
    resource.mutate(uid, (previous) => {
      const base = previous ?? { expenses: [], payments: {} };
      const nextPayments = { ...base.payments };
      if (!keepHistory) delete nextPayments[id];
      return { expenses: base.expenses.filter((expense) => expense.id !== id), payments: nextPayments };
    });
  };

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return {
    expenses: state.data?.expenses ?? EMPTY_EXPENSES,
    payments: state.data?.payments ?? EMPTY_PAYMENTS,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    create,
    update,
    changeStatus,
    pay,
    remove,
    reload,
  };
}
