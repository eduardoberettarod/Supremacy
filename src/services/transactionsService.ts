import { supabase } from '@/services/supabaseClient';
import { registerOccurrenceTransaction } from '@/services/recurringTransactionsService';
import { localDateKey } from '@/utils/localDate';

export type TransactionType = 'income' | 'expense';

// De onde a movimentação veio. Define o que pode ser editado e qual ícone aparece.
export type TransactionOrigin = 'manual' | 'recurring' | 'wishlist';

export type Transaction = {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  categoryId: string | null;
  date: string; // YYYY-MM-DD (data local)
  origin: TransactionOrigin;
  recurringExpenseId: string | null; // só quando origin = 'recurring' e a despesa ainda existe
};

export type TransactionInput = {
  type: TransactionType;
  description: string;
  amount: number;
  categoryId: string | null;
  date: string;
};

type Row = {
  id: string;
  transaction_type: TransactionType;
  description: string;
  amount: number | string;
  category_id: string | null;
  transaction_date: string;
  notes: string | null;
};

const COLUMNS = 'id,transaction_type,description,amount,category_id,transaction_date,notes';
const PAGE_SIZE = 1000;
const SQL_HINT = 'Rode o SQL 20261219_transactions.sql no Supabase.';
const SYNC_LIMIT = 50;

function failure(error: { message: string; code?: string }, action: string): Error {
  if (error.code === '42501' || error.message.includes('row-level security')) {
    return new Error(`Sem permissão em financial_transactions. ${SQL_HINT}`);
  }
  if (error.code === 'PGRST116') return new Error('Movimentação não encontrada. Ela pode ter sido excluída.');
  return new Error(`Falha ao ${action}: ${error.message}`);
}

const originOf = (notes: string | null): TransactionOrigin =>
  notes?.startsWith('recurring:') ? 'recurring' : notes?.startsWith('wishlist:') ? 'wishlist' : 'manual';

const toTransaction = (row: Row, recurringByTransaction: ReadonlyMap<string, string>): Transaction => ({
  id: row.id,
  type: row.transaction_type,
  description: row.description,
  amount: Number(row.amount),
  categoryId: row.category_id,
  date: row.transaction_date,
  origin: originOf(row.notes),
  recurringExpenseId: recurringByTransaction.get(row.id) ?? null,
});

/* ---------- Conta padrão ---------- */

// Mesma convenção da Wishlist: uma conta "Carteira" (dinheiro). A função do banco evita duplicar.
export async function ensureDefaultAccount(userId: string): Promise<string> {
  const rpc = await supabase.rpc('ensure_default_account');
  if (!rpc.error && typeof rpc.data === 'string') return rpc.data;

  // Função ainda não criada no banco: usa a conta existente ou cria a carteira pelo app.
  const existing = await supabase
    .from('financial_accounts')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at')
    .limit(1);
  if (existing.error) throw failure(existing.error, 'carregar a conta');
  const found = (existing.data as { id: string }[])[0];
  if (found) return found.id;

  const created = await supabase
    .from('financial_accounts')
    .insert({ user_id: userId, name: 'Carteira', account_type: 'cash' })
    .select('id')
    .single();
  if (created.error) throw failure(created.error, 'criar a conta');
  return (created.data as { id: string }).id;
}

/* ---------- Pagamentos recorrentes -> movimentações ---------- */

/*
 * Todo pagamento recorrente vira uma saída no momento do pagamento. Esta rotina cobre o que
 * ficou para trás (pagamento feito antes desta página existir, ou falha de rede logo depois
 * de pagar). É idempotente: o banco devolve a mesma movimentação se ela já existir.
 * Nunca lança: a listagem não pode quebrar por causa da sincronização.
 */
async function syncRecurringPayments(userId: string): Promise<void> {
  try {
    const pending = await supabase
      .from('recurring_expense_occurrences')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'paid')
      .is('transaction_id', null)
      .limit(SYNC_LIMIT);
    if (pending.error) return;
    const ids = (pending.data as { id: string }[]).map((row) => row.id);
    if (ids.length === 0) return;

    const accountId = await ensureDefaultAccount(userId);
    for (const id of ids) {
      await registerOccurrenceTransaction(userId, id, accountId).catch(() => undefined);
    }
  } catch {
    // segue sem sincronizar; a próxima abertura tenta de novo
  }
}

