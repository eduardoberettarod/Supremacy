import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ADDITIONAL_DEFAULT_CATEGORIES,
  DEFAULT_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  PHONE_TRANSFER_DEFAULT_CATEGORIES,
  DEFAULT_COLOR,
  defaultIconKeyForName,
  isIconKey,
  nameKey,
  normalizeName,
} from '@/constants/categoryOptions';
import type { CategoryIconKey } from '@/constants/categoryOptions';
import { supabase } from '@/services/supabaseClient';

export type CategoryType = 'income' | 'expense';

// Configuração do teto: valor fixo, % do salário ou null (sem teto).
export type LimitConfig = { type: 'fixed'; amount: number } | { type: 'percent'; percent: number } | null;

export type FinancialCategory = {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  iconKey: CategoryIconKey; // vem do armazenamento local, não do banco
  limit: LimitConfig;
  monthlyLimit: number | null; // teto em reais já resolvido pelo banco (null = sem teto)
};

export type NewCategory = {
  name: string;
  type: CategoryType;
  color: string;
  iconKey: CategoryIconKey;
  limit: LimitConfig; // ignorado para receitas
};

type CategoryRow = {
  id: string;
  name: string;
  category_type: CategoryType;
  color: string | null;
  monthly_limit: number | string | null;
  limit_enabled: boolean;
  limit_type: 'fixed' | 'percent_of_salary';
  limit_percent: number | string | null;
};

type DefaultCategory = { name: string; iconKey: CategoryIconKey; color: string };

const COLUMNS = 'id,name,category_type,color,monthly_limit,limit_enabled,limit_type,limit_percent';

function ensureSuccessful(error: { message: string } | null, action: string) {
  if (error) throw new Error(`Falha ao ${action}: ${error.message}`);
}

/* ---------- Ícones: armazenamento local (AsyncStorage), um mapa por usuário ---------- */

type IconMap = Record<string, CategoryIconKey>;

const iconsStorageKey = (userId: string) => `@supremacy/finance/category-icons:${userId}`;
const seededStorageKey = (userId: string) => `@supremacy/finance/default-categories-seeded:${userId}`;
const seededAdditionalStorageKey = (userId: string) => `@supremacy/finance/additional-default-categories-seeded:${userId}`;
const seededPhoneTransferStorageKey = (userId: string) => `@supremacy/finance/phone-transfer-categories-seeded:${userId}`;
const seededIncomeStorageKey = (userId: string) => `@supremacy/finance/default-income-categories-seeded:${userId}`;

async function readIcons(userId: string): Promise<IconMap> {
  try {
    const raw = await AsyncStorage.getItem(iconsStorageKey(userId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => isIconKey(value))) as IconMap;
  } catch {
    return {};
  }
}

// Leitura + escrita em fila: duas alterações seguidas não sobrescrevem uma à outra.
let iconQueue: Promise<unknown> = Promise.resolve();

function updateIcons(userId: string, change: (icons: IconMap) => void): Promise<void> {
  const run = iconQueue
    .catch(() => undefined)
    .then(async () => {
      const icons = await readIcons(userId);
      change(icons);
      await AsyncStorage.setItem(iconsStorageKey(userId), JSON.stringify(icons));
    });
  iconQueue = run;
  return run;
}

/* ---------- Conversão banco -> app ---------- */

function toLimit(row: CategoryRow): LimitConfig {
  if (row.category_type !== 'expense' || !row.limit_enabled) return null;
  if (row.limit_type === 'percent_of_salary' && row.limit_percent !== null) {
    return { type: 'percent', percent: Number(row.limit_percent) };
  }
  return row.monthly_limit !== null ? { type: 'fixed', amount: Number(row.monthly_limit) } : null;
}

const toCategory = (row: CategoryRow, icons: IconMap): FinancialCategory => {
  const limit = toLimit(row);
  return {
    id: row.id,
    name: row.name,
    type: row.category_type,
    color: row.color ?? DEFAULT_COLOR,
    // Sem ícone salvo (outro aparelho / dados limpos): usa o padrão pelo nome, ou "Outros".
    iconKey: icons[row.id] ?? defaultIconKeyForName(row.name) ?? 'other',
    limit,
    monthlyLimit: limit && row.monthly_limit !== null ? Number(row.monthly_limit) : null,
  };
};

// Campos de teto gravados no banco. Receita nunca tem teto; o trigger do banco repete essa regra.
function limitColumns(type: CategoryType, limit: LimitConfig) {
  const active = type === 'expense' ? limit : null;
  return {
    limit_enabled: active !== null,
    limit_type: active?.type === 'percent' ? 'percent_of_salary' : 'fixed',
    monthly_limit: active?.type === 'fixed' ? active.amount : null,
    limit_percent: active?.type === 'percent' ? active.percent : null,
  };
}

function limitError(error: { message: string }, action: string): Error {
  if (error.message.includes('SALARY_REQUIRED')) {
    return new Error('Cadastre seu salário mensal antes de usar um teto em porcentagem.');
  }
  return new Error(`Falha ao ${action}: ${error.message}`);
}

async function fetchRows(userId: string): Promise<CategoryRow[]> {
  const { data, error } = await supabase
    .from('financial_categories')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('name', { ascending: true });
  ensureSuccessful(error, 'carregar as categorias');
  return (data ?? []) as unknown as CategoryRow[];
}

