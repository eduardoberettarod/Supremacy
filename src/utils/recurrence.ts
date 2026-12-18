import { localDateKey, parseLocalDateKey } from '@/utils/localDate';

export type Frequency = 'weekly' | 'monthly' | 'yearly';
export type RecurrenceStatus = 'active' | 'paused' | 'ended';

// Número de dias (de hoje) a partir do qual um vencimento entra no carrossel.
export const DUE_SOON_DAYS = 5;

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: 'Semanal',
  monthly: 'Mensal',
  yearly: 'Anual',
};

const WEEKDAYS = [
  'Todo domingo',
  'Toda segunda-feira',
  'Toda terça-feira',
  'Toda quarta-feira',
  'Toda quinta-feira',
  'Toda sexta-feira',
  'Todo sábado',
];
const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const daysInMonth = (year: number, monthIndex: number) => new Date(year, monthIndex + 1, 0).getDate();

/*
 * A data de início é a âncora da recorrência (ex.: dia 31). Cada vencimento é
 * calculado a partir dela, nunca a partir do vencimento anterior: assim janeiro/31
 * vira 28 ou 29 em fevereiro e volta a ser 31 em março, sem "perder" o dia original.
 */
export function occurrenceDate(startKey: string, frequency: Frequency, interval: number, index: number): string {
  const start = parseLocalDateKey(startKey);
  const step = Math.max(1, interval) * index;

  if (frequency === 'weekly') {
    return localDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * step));
  }

  const monthOffset = frequency === 'monthly' ? step : step * 12;
  const target = new Date(start.getFullYear(), start.getMonth() + monthOffset, 1);
  const day = Math.min(start.getDate(), daysInMonth(target.getFullYear(), target.getMonth()));
  return localDateKey(new Date(target.getFullYear(), target.getMonth(), day));
}

// Menor ocorrência com data >= fromKey (índice 0 = a própria data de início).
export function firstOccurrenceOnOrAfter(
  startKey: string,
  frequency: Frequency,
  interval: number,
  fromKey: string,
): { index: number; date: string } {
  if (fromKey <= startKey) return { index: 0, date: startKey };

  const start = parseLocalDateKey(startKey);
  const from = parseLocalDateKey(fromKey);
  const unit = Math.max(1, interval);
  const msPerDay = 86_400_000;
  const days = Math.round((from.getTime() - start.getTime()) / msPerDay);
  const months = (from.getFullYear() - start.getFullYear()) * 12 + from.getMonth() - start.getMonth();

  const estimate =
    frequency === 'weekly' ? days / (7 * unit) : frequency === 'monthly' ? months / unit : months / (12 * unit);

  // A estimativa pode errar por 1 por causa dos meses curtos: ajusta para o primeiro >= fromKey.
  let index = Math.max(0, Math.floor(estimate) - 1);
  while (occurrenceDate(startKey, frequency, interval, index) < fromKey) index += 1;
  return { index, date: occurrenceDate(startKey, frequency, interval, index) };
}

// Primeiro vencimento estritamente depois de dueKey.
export function nextOccurrenceAfter(startKey: string, frequency: Frequency, interval: number, dueKey: string): string {
  const next = firstOccurrenceOnOrAfter(startKey, frequency, interval, nextDayKey(dueKey));
  return next.date;
}

// Vencimento imediatamente anterior a dueKey (null se dueKey é o primeiro).
export function previousOccurrenceBefore(
  startKey: string,
  frequency: Frequency,
  interval: number,
  dueKey: string,
): string | null {
  const { index } = firstOccurrenceOnOrAfter(startKey, frequency, interval, dueKey);
  return index > 0 ? occurrenceDate(startKey, frequency, interval, index - 1) : null;
}

function nextDayKey(key: string) {
  const date = parseLocalDateKey(key);
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
}

// Próximo vencimento ao criar/editar/retomar: a data de início, se ainda não passou; senão a próxima ocorrência.
export function scheduleNextDue(startKey: string, frequency: Frequency, interval: number, todayKey: string): string {
  return firstOccurrenceOnOrAfter(startKey, frequency, interval, todayKey).date;
}

/* ---------- Dias até o vencimento ---------- */

