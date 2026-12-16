import { downsample, getJson, isRecord, MarketHttpError, toNumber } from './http';
import type { CryptoPeriod, CryptoQuote, Point } from './types';

export type CryptoAsset = { id: string; symbol: string; name: string };

// Para incluir outra criptomoeda, basta acrescentar o id do CoinGecko aqui.
export const CRYPTO_ASSETS: readonly CryptoAsset[] = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP' },
];

// API pública do CoinGecko, sem chave (~5 chamadas/min). Uma chamada traz todos os ativos.
const BASE_URL = 'https://api.coingecko.com/api/v3';

export async function fetchCryptoQuotes(): Promise<CryptoQuote[]> {
  const ids = CRYPTO_ASSETS.map((asset) => asset.id).join(',');
  const url = `${BASE_URL}/coins/markets?vs_currency=brl&ids=${ids}&order=market_cap_desc&per_page=${CRYPTO_ASSETS.length}&page=1&sparkline=false`;
  const payload = await getJson(url, { label: 'CoinGecko' });
  if (!Array.isArray(payload)) throw new MarketHttpError('CoinGecko retornou dados inválidos.');

  const quotes: CryptoQuote[] = [];
  for (const item of payload) {
    if (!isRecord(item) || typeof item.id !== 'string') continue;
    const price = toNumber(item.current_price);
    if (price === null || price <= 0) continue;
    const updated = typeof item.last_updated === 'string' ? Date.parse(item.last_updated) : NaN;
    quotes.push({
      id: item.id,
      price,
      changePercent24h: toNumber(item.price_change_percentage_24h),
      changeAbs24h: toNumber(item.price_change_24h),
      marketCap: toNumber(item.market_cap),
      asOf: Number.isFinite(updated) ? updated : Date.now(),
    });
  }
  if (quotes.length === 0) throw new MarketHttpError('CoinGecko não retornou cotações.');
  return quotes;
}

const PERIOD_DAYS: Record<CryptoPeriod, number> = { '1d': 1, '1w': 7, '1m': 30, '3m': 90, '6m': 180, '1y': 365 };

export async function fetchCryptoHistory(id: string, period: CryptoPeriod): Promise<Point[]> {
  const url = `${BASE_URL}/coins/${id}/market_chart?vs_currency=brl&days=${PERIOD_DAYS[period]}`;
  const payload = await getJson(url, { label: 'CoinGecko' });
  if (!isRecord(payload) || !Array.isArray(payload.prices)) throw new MarketHttpError('CoinGecko retornou dados inválidos.');

  const points: Point[] = [];
  for (const pair of payload.prices) {
    if (!Array.isArray(pair)) continue;
    const t = toNumber(pair[0]);
    const v = toNumber(pair[1]);
    if (t !== null && v !== null && v > 0) points.push({ t, v });
  }
  if (points.length < 2) throw new MarketHttpError('Histórico indisponível para este ativo.');
  return downsample(points, 140);
}