/*
 * Cria as categorias padrão uma única vez por aparelho/usuário. As que já existem
 * (mesmo nome, ignorando acento e maiúscula) não são duplicadas, e as que o usuário
 * excluir depois não voltam. Elas ficam no banco porque as transações referenciam
 * financial_categories por chave estrangeira.
 */
async function seedCategoriesOnce(
  userId: string,
  existing: CategoryRow[],
  categoryType: CategoryType,
  defaults: readonly DefaultCategory[],
  seedKey: string,
  action: string,
): Promise<boolean> {
  const alreadySeeded = await AsyncStorage.getItem(seedKey).catch(() => null);
  if (alreadySeeded) return false;

  const taken = new Set(existing.filter((row) => row.category_type === categoryType).map((row) => nameKey(row.name)));
  const missing = defaults.filter((category) => !taken.has(nameKey(category.name)));

  if (missing.length > 0) {
    const { data, error } = await supabase
      .from('financial_categories')
      .insert(
        missing.map((category) => ({
          user_id: userId,
          name: category.name,
          category_type: categoryType,
          color: category.color,
        })),
      )
      .select(COLUMNS);
    ensureSuccessful(error, action);

    const iconByName = new Map(missing.map((category) => [nameKey(category.name), category.iconKey]));
    await updateIcons(userId, (icons) => {
      for (const row of (data ?? []) as unknown as CategoryRow[]) {
        const iconKey = iconByName.get(nameKey(row.name));
        if (iconKey) icons[row.id] = iconKey;
      }
    }).catch(() => undefined);
  }

  await AsyncStorage.setItem(seedKey, '1').catch(() => undefined);
  return missing.length > 0;
}

/* ---------- API do serviço ---------- */

export async function fetchCategories(userId: string): Promise<FinancialCategory[]> {
  let rows = await fetchRows(userId);
  const seededExpenses = await seedCategoriesOnce(
    userId,
    rows,
    'expense',
    DEFAULT_CATEGORIES,
    seededStorageKey(userId),
    'criar as categorias padrão',
  );
  const seededAdditionalExpenses = await seedCategoriesOnce(
    userId,
    rows,
    'expense',
    ADDITIONAL_DEFAULT_CATEGORIES,
    seededAdditionalStorageKey(userId),
    'criar as novas categorias padrão',
  );
  const seededPhoneTransfer = await seedCategoriesOnce(
    userId,
    rows,
    'expense',
    PHONE_TRANSFER_DEFAULT_CATEGORIES,
    seededPhoneTransferStorageKey(userId),
    'criar as categorias Celular e Transferência',
  );
  const seededIncome = await seedCategoriesOnce(
    userId,
    rows,
    'income',
    DEFAULT_INCOME_CATEGORIES,
    seededIncomeStorageKey(userId),
    'criar as categorias padrão de receita',
  );
  if (seededExpenses || seededAdditionalExpenses || seededPhoneTransfer || seededIncome) rows = await fetchRows(userId);

  const icons = await readIcons(userId);
  return rows.map((row) => toCategory(row, icons));
}

export async function createCategory(userId: string, input: NewCategory): Promise<FinancialCategory> {
  const { data, error } = await supabase
    .from('financial_categories')
    .insert({
      user_id: userId,
      name: normalizeName(input.name),
      category_type: input.type,
      color: input.color,
      ...limitColumns(input.type, input.limit),
    })
    .select(COLUMNS)
    .single();
  if (error) throw limitError(error, 'criar a categoria');

  const row = data as unknown as CategoryRow;
  await updateIcons(userId, (icons) => {
    icons[row.id] = input.iconKey;
  }).catch(() => undefined);

  return toCategory(row, { [row.id]: input.iconKey });
}

// Edita a mesma linha (mesmo id): transações e recorrências continuam apontando para ela.
// O tipo (despesa/receita) não muda, para não invalidar movimentações existentes.
export async function updateCategory(
  userId: string,
  categoryId: string,
  input: NewCategory,
): Promise<FinancialCategory> {
  const { data, error } = await supabase
    .from('financial_categories')
    .update({
      name: normalizeName(input.name),
      color: input.color,
      ...limitColumns(input.type, input.limit),
    })
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select(COLUMNS)
    .single();
  if (error) {
    if (error.code === 'PGRST116') throw new Error('Categoria não encontrada. Ela pode ter sido excluída.');
    throw limitError(error, 'salvar a categoria');
  }

  const row = data as unknown as CategoryRow;
  await updateIcons(userId, (icons) => {
    icons[categoryId] = input.iconKey;
  }).catch(() => undefined);

  return toCategory(row, { [row.id]: input.iconKey });
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  const { error } = await supabase
    .from('financial_categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId);

  if (error) {
    // 23503 = violação de chave estrangeira (há transações ou recorrências usando a categoria)
    if (error.code === '23503') {
      throw new Error('Esta categoria já está em uso por movimentações ou despesas recorrentes e não pode ser excluída.');
    }
    throw new Error(`Falha ao excluir a categoria: ${error.message}`);
  }

  await updateIcons(userId, (icons) => {
    delete icons[categoryId];
  }).catch(() => undefined);
}
