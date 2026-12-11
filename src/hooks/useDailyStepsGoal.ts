import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_DAILY_STEPS_GOAL = 8000;
const MIN_DAILY_STEPS_GOAL = 2000;
const MAX_DAILY_STEPS_GOAL = 30000;
const STORAGE_KEY = 'health.dailyStepsGoal';

type GoalListener = (goal: number) => void;

let currentGoal = DEFAULT_DAILY_STEPS_GOAL;
let loadPromise: Promise<number> | undefined;
let revision = 0;
let writeQueue: Promise<void> = Promise.resolve();
const listeners = new Set<GoalListener>();

function publishGoal(goal: number) {
  currentGoal = goal;
  listeners.forEach((listener) => listener(goal));
}

function loadGoal() {
  if (!loadPromise) {
    const loadRevision = revision;
    loadPromise = AsyncStorage.getItem(STORAGE_KEY)
      .then((storedGoal) => {
        const parsedGoal = storedGoal === null ? DEFAULT_DAILY_STEPS_GOAL : Number(storedGoal);
        const validGoal = Number.isInteger(parsedGoal)
          && parsedGoal >= MIN_DAILY_STEPS_GOAL
          && parsedGoal <= MAX_DAILY_STEPS_GOAL;

        if (revision === loadRevision) {
          publishGoal(validGoal ? parsedGoal : DEFAULT_DAILY_STEPS_GOAL);
        }

        return currentGoal;
      })
      .catch((error: unknown) => {
        loadPromise = undefined;
        throw error;
      });
  }

  return loadPromise;
}

export function useDailyStepsGoal() {
  const [goal, setGoalState] = useState(currentGoal);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    let active = true;
    mounted.current = true;
    const updateGoal: GoalListener = (nextGoal) => {
      if (active) setGoalState(nextGoal);
    };

    listeners.add(updateGoal);
    loadGoal()
      .then((loadedGoal) => {
        if (active) {
          setGoalState(loadedGoal);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      mounted.current = false;
      listeners.delete(updateGoal);
    };
  }, []);

  const setGoal = useCallback(async (nextGoal: number) => {
    if (!Number.isInteger(nextGoal) || nextGoal < MIN_DAILY_STEPS_GOAL || nextGoal > MAX_DAILY_STEPS_GOAL) {
      throw new Error(`A meta deve estar entre ${MIN_DAILY_STEPS_GOAL} e ${MAX_DAILY_STEPS_GOAL} passos.`);
    }

    const previousGoal = currentGoal;
    const saveRevision = ++revision;
    publishGoal(nextGoal);

    const write = writeQueue.then(() => AsyncStorage.setItem(STORAGE_KEY, String(nextGoal)));
    writeQueue = write.catch(() => undefined);

    try {
      await write;
      if (mounted.current) setError(null);
    } catch (saveError) {
      if (revision === saveRevision) publishGoal(previousGoal);
      if (mounted.current) {
        setError(saveError instanceof Error ? saveError.message : String(saveError));
      }
      throw saveError;
    }
  }, []);

  return { goal, setGoal, isGoalLoading: isLoading, goalError: error };
}
