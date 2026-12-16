import { downsample, getJson, isRecord, MarketHttpError, toNumber } from './http';
import type { IbovData, Point } from './types';

/*
 * Ibovespa: não há API oficial gratuita sem chave. Usamos o endpoint de gráfico do
 * Yahoo Finance (^BVSP), não documentado, com atraso (~15 min) e uso pessoal.
 * Se deixar de funcionar, só este arquivo precisa ser trocado.
 * (A brapi exigiria um token no app, o que expõe a chave.)
 */
const URL = 'https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?range=1y&interval=1d';

// Dia (UTC-3, horário de Brasília) de um instante, como número comparável.
const brDay = (ms: number) => Math.floor((ms - 3 * 3_600_000) / 86_400_000);

export async function fetchIbov(): Promise<IbovData> {
  const payload = await getJson(URL, { label: 'Yahoo Finance', headers: { 'User-Agent': 'Mozilla/5.0 (Supremacy personal app)' } });
  const result = isRecord(payload) && isRecord(payload.chart) && Array.isArray(payload.chart.result) ? payload.chart.result[0] : null;
  if (!isRecord(result) || !isRecord(result.meta) || !Array.isArray(result.timestamp)) {
    throw new MarketHttpError('Yahoo Finance retornou dados inválidos.');
  }

  const quote = isRecord(result.indicators) && Array.isArray(result.indicators.quote) ? result.indicators.quote[0] : null;
  const closes = isRecord(quote) && Array.isArray(quote.close) ? quote.close : [];
  const daily: Point[] = [];
  result.timestamp.forEach((seconds: unknown, i: number) => {
    const t = toNumber(seconds);
    const v = toNumber(closes[i]);
    if (t !== null && v !== null && v > 0) daily.push({ t: t * 1000, v });
  });

  const price = toNumber(result.meta.regularMarketPrice);
  const marketTime = toNumber(result.meta.regularMarketTime);
  if (price === null || price <= 0 || marketTime === null || daily.length < 2) {
    throw new MarketHttpError('Yahoo Finance não retornou a cotação do Ibovespa.');
  }
  const asOf = marketTime * 1000;

  // Fechamento anterior = último pregão anterior ao dia da cotação.
  const before = daily.filter((point) => brDay(point.t) < brDay(asOf));
  const previousClose = before.length ? before[before.length - 1].v : null;

  // O último ponto diário é o pregão corrente: usa o preço mais recente.
  const history = daily.filter((point) => brDay(point.t) < brDay(asOf));
  history.push({ t: asOf, v: price });

  return {
    price,
    previousClose,
    changePercent: previousClose ? ((price - previousClose) / previousClose) * 100 : null,
    changeAbs: previousClose ? price - previousClose : null,
    asOf,
    daily: downsample(history, 260),
  };
}
