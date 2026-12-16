import type { FxCode } from '@/services/market/types';
import { colors } from '@/theme/colors';
import type { MarketIconName } from './ui';

export type MarketIcon = { name: MarketIconName; color: string };

export const CRYPTO_ICONS: Record<string, MarketIcon> = {
  bitcoin: { name: 'bitcoin', color: colors.orange[400] },
  ethereum: { name: 'ethereum', color: colors.indigo[300] },
  solana: { name: 'alpha-s-circle', color: colors.teal[300] },
  binancecoin: { name: 'alpha-b-circle', color: colors.yellow[400] },
  ripple: { name: 'alpha-x-circle', color: colors.sky[400] },
};

export const CURRENCY_ICONS: Record<FxCode, MarketIcon> = {
  USD: { name: 'currency-usd', color: colors.green[400] },
  EUR: { name: 'currency-eur', color: colors.blue[300] },
  GBP: { name: 'currency-gbp', color: colors.purple[300] },
  JPY: { name: 'currency-jpy', color: colors.pink[300] },
  CNY: { name: 'currency-cny', color: colors.orange[400] },
};
