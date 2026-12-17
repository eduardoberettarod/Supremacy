import { useCachedResource, NO_REFRESH, RefreshSignal } from '@/hooks/useCachedResource';
import { fetchBcbIndicators } from '@/services/market/bcbService';
import { fetchCryptoHistory, fetchCryptoQuotes } from '@/services/market/cryptoService';
import { fetchFxHistory, fetchFxQuotes } from '@/services/market/fxService';
import { fetchIbov } from '@/services/market/ibovService';
import type { BcbIndicators, CryptoPeriod, CryptoQuote, FxHistory, FxPeriod, FxQuotes, IbovData, Point } from '@/services/market/types';

const MIN = 60_000;

// TTLs pensados para os limites das APIs gratuitas (CoinGecko sem chave: ~5 chamadas/min).
export const useFxQuotes = (refresh: RefreshSignal = NO_REFRESH, enabled = true) =>
  useCachedResource<FxQuotes>(enabled ? 'fx:quotes' : null, 2 * MIN, fetchFxQuotes, refresh);

export const useFxHistory = (period: FxPeriod | null, refresh: RefreshSignal = NO_REFRESH) =>
  useCachedResource<FxHistory>(period ? `fx:history:${period}` : null, 60 * MIN, () => fetchFxHistory(period as FxPeriod), refresh);

export const useCryptoQuotes = (refresh: RefreshSignal = NO_REFRESH, enabled = true) =>
  useCachedResource<CryptoQuote[]>(enabled ? 'crypto:quotes' : null, 3 * MIN, fetchCryptoQuotes, refresh);

export const useCryptoHistory = (id: string | null, period: CryptoPeriod, refresh: RefreshSignal = NO_REFRESH) =>
  useCachedResource<Point[]>(id ? `crypto:history:${id}:${period}` : null, 10 * MIN, () => fetchCryptoHistory(id as string, period), refresh);

export const useBcbIndicators = (refresh: RefreshSignal = NO_REFRESH) =>
  useCachedResource<BcbIndicators>('bcb:indicators', 3 * 60 * MIN, fetchBcbIndicators, refresh);

export const useIbov = (refresh: RefreshSignal = NO_REFRESH) =>
  useCachedResource<IbovData>('ibov:daily', 10 * MIN, fetchIbov, refresh);
