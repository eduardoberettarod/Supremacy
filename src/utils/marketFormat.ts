const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const pad = (n: number) => String(n).padStart(2, '0');

// 1234.5, 2 -> "1.234,50"
export function formatDecimal(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const body = frac ? `${grouped},${frac}` : grouped;
  return value < 0 && Number(fixed) !== 0 ? `-${body}` : body;
}

export const formatBRL = (value: number, decimals = 2) => `R$ ${formatDecimal(value, decimals)}`;

// 0.35 -> "+0,35%" | null -> "—"
export function formatPercent(value: number | null | undefined, signed = true, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const text = formatDecimal(value, decimals);
  return `${signed && value > 0 && Number(Math.abs(value).toFixed(decimals)) !== 0 ? '+' : ''}${text}%`;
}

export function formatSigned(value: number, decimals = 2): string {
  const text = formatDecimal(value, decimals);
  return value > 0 && Number(Math.abs(value).toFixed(decimals)) !== 0 ? `+${text}` : text;
}

export function formatSignedBRL(value: number, decimals = 2): string {
  const text = formatDecimal(Math.abs(value), decimals);
  if (Number(Math.abs(value).toFixed(decimals)) === 0) return `R$ ${text}`;
  return `${value > 0 ? '+' : '-'}R$ ${text}`;
}

// 1.98e12 -> "R$ 1,98 tri"
export function formatCompactBRL(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value >= 1e12) return `R$ ${formatDecimal(value / 1e12, 2)} tri`;
  if (value >= 1e9) return `R$ ${formatDecimal(value / 1e9, 2)} bi`;
  if (value >= 1e6) return `R$ ${formatDecimal(value / 1e6, 2)} mi`;
  return formatBRL(value, 0);
}

export const formatClock = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatDateBr = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export const formatDayMonth = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

// "out/2026"
export const formatMonthYear = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]}/${d.getFullYear()}`;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isToday = (ms: number, now = Date.now()) => sameDay(new Date(ms), new Date(now));

// "hoje às 14:32" | "ontem às 21:59" | "12/12 às 21:59"
export function formatUpdated(ms: number, now = Date.now()): string {
  const date = new Date(ms);
  const today = new Date(now);
  const yesterday = new Date(now - 86_400_000);
  if (sameDay(date, today)) return `hoje às ${formatClock(ms)}`;
  if (sameDay(date, yesterday)) return `ontem às ${formatClock(ms)}`;
  return `${formatDayMonth(ms)} às ${formatClock(ms)}`;
}

// Rótulo do eixo X conforme a amplitude do gráfico.
export function formatAxisDate(ms: number, spanMs: number): string {
  if (spanMs <= 36 * 3_600_000) return formatClock(ms);
  if (spanMs <= 200 * 86_400_000) return formatDayMonth(ms);
  return formatMonthYear(ms);
}

// Cotação em reais: moedas de valor baixo (iene) ganham mais casas.
export const fxDecimals = (rate: number) => (rate < 0.1 ? 5 : 4);

export const cryptoDecimals = (price: number) => (price >= 1 ? 2 : 4);

// Selic anual -> equivalente mensal composto (conversão aproximada).
export const annualToMonthly = (annualPercent: number) => ((1 + annualPercent / 100) ** (1 / 12) - 1) * 100;
