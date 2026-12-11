import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getLatestDailyStepsGoal, saveDailyStepsGoal } from '@/services/stepsSyncService';

export const DEFAULT_DAILY_STEPS_GOAL = 8000;
const MIN_DAILY_STEPS_GOAL = 2000;
const MAX_DAILY_STEPS_GOAL = 30000;
const LEGACY_STORAGE_KEY = 'health.dailyStepsGoal';

type GoalState = {
  goal: number;
  isLoading: boolean;
  error: string | null;
  ready: boolean;
  pendingSync: boolean;
};

type GoalListener = (state: GoalState) => void;

const goalStates = new Map<string, GoalState>();
const goalListeners = new Map<string, Set<GoalListener>>();
const loadPromises = new Map<string, Promise<void>>();
const writeQueues = new Map<string, Promise<void>>();
const revisions = new Map<string, number>();

function storageKey(userId: string) {
  return `health.dailyStepsGoal.${userId}`;
}

function initialState(): GoalState {
  return { goal: DEFAULT_DAILY_STEPS_GOAL, isLoading: true, error: null, ready: false, pendingSync: false };
}

function readStoredGoal(value: string | null) {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'number') return { goal: parsed, pendingSync: false };
    if (typeof parsed === 'object' && parsed !== null && 'goal' in parsed) {
      const saved = parsed as { goal: unknown; pendingSync?: unknown };
      if (typeof saved.goal === 'number') {
        return { goal: saved.goal, pendingSync: saved.pendingSync === true };
      }
    }
  } catch {
    const legacyGoal = Number(value);
    if (Number.isInteger(legacyGoal)) return { goal: legacyGoal, pendingSync: false };
  }
  return null;
}

function validGoal(goal: number) {
  return Number.isInteger(goal) && goal >= MIN_DAILY_STEPS_GOAL && goal <= MAX_DAILY_STEPS_GOAL;
}

function publishGoal(userId: string, state: GoalState) {
  goalStates.set(userId, state);
  goalListeners.get(userId)?.forEach((listener) => listener(state));
}

function persistGoal(userId: string, state: GoalState) {
  const previousWrite = writeQueues.get(userId) ?? Promise.resolve();
  const write = previousWrite
    .catch(() => undefined)
    .then(() => AsyncStorage.setItem(storageKey(userId), JSON.stringify({
      goal: state.goal,
      pendingSync: state.pendingSync,
    })));
  writeQueues.set(userId, write);
  return write.finally(() => {
    if (writeQueues.get(userId) === write) writeQueues.delete(userId);
  });
}

function loadGoal(userId: string) {
  const existing = loadPromises.get(userId);
  if (existing) return existing;

  const load = (async () => {
    const currentRevision = revisions.get(userId) ?? 0;
    let stored = readStoredGoal(await AsyncStorage.getItem(storageKey(userId)));
    if (!stored) {
      const legacy = readStoredGoal(await AsyncStorage.getItem(LEGACY_STORAGE_KEY));
      if (legacy) {
        stored = legacy;
        await AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    }

    let remoteGoal: number | null = null;
    let remoteAvailable = false;
    let loadError: string | null = null;
    try {
      remoteGoal = await getLatestDailyStepsGoal(userId);
      remoteAvailable = true;
    } catch (error) {
      loadError = error instanceof Error ? error.message : String(error);
    }

    if ((revisions.get(userId) ?? 0) !== currentRevision) return;

    const pendingSync = stored?.pendingSync === true
      || (remoteAvailable && remoteGoal === null);
    const goal = stored?.pendingSync
      ? stored.goal
      : remoteGoal ?? stored?.goal ?? DEFAULT_DAILY_STEPS_GOAL;
    const nextState: GoalState = {
      goal,
      isLoading: false,
      error: loadError,
      ready: remoteAvailable || stored?.pendingSync === true,
      pendingSync,
    };
    publishGoal(userId, nextState);
    await persistGoal(userId, nextState);
  })()
    .catch((error: unknown) => {
      const previous = goalStates.get(userId) ?? initialState();
      publishGoal(userId, {
        ...previous,
        isLoading: false,
        error: error instanceof Error ? error.message : String(error),
      });
    })
    .finally(() => {
      loadPromises.delete(userId);
    });

  loadPromises.set(userId, load);
  return load;
}

async function retryGoalSync(userId: string) {
  const state = goalStates.get(userId) ?? initialState();
  if (!state.ready || !state.pendingSync) return state;

  try {
    await saveDailyStepsGoal(userId, state.goal);
    const synced = { ...state, pendingSync: false, error: null };
    publishGoal(userId, synced);
    await persistGoal(userId, synced);
    return synced;
  } catch (error) {
    const failed = {
      ...state,
      error: error instanceof Error ? error.message : String(error),
    };
    publishGoal(userId, failed);
    return failed;
  }
}

async function refreshGoal(userId: string) {
  await loadGoal(userId);
  const current = goalStates.get(userId) ?? initialState();
  if (!current.ready) return current;
  if (current.pendingSync) return retryGoalSync(userId);

  try {
    const remoteGoal = await getLatestDailyStepsGoal(userId);
    const nextState: GoalState = {
      ...current,
      goal: remoteGoal ?? current.goal,
      ready: true,
      pendingSync: remoteGoal === null,
      error: null,
    };
    publishGoal(userId, nextState);
    await persistGoal(userId, nextState);
    return nextState.pendingSync ? retryGoalSync(userId) : nextState;
  } catch (error) {
    const failed = {
      ...current,
      error: error instanceof Error ? error.message : String(error),
    };
    publishGoal(userId, failed);
    return failed;
  }
}

export function useDailyStepsGoal(userId: string) {
  const [state, setState] = useState(() => goalStates.get(userId) ?? initialState());
  const mounted = useRef(false);

  useEffect(() => {
    let active = true;
    mounted.current = true;
    const listener: GoalListener = (nextState) => {
      if (active) setState(nextState);
    };
    const listeners = goalListeners.get(userId) ?? new Set<GoalListener>();
    listeners.add(listener);
    goalListeners.set(userId, listeners);
    setState(goalStates.get(userId) ?? initialState());
    void loadGoal(userId);

    return () => {
      active = false;
      mounted.current = false;
      listeners.delete(listener);
      if (listeners.size === 0) goalListeners.delete(userId);
    };
  }, [userId]);

  const setGoal = useCallback(async (nextGoal: number) => {
    if (!validGoal(nextGoal)) {
      throw new Error(`A meta deve estar entre ${MIN_DAILY_STEPS_GOAL} e ${MAX_DAILY_STEPS_GOAL} passos.`);
    }

    const previousState = goalStates.get(userId) ?? initialState();
    revisions.set(userId, (revisions.get(userId) ?? 0) + 1);
    const nextState: GoalState = {
      ...(goalStates.get(userId) ?? initialState()),
      goal: nextGoal,
      isLoading: false,
      error: null,
      ready: true,
      pendingSync: true,
    };
    publishGoal(userId, nextState);

    try {
      await persistGoal(userId, nextState);
    } catch (error) {
      const failed = {
        ...previousState,
        isLoading: false,
        error: error instanceof Error ? error.message : String(error),
      };
      publishGoal(userId, failed);
      throw error;
    }

    if (mounted.current) await retryGoalSync(userId);
  }, [userId]);

  const reloadGoal = useCallback(() => refreshGoal(userId), [userId]);

  return {
    goal: state.goal,
    setGoal,
    isGoalLoading: state.isLoading,
    goalError: state.error,
    goalReady: state.ready,
    reloadGoal,
  };
}
