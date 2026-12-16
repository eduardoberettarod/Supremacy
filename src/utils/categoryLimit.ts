import type { LimitConfig } from '@/services/categoriesService';
import { MAX_LIMIT_DIGITS } from '@/constants/categoryOptions';
import { centsToNumber } from '@/utils/currency';

export type LimitMode = 'none' | 'fixed' | 'percent';

// Estado de digitação do teto no formulário (o que o usuário vê nos campos).
export type LimitDraft = { mode: LimitMode; fixedDigits: string; percentText: string };

export const EMPTY_DRAFT: LimitDraft = { mode: 'none', fixedDigits: '', percentText: '' };

export function draftFromLimit(limit: LimitConfig): LimitDraft {
  if (!limit) return EMPTY_DRAFT;
  if (limit.type === 'fixed') {
    return { mode: 'fixed', fixedDigits: String(Math.round(limit.amount * 100)), percentText: '' };
  }
  return { mode: 'percent', fixedDigits: '', percentText: String(limit.percent).replace('.', ',') };
}

export const sanitizeDigits = (text: string) => text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_LIMIT_DIGITS);

// "12,5" ok | "12.555" -> "12,55" | "abc" -> ""
export function sanitizePercent(text: string) {
  const cleaned = text.replace('.', ',').replace(/[^\d,]/g, '');
  const [integer, ...rest] = cleaned.split(',');
  const intPart = integer.replace(/^0+(?=\d)/, '').slice(0, 3);
  return rest.length > 0 ? `${intPart},${rest.join('').slice(0, 2)}` : intPart;
}

// Entre 0,01 e 100; null se inválido.
export function parsePercent(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text.replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0 || value > 100) return null;
  return Math.round(value * 100) / 100;
}

// Mesma regra do banco: round(salário * % / 100, 2). O banco é quem grava; isto é só a prévia.
export const percentAmount = (salary: number, percent: number) => Math.round(salary * percent) / 100;

export function draftToLimit(draft: LimitDraft): { valid: boolean; limit: LimitConfig } {
  if (draft.mode === 'none') return { valid: true, limit: null };
  if (draft.mode === 'fixed') {
    const amount = centsToNumber(draft.fixedDigits);
    return amount > 0 ? { valid: true, limit: { type: 'fixed', amount } } : { valid: false, limit: null };
  }
  const percent = parsePercent(draft.percentText);
  return percent !== null ? { valid: true, limit: { type: 'percent', percent } } : { valid: false, limit: null };
}
