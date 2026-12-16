import { getJson, isRecord, MarketHttpError, toNumber } from './http';
import type { BcbIndicators, Observation, Point } from './types';

// SGS do Banco Central. Séries diárias exigem datas (janela máxima de 10 anos).
const SGS_URL = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs';
const SERIES = {
  selicTarget: 432, // Meta Selic definida pelo Copom (% a.a.)
  cdiAnnual: 4389, // CDI anualizado, base 252 (% a.a.)
  ipcaMonthly: 433, // IPCA, variação mensal (%)
  ipca12m: 13522, // IPCA, acumulado em 12 meses (%)
} as const;

const pad = (n: number) => String(n).padStart(2, '0');
const brDate = (date: Date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

// "15/12/2026" -> meio-dia UTC, para o dia não mudar por fuso horário.
function parseBrDate(text: string): number | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  return Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]), 12);
}

async function fetchSeries(code: number, monthsBack: number): Promise<Point[]> {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth() - monthsBack, 1);
  const url = `${SGS_URL}.${code}/dados?formato=json&dataInicial=${brDate(start)}&dataFinal=${brDate(end)}`;
  const payload = await getJson(url, { label: 'Banco Central' });
  if (!Array.isArray(payload)) throw new MarketHttpError('O Banco Central retornou dados inválidos.');

  const points: Point[] = [];
  for (const row of payload) {
    if (!isRecord(row) || typeof row.data !== 'string') continue;
    const t = parseBrDate(row.data);
    const v = toNumber(row.valor);
    if (t !== null && v !== null) points.push({ t, v });
  }
  // A ordem varia entre séries: ordenamos sempre.
  return points.sort((a, b) => a.t - b.t);
}

const last = (points: Point[]): Observation | null => {
  const point = points[points.length - 1];
  return point ? { value: point.v, date: point.t } : null;
};

// Só os dias em que a taxa mudou (a Selic é uma série em degraus) + o último dia.
function changesOnly(points: Point[]): Point[] {
  const result = points.filter((point, i) => i === 0 || point.v !== points[i - 1].v);
  const tail = points[points.length - 1];
  if (tail && result[result.length - 1] !== tail) result.push(tail);
  return result;
}

// Último valor de cada mês, limitado aos N meses mais recentes.
function lastPerMonth(points: Point[], months: number): Point[] {
  const byMonth = new Map<string, Point>();
  for (const point of points) {
    const d = new Date(point.t);
    byMonth.set(`${d.getUTCFullYear()}-${d.getUTCMonth()}`, point);
  }
  return Array.from(byMonth.values()).slice(-months);
}

export async function fetchBcbIndicators(): Promise<BcbIndicators> {
  const [selic, cdi, ipcaM, ipca12] = await Promise.allSettled([
    fetchSeries(SERIES.selicTarget, 60),
    fetchSeries(SERIES.cdiAnnual, 25),
    fetchSeries(SERIES.ipcaMonthly, 14),
    fetchSeries(SERIES.ipca12m, 26),
  ]);

  const ok = <T,>(result: PromiseSettledResult<T>) => (result.status === 'fulfilled' ? result.value : null);
  const selicPoints = ok(selic);
  const cdiPoints = ok(cdi);
  const ipcaMonthlyPoints = ok(ipcaM);
  const ipca12Points = ok(ipca12);

  const failures = [selic, cdi, ipcaM, ipca12].filter((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (failures.length === 4) throw failures[0].reason;

  const selicLast = selicPoints ? last(selicPoints) : null;
  return {
    selic: selicPoints && selicLast ? { ...selicLast, history: changesOnly(selicPoints) } : null,
    cdi: cdiPoints ? last(cdiPoints) : null,
    ipcaMonthly: ipcaMonthlyPoints ? last(ipcaMonthlyPoints) : null,
    ipca12m: ipca12Points ? last(ipca12Points) : null,
    monthly: {
      selic: selicPoints ? lastPerMonth(selicPoints, 24) : [],
      cdi: cdiPoints ? lastPerMonth(cdiPoints, 24) : [],
      ipca12m: ipca12Points ? ipca12Points.slice(-24) : [],
    },
  };
}
