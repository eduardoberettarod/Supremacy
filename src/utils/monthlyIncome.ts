import { localDateKey } from '@/utils/localDate';

export type IncomeEntry = { amount: number; date: string; isSalary: boolean };

const WINDOW_MONTHS = 3;

/*
 * Renda mensal = salário cadastrado + média das demais receitas.
 * - Com salário cadastrado, receitas da categoria "Salário" são ignoradas (senão somaria duas vezes).
 * - Média dos últimos 3 meses completos, contando a partir da primeira receita do período.
 * - Sem receitas nos meses completos, usa as do mês atual.
 * Retorna null quando não há nenhuma informação de renda.
 */
export function computeMonthlyIncome(salary: number | null, entries: IncomeEntry[], now = new Date()): number | null {
  const { start, currentStart, today } = incomeRange(now);
  const inRange = entries.filter((entry) => entry.date >= start && entry.date <= today);
  const counts = (entry: IncomeEntry) => salary === null || !entry.isSalary;
  const sumCents = (list: IncomeEntry[]) => list.reduce((total, entry) => total + Math.round(entry.amount * 100), 0);

  const past = inRange.filter((entry) => entry.date < currentStart);
  let extraCents = sumCents(past.filter(counts));
  if (extraCents > 0) {
    const first = past.reduce((min, entry) => (entry.date < min ? entry.date : min), currentStart);
    const [year, month] = first.split('-').map(Number);
    extraCents /= (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
  } else {
    extraCents = sumCents(inRange.filter((entry) => entry.date >= currentStart && counts(entry)));
  }

  const total = Math.round((salary ?? 0) * 100 + extraCents) / 100;
  return total > 0 ? total : null;
}

export function incomeRange(now = new Date()) {
  return {
    start: localDateKey(new Date(now.getFullYear(), now.getMonth() - WINDOW_MONTHS, 1)),
    currentStart: localDateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
    today: localDateKey(now),
  };
}
