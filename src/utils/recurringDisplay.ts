import type { RecurringExpense } from '@/services/recurringExpensesService';
import type { RecurringPayment } from '@/services/recurringPaymentsStorage';
import {
  DUE_SOON_DAYS,
  daysUntil,
  dueLabel,
  isDueSoon,
  monthEndKey,
  previousOccurrenceBefore,
  recurrenceStatus,
  shortDateLabel,
} from '@/utils/recurrence';

export type Tone = 'neutral' | 'good' | 'warn' | 'bad';

// Texto e cor da situação exibida nos cards (lista e carrossel).
export function expenseSituation(
  expense: RecurringExpense,
  payments: readonly RecurringPayment[],
  todayKey: string,
): { label: string; tone: Tone } {
  const status = recurrenceStatus(expense);
  if (status === 'paused') return { label: 'Recorrência pausada', tone: 'neutral' };
  if (status === 'ended') return { label: 'Recorrência encerrada', tone: 'neutral' };

  const days = daysUntil(expense.nextDueDate, todayKey);
  if (days < 0) return { label: dueLabel(days), tone: 'bad' };
  if (days <= DUE_SOON_DAYS) return { label: dueLabel(days), tone: 'warn' };

  // Longe do vencimento: se o ciclo anterior foi pago, mostra "Paga" (e a próxima data fica ao lado).
  const previous = previousOccurrenceBefore(expense.startDate, expense.frequency, expense.intervalCount, expense.nextDueDate);
  if (previous && payments.some((payment) => payment.dueDate === previous)) return { label: 'Paga', tone: 'good' };
  return { label: 'Em dia', tone: 'neutral' };
}

export const nextDueText = (expense: RecurringExpense) => {
  const status = recurrenceStatus(expense);
  if (status === 'paused') return 'Pausada';
  if (status === 'ended') return 'Encerrada';
  return shortDateLabel(expense.nextDueDate);
};

/*
 * Carrossel e dashboard: somente despesas ativas com vencimento entre hoje e os próximos
 * DUE_SOON_DAYS dias. Atrasadas não entram (continuam na lista "Todas as despesas").
 * Ordem: vencimento mais próximo primeiro; nome desempata para a ordem ser estável.
 */
export function upcomingExpenses<T extends RecurringExpense>(expenses: readonly T[], todayKey: string): T[] {
  return expenses
    .filter((expense) => recurrenceStatus(expense) === 'active' && isDueSoon(expense.nextDueDate, todayKey))
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate) || a.name.localeCompare(b.name, 'pt-BR'));
}

/*
 * Resumo do card do dashboard. Total = despesas ativas. Pendente = ativa cujo próximo
 * vencimento ainda não pago cai até o fim do mês atual (inclui atrasadas).
 */
export function recurringSummary(
  expenses: readonly RecurringExpense[],
  todayKey: string,
): { total: number; pending: number } {
  const monthEnd = monthEndKey(todayKey);
  const active = expenses.filter((expense) => recurrenceStatus(expense) === 'active');
  return { total: active.length, pending: active.filter((expense) => expense.nextDueDate <= monthEnd).length };
}

/*
 * Quanto falta pagar neste mês: soma das despesas ativas cujo próximo vencimento ainda não pago
 * cai até o fim do mês atual (inclui atrasadas). Mesma regra do `pending` de recurringSummary.
 * Em centavos para não acumular erro de ponto flutuante.
 */
export function pendingThisMonth(expenses: readonly RecurringExpense[], todayKey: string): number {
  const monthEnd = monthEndKey(todayKey);
  const cents = expenses
    .filter((expense) => recurrenceStatus(expense) === 'active' && expense.nextDueDate <= monthEnd)
    .reduce((sum, expense) => sum + Math.round(expense.amount * 100), 0);
  return cents / 100;
}
