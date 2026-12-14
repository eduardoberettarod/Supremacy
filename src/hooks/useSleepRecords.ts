import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { createSleep, deleteSleep, fetchRecentSleep, updateSleep } from '@/services/sleepService';
import type { SleepInput, SleepRecord } from '@/services/sleepService';

const resource = createUserResource<SleepRecord[]>(fetchRecentSleep);
const EMPTY: SleepRecord[] = [];

const sortRecent = (records: SleepRecord[]) =>
  [...records].sort((a, b) => b.sleepDate.localeCompare(a.sleepDate));

export function useSleepRecords() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  const refresh = useCallback((force: boolean) => {
    if (userId) void resource.load(userId, force);
  }, [userId]);

  useRefreshOnFocus(refresh);

  const save = useCallback(async (input: SleepInput, id?: string) => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    const current = resource.get(userId).data ?? EMPTY;
    if (current.some((record) => record.sleepDate === input.sleepDate && record.id !== id)) {
      throw new Error('Já existe um registro de sono para essa data. Edite o registro existente.');
    }
    const saved = id ? await updateSleep(userId, id, input) : await createSleep(userId, input);
    resource.mutate(userId, (previous) =>
      sortRecent([...(previous ?? EMPTY).filter((record) => record.id !== saved.id), saved]),
    );
  }, [userId]);

  const remove = useCallback(async (id: string) => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    await deleteSleep(userId, id);
    resource.mutate(userId, (previous) => (previous ?? EMPTY).filter((record) => record.id !== id));
  }, [userId]);

  return {
    records: state.data ?? EMPTY,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    reload: () => resource.load(userId, true),
    save,
    remove,
  };
}
