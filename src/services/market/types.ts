export type Point = { t: number; v: number };

/* ---------- Câmbio ---------- */
export type FxCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CNY';
export type FxPeriod = '1w' | '1m' | '3m' | '6m' | '1y';

export type FxQuote = {
  code: FxCode;
  rate: number; // reais por 1 unidade da moeda
  changePercent: number | null;
  changeAbs: number | null;
  asOf: number; // epoch ms da cotação
  delayed: boolean; // true: referência diária (BCE), não é cotação intradiária
};
export type FxQuotes = { source: 'awesomeapi' | 'ecb'; quotes: FxQuote[] };
export type FxHistory = Record<FxCode, Point[]>;

/* ---------- Criptomoedas ---------- */
export type CryptoQuote = {
  id: string;
  price: number;
  changePercent24h: number | null;
  changeAbs24h: number | null;
  marketCap: number | null;
  asOf: number;
};
export type CryptoPeriod = '1d' | FxPeriod;

/* ---------- Indicadores do Brasil ---------- */
export type Observation = { value: number; date: number };
export type BcbIndicators = {
  selic: (Observation & { history: Point[] }) | null; // meta, % a.a.; history só com as mudanças
  cdi: Observation | null; // % a.a. (base 252)
  ipcaMonthly: Observation | null; // % no mês
  ipca12m: Observation | null; // % acumulado em 12 meses
  monthly: { selic: Point[]; cdi: Point[]; ipca12m: Point[] }; // últimos 24 meses, 1 ponto por mês
};

export type IbovData = {
  price: number;
  previousClose: number | null;
  changePercent: number | null;
  changeAbs: number | null;
  asOf: number;
  daily: Point[]; // 1 ano de fechamentos diários
};
