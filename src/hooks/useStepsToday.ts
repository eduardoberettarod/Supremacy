import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
import { getStepsSnapshot, requestStepsAccess } from '@/services/stepsService';
import type { StepsSnapshot } from '@/services/stepsService';
import { useDailyStepsGoal } from '@/hooks/useDailyStepsGoal';
import {
  getCachedStepsHistory,
  syncAndGetStepsHistory,
} from '@/services/stepsSyncService';

export type StepsViewState =
  | StepsSnapshot
  | { status: 'loading' }
  | { status: 'permission-denied' }
  | { status: 'error'; message: string };

export function useStepsToday() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [steps, setSteps] = useState<StepsViewState>({ status: 'loading' });
  const [week, setWeek] = useState(() => getCachedStepsHistory(userId) ?? []);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isRequestingAccess, setIsRequestingAccess] = useState(false);
  const focused = useRef(false);
  const refreshId = useRef(0);
  const { goal, setGoal, isGoalLoading, goalError, reloadGoal } = useDailyStepsGoal(userId);

  const refresh = useCallback(async (forceRefresh = false) => {
    const requestId = ++refreshId.current;
    let result: StepsViewState;
    try {
      result = await getStepsSnapshot(forceRefresh);
    } catch (error) {
      result = {
        status: 'error',
        message: error instanceof Error ? error.message : String(error),
      };
    }

    if (!focused.current || requestId !== refreshId.current) return;
    setSteps(result);
    if (!userId) {
      setSyncError('É necessário entrar para sincronizar os passos.');
      return;
    }

    try {
      const currentGoal = await reloadGoal();
      const localDays = result.status === 'ready' ? result.days : [];
      const history = await syncAndGetStepsHistory(
        userId,
        localDays,
        currentGoal.ready ? currentGoal.goal : null,
        forceRefresh,
      );
      if (focused.current && requestId === refreshId.current) {
        setWeek(history);
        setSyncError(null);
      }
    } catch (error) {
      if (focused.current && requestId === refreshId.current) {
        setSyncError(error instanceof Error ? error.message : String(error));
        setWeek(
          getCachedStepsHistory(userId)
          ?? (result.status === 'ready' ? result.days : []),
        );
      }
    }
  }, [reloadGoal, userId]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void refresh();
      return () => {
        focused.current = false;
        refreshId.current += 1;
      };
    }, [refresh]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && focused.current) void refresh(true);
    });

    return () => subscription.remove();
  }, [refresh]);

  const requestAccess = useCallback(async () => {
    setIsRequestingAccess(true);
    try {
      const result = await requestStepsAccess();
      if (result.status === 'granted') {
        await refresh(true);
      } else if (focused.current) {
        setSteps(result);
      }
    } catch (error) {
      if (focused.current) {
        setSteps({
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      }
    } finally {
      setIsRequestingAccess(false);
    }
  }, [refresh]);

  return {
    steps,
    goal,
    setGoal,
    isGoalLoading,
    goalError,
    week,
    syncError,
    isRequestingAccess,
    refresh,
    requestAccess,
  };
}
