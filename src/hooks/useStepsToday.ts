import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { getStepsSnapshot, requestStepsAccess } from '@/services/stepsService';
import type { StepsSnapshot } from '@/services/stepsService';
import { useDailyStepsGoal } from '@/hooks/useDailyStepsGoal';

export type StepsViewState =
  | StepsSnapshot
  | { status: 'loading' }
  | { status: 'permission-denied' }
  | { status: 'error'; message: string };

export function useStepsToday() {
  const [steps, setSteps] = useState<StepsViewState>({ status: 'loading' });
  const [isRequestingAccess, setIsRequestingAccess] = useState(false);
  const focused = useRef(false);
  const refreshId = useRef(0);
  const { goal, setGoal, isGoalLoading, goalError } = useDailyStepsGoal();

  const refresh = useCallback(async () => {
    const requestId = ++refreshId.current;
    try {
      const result = await getStepsSnapshot();
      if (focused.current && requestId === refreshId.current) setSteps(result);
    } catch (error) {
      if (focused.current && requestId === refreshId.current) {
        setSteps({
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }, []);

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
      if (state === 'active' && focused.current) void refresh();
    });

    return () => subscription.remove();
  }, [refresh]);

  const requestAccess = useCallback(async () => {
    setIsRequestingAccess(true);
    try {
      const result = await requestStepsAccess();
      if (result.status === 'granted') {
        await refresh();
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
    isRequestingAccess,
    refresh,
    requestAccess,
  };
}