// Negativo = atrasado.
export function daysUntil(dueKey: string, todayKey: string): number {
  const due = parseLocalDateKey(dueKey);
  const today = parseLocalDateKey(todayKey);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

// Janela do carrossel: hoje (0) até DUE_SOON_DAYS dias à frente. Atrasadas (< 0) ficam de fora.
export function isDueSoon(dueKey: string, todayKey: string, window = DUE_SOON_DAYS): boolean {
  const days = daysUntil(dueKey, todayKey);
  return days >= 0 && days <= window;
}

// Último dia do mês de todayKey (YYYY-MM-DD).
export function monthEndKey(todayKey: string): string {
  const today = parseLocalDateKey(todayKey);
  return localDateKey(new Date(today.getFullYear(), today.getMonth() + 1, 0));
}

export function dueLabel(days: number): string {
  if (days < 0) return days === -1 ? 'Atrasada há 1 dia' : `Atrasada há ${-days} dias`;
  if (days === 0) return 'Vence hoje';
  if (days === 1) return 'Vence amanhã';
  return `Vence em ${days} dias`;
}

/* ---------- Situação da recorrência ---------- */

export type StatusFields = { isActive: boolean; endDate: string | null; nextDueDate: string };

// Pausada: inativa e sem término. Encerrada: tem término e já passou (ou foi inativada por ele).
export function recurrenceStatus(expense: StatusFields): RecurrenceStatus {
  if (expense.endDate !== null && (!expense.isActive || expense.nextDueDate > expense.endDate)) return 'ended';
  if (!expense.isActive) return 'paused';
  return 'active';
}

/* ---------- Valores ---------- */

const toCents = (value: number) => Math.round(value * 100);

// Valor mensal equivalente (em reais) de uma despesa.
export function monthlyEquivalent(amount: number, frequency: Frequency, interval: number): number {
  const unit = Math.max(1, interval);
  const cents = toCents(amount);
  const monthly =
    frequency === 'weekly' ? (cents * 52) / 12 / unit : frequency === 'monthly' ? cents / unit : cents / 12 / unit;
  return Math.round(monthly) / 100;
}

export type PaymentLike = { amount: number; paidAt: string };

// Média dos valores efetivamente pagos nos últimos 3 meses; null sem pagamentos no período.
export function averageLastThreeMonths(payments: readonly PaymentLike[], now = new Date()): number | null {
  const lastDay = daysInMonth(now.getFullYear(), now.getMonth() - 3);
  const cutoff = new Date(now.getFullYear(), now.getMonth() - 3, Math.min(now.getDate(), lastDay)).getTime();
  const recent = payments.filter((payment) => new Date(payment.paidAt).getTime() >= cutoff);
  if (recent.length === 0) return null;
  const total = recent.reduce((sum, payment) => sum + toCents(payment.amount), 0);
  return Math.round(total / recent.length) / 100;
}

/* ---------- Texto de datas ---------- */

export const dateLabel = (key: string) => key.split('-').reverse().join('/');
export const shortDateLabel = (key: string) => key.split('-').reverse().slice(0, 2).join('/');

// "Toda segunda-feira" | "Todo dia 20" | "Todo ano em 20 de março"
export function scheduleSummary(startKey: string, frequency: Frequency): string {
  const start = parseLocalDateKey(startKey);
  if (frequency === 'weekly') return WEEKDAYS[start.getDay()];
  if (frequency === 'monthly') return `Todo dia ${start.getDate()}`;
  return `Todo ano em ${start.getDate()} de ${MONTHS[start.getMonth()]}`;
}

// Aviso quando o dia não existe em todos os meses.
export function shortMonthNote(startKey: string, frequency: Frequency): string | null {
  const start = parseLocalDateKey(startKey);
  if (frequency === 'monthly' && start.getDate() > 28) {
    return 'Em meses mais curtos, vence no último dia do mês.';
  }
  if (frequency === 'yearly' && start.getMonth() === 1 && start.getDate() === 29) {
    return 'Em anos não bissextos, vence em 28 de fevereiro.';
  }
  return null;
}

/* ---------- Entrada de data (DD/MM/AAAA) ---------- */

// "20032026" -> "20/03/2026" (aceita digitação parcial)
export function formatDateDigits(digits: string): string {
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  return [day, month, year].filter((part) => part !== '').join('/');
}

// Chave YYYY-MM-DD válida ou null. Rejeita 31/02, ano < 2000 etc.
export function parseDateDigits(digits: string): string | null {
  if (digits.length !== 8) return null;
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  if (day > daysInMonth(year, month - 1)) return null;
  return localDateKey(new Date(year, month - 1, day));
}

export const dateToDigits = (key: string) => key.split('-').reverse().join('');
