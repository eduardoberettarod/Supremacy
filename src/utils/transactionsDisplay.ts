import type { Transaction } from '@/services/transactionsService';
import { localDateKey, shiftLocalDateKey } from '@/utils/localDate';
import { dateLabel } from '@/utils/recurrence';

export const monthKey = (dateKey: string) => dateKey.slice(0, 7);

// Totais do mês de `todayKey`, em centavos para não acumular erro de ponto flutuante.
export function monthSummary(transactions: readonly Transaction[], todayKey: string) {
  const month = monthKey(todayKey);
  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  for (const item of transactions) {
    if (monthKey(item.date) !== month) continue;
    const cents = Math.round(item.amount * 100);
    if (item.type === 'income') {
      income += cents;
      incomeCount += 1;
    } else {
      expense += cents;
      expenseCount += 1;
    }
  }
  return { income: income / 100, expense: expense / 100, balance: (income - expense) / 100, incomeCount, expenseCount };
}

// Saldo acumulado de todas as movimentações, em centavos para evitar erro de ponto flutuante.
export function totalBalance(transactions: readonly Transaction[]): number {
  let balance = 0;
  for (const item of transactions) {
    const cents = Math.round(item.amount * 100);
    balance += item.type === 'income' ? cents : -cents;
  }
  return balance / 100;
}

// "Hoje", "Ontem" ou "20/12/2026".
export function dayHeading(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Hoje';
  if (dateKey === shiftLocalDateKey(todayKey, -1)) return 'Ontem';
  return dateLabel(dateKey);
}

export type DayGroup = { date: string; items: Transaction[] };

// Agrupa por dia mantendo a ordem recebida (já vem da mais recente para a mais antiga).
export function groupByDay(transactions: readonly Transaction[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const item of transactions) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.date) last.items.push(item);
    else groups.push({ date: item.date, items: [item] });
  }
  return groups;
}

export const signedAmount = (type: Transaction['type']) => (type === 'income' ? '+' : '-');

export const todayLocal = () => localDateKey(new Date());
