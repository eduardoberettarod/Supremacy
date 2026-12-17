import type { FxCode } from '@/services/market/types';
import type { MarketIcon } from './ui';

// Símbolo branco sobre um círculo na cor do ativo (a cor aqui é a do círculo).
export const CRYPTO_ICONS: Record<string, MarketIcon> = {
  bitcoin: { name: 'bitcoin', color: '#EAB308' }, // amarelo
  ethereum: { name: 'ethereum', color: '#6B7280' }, // cinza
  solana: { name: 'alpha-s-circle', color: '#14B8A6' }, // verde-água
  binancecoin: { name: 'alpha-b-circle', color: '#F97316' }, // laranja
  ripple: { name: 'alpha-x-circle', color: '#0EA5E9' }, // azul-claro
};

export const CURRENCY_ICONS: Record<FxCode, MarketIcon> = {
  USD: { name: 'currency-usd', color: '#16A34A' }, // verde
  EUR: { name: 'currency-eur', color: '#2563EB' }, // azul
  GBP: { name: 'currency-gbp', color: '#7C3AED' }, // roxo
  JPY: { name: 'currency-jpy', color: '#DC2626' }, // vermelho
  CNY: { name: 'currency-cny', color: '#EA580C' }, // laranja-escuro
};

// Indicadores do Brasil (cards em destaque).
export const INDICATOR_ICONS = {
  ibovespa: { name: 'chart-line', color: '#16A34A' },
  selic: { name: 'bank', color: '#7C3AED' },
  cdi: { name: 'chart-box-outline', color: '#2563EB' },
  ipca: { name: 'chart-areaspline', color: '#EA580C' },
} satisfies Record<string, MarketIcon>;
