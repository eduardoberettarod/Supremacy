import { formatNumber } from '@/utils/formatNumber';

// 1234.5 -> "R$ 1.234,50"
export const formatCurrency = (value: number) => {
  const cents = Math.round(value * 100);
  return `R$ ${formatNumber(Math.floor(cents / 100))},${String(cents % 100).padStart(2, '0')}`;
};

// Máscara de digitação em centavos: "12345" -> "123,45" | "" -> ""
export const formatCentsInput = (digits: string) => {
  if (!digits) return '';
  return `${formatNumber(Math.floor(Number(digits) / 100))},${digits.padStart(3, '0').slice(-2)}`;
};

// "12345" -> 123.45
export const centsToNumber = (digits: string) => Number(digits || '0') / 100;
