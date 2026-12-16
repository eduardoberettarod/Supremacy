export class MarketHttpError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'MarketHttpError';
    this.status = status;
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Aceita número ou texto numérico ("5.4231"); qualquer outra coisa vira null.
export function toNumber(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
}

// Depois de um 429, a mesma API fica em pausa para não piorar o bloqueio.
const COOLDOWN_MS = 60_000;
const cooldownUntil = new Map<string, number>();

const hostOf = (url: string) => /^https?:\/\/([^/]+)/.exec(url)?.[1] ?? url;

type Options = { label: string; timeoutMs?: number; headers?: Record<string, string> };

export async function getJson(url: string, { label, timeoutMs = 12_000, headers }: Options): Promise<unknown> {
  const host = hostOf(url);
  const blockedUntil = cooldownUntil.get(host) ?? 0;
  if (blockedUntil > Date.now()) {
    throw new MarketHttpError(`${label}: limite de requisições atingido. Tente novamente em instantes.`, 429);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json', ...headers } });
    if (response.status === 429) {
      cooldownUntil.set(host, Date.now() + COOLDOWN_MS);
      throw new MarketHttpError(`${label}: limite de requisições atingido. Tente novamente em instantes.`, 429);
    }
    if (!response.ok) throw new MarketHttpError(`${label} indisponível (HTTP ${response.status}).`, response.status);
    try {
      return await response.json();
    } catch {
      throw new MarketHttpError(`${label} retornou uma resposta inválida.`);
    }
  } catch (error) {
    if (error instanceof MarketHttpError) throw error;
    if (controller.signal.aborted) throw new MarketHttpError(`${label} demorou demais para responder.`);
    throw error; // falha de rede: errorMessage() traduz
  } finally {
    clearTimeout(timer);
  }
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

// Reduz a quantidade de pontos para manter o gráfico leve, preservando o último.
export function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = (items.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => items[Math.round(i * step)]);
}
