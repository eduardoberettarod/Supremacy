import AsyncStorage from '@react-native-async-storage/async-storage';

import { errorMessage } from '@/utils/errors';

/*
 * Cache de dados de mercado (globais, não por usuário):
 * - memória + AsyncStorage, com TTL por chave;
 * - requisições simultâneas da mesma chave são compartilhadas;
 * - se a rede falha, devolve o último dado salvo marcado como `stale`;
 * - atualização manual respeita um intervalo mínimo para não estourar limites das APIs.
 */
const PREFIX = 'supremacy:market:v1:';
const FORCE_MIN_AGE_MS = 20_000;

type Entry<T> = { at: number; data: T };
export type CachedResult<T> = { data: T; at: number; stale: boolean; error?: string };

const memory = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<Entry<unknown>>>();

async function readEntry<T>(key: string): Promise<Entry<T> | null> {
  const hit = memory.get(key);
  if (hit) return hit as Entry<T>;
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || typeof (parsed as Entry<T>).at !== 'number') return null;
    memory.set(key, parsed as Entry<unknown>);
    return parsed as Entry<T>;
  } catch {
    return null;
  }
}

// Lê o que já está salvo, sem rede (para pintar a tela imediatamente).
export async function peek<T>(key: string): Promise<{ data: T; at: number } | null> {
  return readEntry<T>(key);
}

export async function cached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options: { force?: boolean } = {},
): Promise<CachedResult<T>> {
  const entry = await readEntry<T>(key);
  const age = entry ? Date.now() - entry.at : Infinity;
  const fresh = entry !== null && age < (options.force ? FORCE_MIN_AGE_MS : ttlMs);
  if (entry && fresh) return { data: entry.data, at: entry.at, stale: false };

  let pending = inflight.get(key) as Promise<Entry<T>> | undefined;
  if (!pending) {
    pending = fetcher()
      .then((data) => {
        const next: Entry<T> = { at: Date.now(), data };
        memory.set(key, next);
        AsyncStorage.setItem(PREFIX + key, JSON.stringify(next)).catch(() => undefined);
        return next;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, pending as Promise<Entry<unknown>>);
  }

  try {
    const next = await pending;
    return { data: next.data, at: next.at, stale: false };
  } catch (error) {
    // Mantém o último dado válido, identificado como não atual.
    if (entry) return { data: entry.data, at: entry.at, stale: true, error: errorMessage(error) };
    throw error;
  }
}
