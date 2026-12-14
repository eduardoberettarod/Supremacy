import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { fetchBodyMetrics, saveBodyMetrics } from '@/services/bodyMetricsService';
import type { BodyMetrics, BodyState } from '@/services/bodyMetricsService';

const resource = createUserResource<BodyState>(fetchBodyMetrics);

export function useBodyMetrics() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  const refresh = useCallback((force: boolean) => {
    if (userId) void resource.load(userId, force);
  }, [userId]);

  useRefreshOnFocus(refresh);

  const save = useCallback(async (metrics: BodyMetrics) => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    const saved = await saveBodyMetrics(userId, metrics);
    resource.mutate(userId, () => ({ metrics: saved }));
  }, [userId]);

  return {
    metrics: state.data?.metrics ?? null,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    reload: () => resource.load(userId, true),
    save,
  };
}
