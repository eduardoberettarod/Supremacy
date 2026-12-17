import { supabase } from '@/services/supabaseClient';
import { getWishlistImage } from '@/services/wishlistImageStorage';
import { localDateKey } from '@/utils/localDate';
import { addMonthsKey } from '@/utils/wishlistPlan';

export type WishlistItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  purchaseLocation: string;
  purchaseLocationIsLink: boolean;
  price: number;
  saved: number;
  targetMonths: number | null;
  targetDate: string | null; // YYYY-MM-DD
  status: 'wanted' | 'purchased';
  purchasedAt: string | null;
  imageUri: string | null; // arquivo local, nunca vai para o banco
};

export type WishlistInput = {
  name: string;
  price: number;
  category: string;
  description: string;
  months: number;
  purchaseLocation: string;
  purchaseLocationIsLink: boolean;
};

type Row = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  target_price: number | string | null;
  current_price: number | string | null;
  saved_amount: number | string;
  target_months: number | null;
  target_purchase_date: string | null;
  status: 'wanted' | 'purchased';
  purchased_at: string | null;
  purchase_location: string | null;
  purchase_location_is_link: boolean | null;
};

const COLUMNS =
  'id,name,category,description,target_price,current_price,saved_amount,target_months,target_purchase_date,status,purchased_at,purchase_location,purchase_location_is_link';

function failure(error: { message: string; code?: string }, action: string): Error {
  if (error.message.includes('saved_amount')) {
    return new Error('Falta a coluna saved_amount em wishlist_items. Rode o SQL da Wishlist no Supabase.');
  }
  if (error.message.includes('purchase_location')) {
    return new Error(
      'Faltam as colunas de local de compra em wishlist_items. Rode a migração 20261217_wishlist_purchase_location.sql no Supabase.',
    );
  }
  if (error.code === 'PGRST116') return new Error('Meta não encontrada ou já alterada.');
  return new Error(`Falha ao ${action}: ${error.message}`);
}

const toItem = (userId: string, row: Row): WishlistItem => ({
  id: row.id,
  name: row.name,
  category: row.category ?? '',
  description: row.description ?? '',
  price: Number(row.target_price ?? row.current_price ?? 0),
  saved: Number(row.saved_amount),
  targetMonths: row.target_months,
  targetDate: row.target_purchase_date,
  status: row.status,
  purchasedAt: row.purchased_at,
  purchaseLocation: row.purchase_location ?? '',
  purchaseLocationIsLink: row.purchase_location_is_link ?? false,
  imageUri: getWishlistImage(userId, row.id),
});

function columnsFrom(input: WishlistInput) {
  if (!input.name.trim() || !input.category.trim()) throw new Error('Informe o nome e a categoria.');
  if (!(input.price > 0)) throw new Error('O preço precisa ser maior que zero.');
  if (!Number.isInteger(input.months) || input.months <= 0) throw new Error('O prazo precisa ser de pelo menos 1 mês.');
  return {
    name: input.name.trim(),
    category: input.category.trim(),
    description: input.description.trim() || null,
    target_price: input.price,
    purchase_location: input.purchaseLocation.trim() || null,
    purchase_location_is_link: Boolean(input.purchaseLocation.trim() && input.purchaseLocationIsLink),
  };
}

export async function fetchWishlist(userId: string): Promise<WishlistItem[]> {
  const { data, error } = await supabase
    .from('wishlist_items')
    .select(COLUMNS)
    .eq('user_id', userId)
    .in('status', ['wanted', 'purchased'])
    .order('created_at', { ascending: false });
  if (error) throw failure(error, 'carregar as metas');
  return (data as unknown as Row[]).map((row) => toItem(userId, row));
}

export async function createWish(userId: string, input: WishlistInput): Promise<WishlistItem> {
  const { data, error } = await supabase
    .from('wishlist_items')
    .insert({
      user_id: userId,
      ...columnsFrom(input),
      target_months: input.months,
      target_purchase_date: addMonthsKey(input.months),
    })
    .select(COLUMNS)
    .single();
  if (error) throw failure(error, 'criar a meta');
  return toItem(userId, data as unknown as Row);
}

async function patch(userId: string, id: string, values: object, action: string, onlyWanted = false) {
  let query = supabase.from('wishlist_items').update(values).eq('id', id).eq('user_id', userId);
  if (onlyWanted) query = query.eq('status', 'wanted');
  const { data, error } = await query.select(COLUMNS).single();
  if (error) throw failure(error, action);
  return toItem(userId, data as unknown as Row);
}

