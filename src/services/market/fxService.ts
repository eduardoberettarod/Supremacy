import { downsample, getJson, isoDate, isRecord, MarketHttpError, toNumber } from './http';
import type { FxCode, FxHistory, FxPeriod, FxQuote, FxQuotes, Point } from './types';

export type FxCurrency = { code: FxCode; symbol: string; name: string };

export const FX_CURRENCIES: readonly FxCurrency[] = [
  { code: 'USD', symbol: 'US$', name: 'Dólar americano' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'Libra esterlina' },
  { code: 'JPY', symbol: '¥', name: 'Iene japonês' },
  { code: 'CNY', symbol: 'CN¥', name: 'Yuan chinês' },
];

const CODES = FX_CURRENCIES.map((currency) => currency.code);

// Cotação atual: AwesomeAPI (sem chave; respostas com cache de ~1 min).
const AWESOME_URL = 'https://economia.awesomeapi.com.br/json/last';
// Histórico e contingência: Frankfurter (taxas de referência do BCE, 1 por dia útil).
// A v1 está marcada como descontinuada em favor da v2, mas segue disponível.
const FRANKFURTER_URL = 'https://api.frankfurter.dev/v1';

const invalid = (label: string) => new MarketHttpError(`${label} retornou dados inválidos.`);

async function fetchAwesome(): Promise<FxQuote[]> {
  const pairs = CODES.map((code) => `${code}-BRL`).join(',');
  const payload = await getJson(`${AWESOME_URL}/${pairs}`, { label: 'AwesomeAPI' });
  if (!isRecord(payload)) throw invalid('AwesomeAPI');

  return CODES.map((code) => {
    const item = payload[`${code}BRL`];
    if (!isRecord(item)) throw invalid('AwesomeAPI');
    const rate = toNumber(item.bid);
    const seconds = toNumber(item.timestamp);
    if (rate === null || rate <= 0 || seconds === null) throw invalid('AwesomeAPI');
    return {
      code,
      rate,
      changePercent: toNumber(item.pctChange),
      changeAbs: toNumber(item.varBid),
      asOf: seconds * 1000,
      delayed: false,
    };
  });
}

type DailyRates = { date: string; rates: Record<string, number> }[];

async function fetchEcbRange(start: Date, end: Date): Promise<DailyRates> {
  // Base BRL: uma única chamada traz as cinco moedas (depois invertemos para R$ por moeda).
  const url = `${FRANKFURTER_URL}/${isoDate(start)}..${isoDate(end)}?base=BRL&symbols=${CODES.join(',')}`;
  const payload = await getJson(url, { label: 'Frankfurter' });
  if (!isRecord(payload) || !isRecord(payload.rates)) throw invalid('Frankfurter');

  return Object.entries(payload.rates)
    .filter((entry): entry is [string, Record<string, unknown>] => isRecord(entry[1]))
    .map(([date, values]) => {
      const rates: Record<string, number> = {};
      for (const code of CODES) {
        const value = toNumber(values[code]);
        if (value !== null && value > 0) rates[code] = value;
      }
      return { date, rates };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchEcbQuotes(): Promise<FxQuote[]> {
  const end = new Date();
  const days = await fetchEcbRange(new Date(end.getTime() - 14 * 86_400_000), end);
  if (days.length < 2) throw new MarketHttpError('Não há cotações suficientes do BCE.');

  const previous = days[days.length - 2];
  const latest = days[days.length - 1];
  return CODES.map((code) => {
    const now = latest.rates[code];
    const before = previous.rates[code];
    if (!now || !before) throw invalid('Frankfurter');
    const rate = 1 / now;
    const prevRate = 1 / before;
    return {
      code,
      rate,
      changePercent: ((rate - prevRate) / prevRate) * 100,
      changeAbs: rate - prevRate,
      asOf: Date.parse(`${latest.date}T15:00:00Z`), // publicação do BCE ~16h CET
      delayed: true,
    };
  });
}

export async function fetchFxQuotes(): Promise<FxQuotes> {
  try {
    return { source: 'awesomeapi', quotes: await fetchAwesome() };
  } catch (primaryError) {
    try {
      return { source: 'ecb', quotes: await fetchEcbQuotes() };
    } catch {
      throw primaryError;
    }
  }
}

const PERIOD_DAYS: Record<FxPeriod, number> = { '1w': 7, '1m': 30, '3m': 90, '6m': 182, '1y': 365 };

export async function fetchFxHistory(period: FxPeriod): Promise<FxHistory> {
  const end = new Date();
  const start = new Date(end.getTime() - PERIOD_DAYS[period] * 86_400_000);
  const days = await fetchEcbRange(start, end);

  const history = {} as FxHistory;
  for (const code of CODES) {
    const points: Point[] = days
      .filter((day) => day.rates[code])
      .map((day) => ({ t: Date.parse(`${day.date}T12:00:00Z`), v: 1 / day.rates[code] }));
    history[code] = downsample(points, 160);
  }
  if (CODES.every((code) => history[code].length < 2)) throw new MarketHttpError('Histórico de câmbio indisponível.');
  return history;
}
