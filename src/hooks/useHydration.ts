import { useCallback, useMemo } from 'react';

import { dialog } from '@/components/Dialog';
import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import {
  fetchHydrationToday,
  MAX_DAILY_ML,
  MAX_GOAL_ML,
  MIN_GOAL_ML,
  saveHydration,
} from '@/services/hydrationService';
import type { HydrationDay } from '@/services/hydrationService';
import { errorMessage } from '@/utils/errors';
import { localDateKey } from '@/utils/localDate';

const resource = createUserResource<HydrationDay>(fetchHydrationToday);

// Escritas serializadas por usuário; cada uma grava o estado mais recente (toques rápidos viram poucas gravações).
const writeQueues = new Map<string, Promise<void>>();
const pendingWrites = new Map<string, number>();

async function persist(userId: string) {
  pendingWrites.set(userId, (pendingWrites.get(userId) ?? 0) + 1);
  const previous = writeQueues.get(userId) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(async () => {
    const day = resource.get(userId).data;
    if (day) await saveHydration(userId, day);
  });
  writeQueues.set(userId, run);
  try {
    await run;
  } finally {
    pendingWrites.set(userId, Math.max(0, (pendingWrites.get(userId) ?? 1) - 1));
    if (writeQueues.get(userId) === run) writeQueues.delete(userId);
  }
}

export function useHydration() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);
  const today = localDateKey(new Date());

  // Se o dia virou com o app aberto, o consumo exibido já é o do novo dia (0) até o recarregamento.
  const day = useMemo<HydrationDay | null>(() => {
    if (!state.data) return null;
    return state.data.date === today ? state.data : { date: today, consumedMl: 0, goalMl: state.data.goalMl };
  }, [state.data, today]);

  const refresh = useCallback((force: boolean) => {
    if (!userId || (pendingWrites.get(userId) ?? 0) > 0) return;
    const loadedDate = resource.get(userId).data?.date;
    void resource.load(userId, force || (loadedDate !== undefined && loadedDate !== localDateKey(new Date())));
  }, [userId]);

  useRefreshOnFocus(refresh);

  // Atualização otimista: a interface muda na hora; em falha, volta ao valor salvo e informa o erro.
  const apply = useCallback(async (change: (current: HydrationDay) => HydrationDay) => {
    if (!userId) return;
    const base = resource.get(userId).data;
    if (!base) return;
    const todayKey = localDateKey(new Date());
    const start = base.date === todayKey ? base : { date: todayKey, consumedMl: 0, goalMl: base.goalMl };

    resource.mutate(userId, () => change(start));
    try {
      await persist(userId);
      return true;
    } catch (error) {
      await resource.load(userId, true);
      if (resource.get(userId).error) resource.mutate(userId, () => start);
      resource.fail(userId, `Não foi possível salvar: ${errorMessage(error)}`);
      dialog.toast('Não foi possível salvar', 'error', errorMessage(error));
      return false;
    }
  }, [userId]);

  const add = useCallback(
    (ml: number) => apply((current) => ({ ...current, consumedMl: Math.min(MAX_DAILY_ML, current.consumedMl + ml) })),
    [apply],
  );

  const setGoal = useCallback((goalMl: number) => {
    if (!Number.isInteger(goalMl) || goalMl < MIN_GOAL_ML || goalMl > MAX_GOAL_ML) return Promise.resolve(false);
    return apply((current) => ({ ...current, goalMl }));
  }, [apply]);

  const reset = useCallback(() => apply((current) => ({ ...current, consumedMl: 0 })), [apply]);

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return { day, loading: state.loading, error: state.error, add, setGoal, reset, reload };
}
