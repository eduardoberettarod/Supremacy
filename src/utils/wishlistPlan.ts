import { localDateKey, parseLocalDateKey } from '@/utils/localDate';

// Fração da meta a partir da qual o desejo conta como "próximo da meta".
export const NEAR_GOAL_RATIO = 0.8;

export type WishlistPlan = {
  price: number;
  saved: number;
  remaining: number;
  progress: number; // 0 a 1, nunca passa de 1
  nearGoal: boolean;
  monthlySaving: number;
  incomePercent: number | null; // null = renda não informada
  exceedsIncome: boolean;
};

// Contas em centavos para não acumular erro de ponto flutuante.
const toCents = (value: number) => Math.round(value * 100);

export function buildWishlistPlan(input: {
  price: number;
  saved: number;
  months: number;
  monthlyIncome: number | null;
}): WishlistPlan {
  const { price, saved, months, monthlyIncome } = input;
  if (!Number.isFinite(price) || price <= 0) throw new Error('O preço precisa ser maior que zero.');
  if (!Number.isFinite(saved) || saved < 0) throw new Error('O valor economizado não pode ser negativo.');
  if (!Number.isInteger(months) || months <= 0) throw new Error('O prazo precisa ser de pelo menos 1 mês.');

  const priceCents = toCents(price);
  const savedCents = toCents(saved);
  const remainingCents = Math.max(priceCents - savedCents, 0);
  // Arredonda para cima: guardando esse valor, a meta é alcançada no prazo.
  const monthlyCents = Math.ceil(remainingCents / months);
  const income = monthlyIncome !== null && monthlyIncome > 0 ? toCents(monthlyIncome) : null;

  return {
    price,
    saved,
    remaining: remainingCents / 100,
    progress: Math.min(savedCents / priceCents, 1),
    nearGoal: savedCents >= priceCents * NEAR_GOAL_RATIO,
    monthlySaving: monthlyCents / 100,
    incomePercent: income === null ? null : (monthlyCents / income) * 100,
    exceedsIncome: income !== null && monthlyCents > income,
  };
}

// Meses restantes até a data alvo (YYYY-MM-DD). Mês incompleto conta como 1; o mínimo é 1.
export function monthsUntil(targetDateKey: string, now = new Date()): { months: number; overdue: boolean } {
  const target = parseLocalDateKey(targetDateKey);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let months = (target.getFullYear() - today.getFullYear()) * 12 + target.getMonth() - today.getMonth();
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  if (target.getDate() > Math.min(today.getDate(), lastDay)) months += 1;
  return { months: Math.max(months, 1), overdue: target < today };
}

// Data alvo = hoje + N meses, sem estourar o fim do mês (31/01 + 1 = 28/02).
export function addMonthsKey(months: number, now = new Date()): string {
  const lastDay = new Date(now.getFullYear(), now.getMonth() + months + 1, 0).getDate();
  return localDateKey(new Date(now.getFullYear(), now.getMonth() + months, Math.min(now.getDate(), lastDay)));
}

export const savingsProgress = (saved: number, price: number) =>
  price > 0 ? Math.min(Math.max(saved / price, 0), 1) : 0;

// Arredonda para baixo: só mostra 100% quando o valor foi mesmo alcançado.
export const percentLabel = (progress: number) => `${Math.floor(progress * 100 + 1e-9)}%`;
