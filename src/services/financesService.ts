export type UsdBrlTrend = {
  rate: number;
  changePercent: number;
};

const API_URL = "https://api.frankfurter.dev/v1";
const LOOKBACK_DAYS = 14;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function fetchUsdBrlTrend(signal?: AbortSignal): Promise<UsdBrlTrend> {
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - LOOKBACK_DAYS);

  const start = startDate.toISOString().slice(0, 10);
  const end = endDate.toISOString().slice(0, 10);
  const response = await fetch(
    `${API_URL}/${start}..${end}?base=USD&symbols=BRL`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(`Falha ao buscar cotação do dólar (HTTP ${response.status}).`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !isRecord(payload.rates)) {
    throw new Error("A API retornou dados inválidos para a cotação do dólar.");
  }

  const observations = Object.entries(payload.rates)
    .map(([date, value]) => {
      if (!isRecord(value) || typeof value.BRL !== "number" || !Number.isFinite(value.BRL) || value.BRL <= 0) {
        return null;
      }

      return { date, rate: value.BRL };
    })
    .filter((observation): observation is { date: string; rate: number } => observation !== null)
    .sort((first, second) => first.date.localeCompare(second.date));

  if (observations.length < 2) {
    throw new Error("Não há cotações suficientes para calcular a variação do dólar.");
  }

  const previous = observations[observations.length - 2];
  const latest = observations[observations.length - 1];

  return {
    rate: latest.rate,
    changePercent: ((latest.rate - previous.rate) / previous.rate) * 100,
  };
}