// reschedule: só recalcula a data alvo quando o prazo foi alterado.
export function updateWish(userId: string, id: string, input: WishlistInput, reschedule: boolean) {
  const schedule = reschedule
    ? { target_months: input.months, target_purchase_date: addMonthsKey(input.months) }
    : {};
  return patch(userId, id, { ...columnsFrom(input), ...schedule }, 'salvar a meta');
}

// Total acumulado (substitui o anterior, não soma).
export function updateSaved(userId: string, id: string, saved: number) {
  if (!Number.isFinite(saved) || saved < 0) throw new Error('O valor economizado não pode ser negativo.');
  return patch(userId, id, { saved_amount: saved }, 'atualizar a economia');
}

export type PurchaseInput = { amount: number; accountId: string | null; categoryId: string | null };
export type Account = { id: string; name: string };

export async function fetchAccounts(userId: string): Promise<Account[]> {
  const { data, error } = await supabase
    .from('financial_accounts')
    .select('id,name')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at');
  if (error) throw failure(error, 'carregar as contas');
  return data as Account[];
}

async function createWalletAccount(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('financial_accounts')
    .insert({ user_id: userId, name: 'Carteira', account_type: 'cash' })
    .select('id')
    .single();
  if (error) throw failure(error, 'criar a conta');
  return data.id as string;
}

/*
 * O banco exige que a compra esteja ligada a uma despesa. A despesa leva uma marca
 * com o id do desejo: se a operação for repetida, ela é reaproveitada, não duplicada.
 */
export async function markPurchased(userId: string, item: WishlistItem, input: PurchaseInput) {
  if (!(input.amount > 0)) throw new Error('Informe o valor pago.');

  const current = () =>
    supabase.from('wishlist_items').select(COLUMNS).eq('id', item.id).eq('user_id', userId).single();
  const before = await current();
  if (before.error) throw failure(before.error, 'marcar como comprado');
  if ((before.data as unknown as Row).status === 'purchased') return toItem(userId, before.data as unknown as Row);

  const marker = `wishlist:${item.id}`;
  const found = await supabase
    .from('financial_transactions')
    .select('id')
    .eq('user_id', userId)
    .eq('transaction_type', 'expense')
    .eq('notes', marker)
    .limit(1);
  if (found.error) throw failure(found.error, 'conferir a despesa');

  const values = {
    account_id: input.accountId ?? (await createWalletAccount(userId)),
    category_id: input.categoryId,
    amount: input.amount,
    description: item.name,
    transaction_date: localDateKey(new Date()),
    status: 'completed',
  };
  const existingId = found.data[0]?.id as string | undefined;
  const expense = existingId
    ? await supabase
        .from('financial_transactions')
        .update(values)
        .eq('id', existingId)
        .eq('user_id', userId)
        .select('id')
        .single()
    : await supabase
        .from('financial_transactions')
        .insert({ ...values, user_id: userId, transaction_type: 'expense', notes: marker })
        .select('id')
        .single();
  if (expense.error) throw failure(expense.error, 'registrar a despesa');

  try {
    return await patch(
      userId,
      item.id,
      { status: 'purchased', purchased_at: new Date().toISOString(), purchase_transaction_id: expense.data.id },
      'marcar como comprado',
      true,
    );
  } catch (error) {
    // A resposta pode ter se perdido depois de gravar: só desfaz se o desejo realmente não mudou.
    const after = await current();
    const row = after.data as unknown as Row | null;
    if (row?.status === 'purchased') return toItem(userId, row);
    if (row && !existingId) {
      await supabase.from('financial_transactions').delete().eq('id', expense.data.id).eq('user_id', userId);
    }
    throw error;
  }
}

export async function deleteWish(userId: string, id: string): Promise<void> {
  const remove = () => supabase.from('wishlist_items').delete().eq('id', id).eq('user_id', userId);
  let { error } = await remove();
  // 23503: há histórico de preços apontando para o item. Apaga o histórico e tenta de novo.
  if (error?.code === '23503') {
    const history = await supabase
      .from('wishlist_price_history')
      .delete()
      .eq('wishlist_item_id', id)
      .eq('user_id', userId);
    if (history.error) throw failure(history.error, 'excluir o histórico de preços');
    ({ error } = await remove());
  }
  if (error) throw failure(error, 'excluir a meta');
}
