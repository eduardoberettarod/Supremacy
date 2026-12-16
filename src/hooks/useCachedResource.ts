import { useEffect, useRef, useState } from 'react';

import { cached, peek } from '@/services/market/cache';
import { errorMessage } from '@/utils/errors';

export type ResourceView<T> = {
  data: T | null;
  at: number; // quando o dado foi obtido (epoch ms)
  loading: boolean;
  error: string | null; // falha da última tentativa (pode haver dado antigo junto)
  stale: boolean; // o dado exibido é o último salvo, não um atual
};

// force: atualização manual (ignora o TTL); soft: reavaliação por foco/volta ao app (respeita o TTL).
export type RefreshSignal = { force: number; soft: number };
export const NO_REFRESH: RefreshSignal = { force: 0, soft: 0 };

type State<T> = ResourceView<T> & { key: string | null };

/*
 * Lê um recurso com cache: pinta na hora o que já estiver salvo e atualiza em seguida.
 * `key = null` desliga o recurso (ex.: gráfico ainda recolhido).
 */
export function useCachedResource<T>(
  key: string | null,
  ttlMs: number,
  fetcher: () => Promise<T>,
  refresh: RefreshSignal = NO_REFRESH,
): ResourceView<T> {
  const [state, setState] = useState<State<T>>({ key, data: null, at: 0, loading: key !== null, error: null, stale: false });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const handledForce = useRef(refresh.force);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    let done = false;
    const force = handledForce.current !== refresh.force;
    handledForce.current = refresh.force;

    setState((prev) => (prev.key === key ? { ...prev, loading: true } : { key, data: null, at: 0, loading: true, error: null, stale: false }));

    peek<T>(key).then((hit) => {
      if (alive && !done && hit) setState({ key, data: hit.data, at: hit.at, loading: true, error: null, stale: false });
    });

    cached(key, ttlMs, () => fetcherRef.current(), { force })
      .then((result) => {
        done = true;
        if (alive) setState({ key, data: result.data, at: result.at, loading: false, error: result.error ?? null, stale: result.stale });
      })
      .catch((error: unknown) => {
        done = true;
        if (!alive) return;
        setState((prev) => ({ ...prev, key, loading: false, error: errorMessage(error), stale: prev.key === key && prev.data !== null }));
      });

    return () => {
      alive = false;
    };
  }, [key, ttlMs, refresh.force, refresh.soft]);

  if (state.key !== key) return { data: null, at: 0, loading: key !== null, error: null, stale: false };
  return state;
}
