import { useMemo, useSyncExternalStore } from 'react';

import { errorMessage } from '@/utils/errors';

export type ResourceState<T> = {
  data: T | null;
  loading: boolean; // true somente enquanto ainda não há dados carregados
  error: string | null;
  loadedAt: number;
};

/*
 * Cache compartilhado por usuário: dashboard e telas de detalhe leem o mesmo
 * estado, então a consulta roda uma vez (TTL + requisição em andamento
 * compartilhada) e qualquer alteração aparece nas duas telas imediatamente.
 */
export function createUserResource<T>(fetcher: (userId: string) => Promise<T>, ttlMs = 15_000) {
  const initial: ResourceState<T> = { data: null, loading: true, error: null, loadedAt: 0 };
  const states = new Map<string, ResourceState<T>>();
  const listeners = new Map<string, Set<() => void>>();
  const inflight = new Map<string, Promise<void>>();

  const get = (userId: string) => states.get(userId) ?? initial;

  const publish = (userId: string, next: ResourceState<T>) => {
    states.set(userId, next);
    listeners.get(userId)?.forEach((listener) => listener());
  };

  function load(userId: string, force = false): Promise<void> {
    if (!userId) return Promise.resolve();
    const current = get(userId);
    if (!force && current.data !== null && Date.now() - current.loadedAt < ttlMs) return Promise.resolve();

    const running = inflight.get(userId);
    if (running) return running;

    if (current.data === null && (!current.loading || current.error)) {
      publish(userId, { ...current, loading: true, error: null });
    }

    const request = fetcher(userId)
      .then((data) => publish(userId, { data, loading: false, error: null, loadedAt: Date.now() }))
      .catch((error: unknown) => publish(userId, { ...get(userId), loading: false, error: errorMessage(error) }))
      .finally(() => inflight.delete(userId));
    inflight.set(userId, request);
    return request;
  }

  function mutate(userId: string, updater: (previous: T | null) => T) {
    publish(userId, { data: updater(get(userId).data), loading: false, error: null, loadedAt: Date.now() });
  }

  function fail(userId: string, message: string) {
    publish(userId, { ...get(userId), error: message });
  }

  function useResource(userId: string): ResourceState<T> {
    const subscribe = useMemo(
      () => (listener: () => void) => {
        const set = listeners.get(userId) ?? new Set<() => void>();
        set.add(listener);
        listeners.set(userId, set);
        return () => {
          set.delete(listener);
          if (set.size === 0) listeners.delete(userId);
        };
      },
      [userId],
    );
    return useSyncExternalStore(subscribe, () => get(userId), () => get(userId));
  }

  return { get, load, mutate, fail, useResource };
}