async function fetchRecurringLinks(userId: string): Promise<Map<string, string>> {
  const links = new Map<string, string>();
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('recurring_expense_occurrences')
      .select('transaction_id,recurring_expense_id,id')
      .eq('user_id', userId)
      .not('transaction_id', 'is', null)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return links; // sem o vínculo a linha só perde o logo da despesa
    const rows = data as unknown as { transaction_id: string; recurring_expense_id: string }[];
    for (const row of rows) links.set(row.transaction_id, row.recurring_expense_id);
    if (rows.length < PAGE_SIZE) return links;
  }
}

/* ---------- Leitura ---------- */

export async function fetchTransactions(userId: string): Promise<Transaction[]> {
  await syncRecurringPayments(userId);

  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('financial_transactions')
      .select(COLUMNS)
      .eq('user_id', userId)
      .in('transaction_type', ['income', 'expense'])
      .neq('status', 'cancelled')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw failure(error, 'carregar as movimentações');
    const page = data as unknown as Row[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  const links = await fetchRecurringLinks(userId);
  return rows.map((row) => toTransaction(row, links));
}

/* ---------- Escrita (movimentações manuais) ---------- */

function validate(input: TransactionInput) {
  if (!input.description.trim()) throw new Error('Informe uma descrição.');
  if (!(input.amount > 0)) throw new Error('O valor precisa ser maior que zero.');
  if (!input.date) throw new Error('Informe a data da movimentação.');
}

export async function createTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
  validate(input);
  const accountId = await ensureDefaultAccount(userId);
  const { data, error } = await supabase
    .from('financial_transactions')
    .insert({
      user_id: userId,
      account_id: accountId,
      category_id: input.categoryId,
      transaction_type: input.type,
      description: input.description.trim(),
      amount: input.amount,
      transaction_date: input.date,
      status: 'completed',
    })
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'criar a movimentação');
  return toTransaction(data as unknown as Row, new Map());
}

export async function updateTransaction(
  userId: string,
  current: Transaction,
  input: TransactionInput,
): Promise<Transaction> {
  validate(input);
  const { data, error } = await supabase
    .from('financial_transactions')
    .update({
      category_id: input.categoryId,
      transaction_type: input.type,
      description: input.description.trim(),
      amount: input.amount,
      transaction_date: input.date,
    })
    .eq('id', current.id)
    .eq('user_id', userId)
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'salvar a movimentação');
  const links = new Map(current.recurringExpenseId ? [[current.id, current.recurringExpenseId]] : []);
  return toTransaction(data as unknown as Row, links);
}

/*
 * Libera os vínculos que impedem a exclusão (chave estrangeira):
 *  - pagamento recorrente: a ocorrência deixa de apontar para a movimentação e passa a 'skipped'
 *    (se continuasse 'paid' sem vínculo, a sincronização recriaria a movimentação);
 *  - compra da lista de desejos: o desejo continua comprado, só perde o vínculo com a saída.
 */
async function unlinkTransactions(userId: string, ids: readonly string[] | null) {
  const occurrences = supabase
    .from('recurring_expense_occurrences')
    .update({ transaction_id: null, status: 'skipped' })
    .eq('user_id', userId);
  const wishes = supabase.from('wishlist_items').update({ purchase_transaction_id: null }).eq('user_id', userId);
  const [occ, wish] = await Promise.all([
    ids ? occurrences.in('transaction_id', ids) : occurrences.not('transaction_id', 'is', null),
    ids ? wishes.in('purchase_transaction_id', ids) : wishes.not('purchase_transaction_id', 'is', null),
  ]);
  if (occ.error) throw failure(occ.error, 'desvincular o pagamento recorrente');
  if (wish.error) throw failure(wish.error, 'desvincular o item da lista de desejos');
}

export async function deleteTransaction(userId: string, id: string): Promise<void> {
  await unlinkTransactions(userId, [id]);
  const { error } = await supabase.from('financial_transactions').delete().eq('id', id).eq('user_id', userId);
  if (error) throw failure(error, 'excluir a movimentação');
}

// Apaga todas as receitas e despesas do usuário. Não mexe em categorias, contas nem despesas recorrentes.
export async function deleteAllTransactions(userId: string): Promise<void> {
  await unlinkTransactions(userId, null);
  const { error } = await supabase
    .from('financial_transactions')
    .delete()
    .eq('user_id', userId)
    .in('transaction_type', ['income', 'expense']);
  if (error) throw failure(error, 'zerar as movimentações');
}

export const todayKey = () => localDateKey(new Date());
