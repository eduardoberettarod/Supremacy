import { supabase } from '@/services/supabaseClient';
import { getLastSevenLocalDateKeys, localDateKey } from '@/utils/localDate';
import type { StepDay } from '@/services/stepsService';

const HISTORY_CACHE_MS = 15_000;
const GOAL_CACHE_MS = 30_000;
const MIN_DAILY_GOAL = 2000;
const MAX_DAILY_GOAL = 30000;

type StepsDailyRow = {
  recorded_date: string;
  steps_count: number;
  daily_goal: number;
};

type CachedHistory = {
  expiresAt: number;
  days: StepDay[];
};

const historyCache = new Map<string, CachedHistory>();
const historyRequests = new Map<string, Promise<StepDay[]>>();
const goalCache = new Map<string, { expiresAt: number; goal: number | null }>();
const goalRequests = new Map<string, Promise<number | null>>();
const goalWrites = new Map<string, Promise<void>>();

function historyKey(userId: string, date = localDateKey(new Date())) {
  return `${userId}:${date}`;
}

function validateGoal(goal: number) {
  if (!Number.isInteger(goal) || goal < MIN_DAILY_GOAL || goal > MAX_DAILY_GOAL) {
    throw new Error('A meta diária retornada pelo Supabase está fora do intervalo permitido.');
  }
}

function ensureSuccessful(error: { message: string } | null) {
  if (error) throw new Error(`Falha ao sincronizar passos: ${error.message}`);
}

export function getCachedStepsHistory(userId: string) {
  return historyCache.get(historyKey(userId))?.days;
}

export async function getLatestDailyStepsGoal(userId: string): Promise<number | null> {
  const cached = goalCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.goal;

  const inFlight = goalRequests.get(userId);
  if (inFlight) return inFlight;

  const request = (async () => {
    try {
      const { data, error } = await supabase
        .from('steps_daily')
        .select('daily_goal')
        .eq('user_id', userId)
        .order('recorded_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      ensureSuccessful(error);
      const goal = data?.daily_goal ?? null;
      if (goal !== null) validateGoal(goal);
      goalCache.set(userId, { goal, expiresAt: Date.now() + GOAL_CACHE_MS });
      return goal;
    } finally {
      goalRequests.delete(userId);
    }
  })();

  goalRequests.set(userId, request);
  return request;
}

export async function saveDailyStepsGoal(userId: string, goal: number) {
  validateGoal(goal);
  const previousWrite = goalWrites.get(userId) ?? Promise.resolve();
  const write = previousWrite.catch(() => undefined).then(async () => {
    const today = localDateKey(new Date());
    const { data: existing, error: readError } = await supabase
      .from('steps_daily')
      .select('recorded_date')
      .eq('user_id', userId)
      .eq('recorded_date', today)
      .maybeSingle();
    ensureSuccessful(readError);

    if (existing) {
      const { data, error } = await supabase
        .from('steps_daily')
        .update({ daily_goal: goal, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('recorded_date', today)
        .select('recorded_date')
        .maybeSingle();
      ensureSuccessful(error);
      if (!data) throw new Error('O registro de hoje não foi atualizado. Verifique as políticas RLS.');
    } else {
      const { error } = await supabase
        .from('steps_daily')
        .upsert(
          {
            user_id: userId,
            recorded_date: today,
            steps_count: 0,
            daily_goal: goal,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,recorded_date' },
        );
      ensureSuccessful(error);
    }

    goalCache.set(userId, { goal, expiresAt: Date.now() + GOAL_CACHE_MS });
    historyCache.delete(historyKey(userId));
  });
  goalWrites.set(userId, write);

  try {
    await write;
  } finally {
    if (goalWrites.get(userId) === write) goalWrites.delete(userId);
  }
}

async function syncHistory(
  userId: string,
  healthDays: StepDay[],
  dailyGoal: number | null,
): Promise<StepDay[]> {
  const dates = getLastSevenLocalDateKeys();
  const { data, error } = await supabase
    .from('steps_daily')
    .select('recorded_date,steps_count,daily_goal')
    .eq('user_id', userId)
    .gte('recorded_date', dates[0])
    .lte('recorded_date', dates[dates.length - 1])
    .order('recorded_date', { ascending: true });
  ensureSuccessful(error);

  const rows = new Map<string, StepsDailyRow>((data ?? []).map((row) => [row.recorded_date, row]));
  const inserts: Array<{
    user_id: string;
    recorded_date: string;
    steps_count: number;
    daily_goal: number;
    updated_at: string;
  }> = [];
  const updates: PromiseLike<{
    data: { recorded_date: string } | null;
    error: { message: string } | null;
  }>[] = [];
  const today = dates[dates.length - 1];

  for (const day of healthDays) {
    if (!day.hasRecords || !dates.includes(day.date)) continue;
    const existing = rows.get(day.date);
    if (!existing) {
      if (dailyGoal === null) continue;
      inserts.push({
        user_id: userId,
        recorded_date: day.date,
        steps_count: day.steps,
        daily_goal: dailyGoal,
        updated_at: new Date().toISOString(),
      });
      rows.set(day.date, { recorded_date: day.date, steps_count: day.steps, daily_goal: dailyGoal });
      continue;
    }

    const changes: { steps_count?: number; daily_goal?: number; updated_at?: string } = {};
    if (existing.steps_count !== day.steps) changes.steps_count = day.steps;
    if (day.date === today && dailyGoal !== null && existing.daily_goal !== dailyGoal) {
      changes.daily_goal = dailyGoal;
    }
    if (Object.keys(changes).length > 0) {
      changes.updated_at = new Date().toISOString();
      updates.push(
        supabase
          .from('steps_daily')
          .update(changes)
          .eq('user_id', userId)
          .eq('recorded_date', day.date)
          .select('recorded_date')
          .maybeSingle(),
      );
      rows.set(day.date, { ...existing, ...changes });
    }
  }

  if (inserts.length > 0) {
    const { error: insertError } = await supabase
      .from('steps_daily')
      .upsert(inserts, { onConflict: 'user_id,recorded_date', ignoreDuplicates: true });
    ensureSuccessful(insertError);
  }
  const results = await Promise.all(updates);
  results.forEach(({ data: updated, error: updateError }) => {
    ensureSuccessful(updateError);
    if (!updated) throw new Error('Um registro de passos não foi atualizado. Verifique as políticas RLS.');
  });

  return dates.map((date) => {
    const row = rows.get(date);
    return {
      date,
      steps: row?.steps_count ?? 0,
      hasRecords: row !== undefined,
    };
  });
}

export async function syncAndGetStepsHistory(
  userId: string,
  healthDays: StepDay[],
  dailyGoal: number | null,
  forceRefresh = false,
): Promise<StepDay[]> {
  const key = historyKey(userId);
  const cached = historyCache.get(key);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.days;

  const inFlight = historyRequests.get(key);
  if (inFlight) return inFlight;

  const request = syncHistory(userId, healthDays, dailyGoal)
    .then((days) => {
      historyCache.set(key, { days, expiresAt: Date.now() + HISTORY_CACHE_MS });
      return days;
    })
    .finally(() => {
      historyRequests.delete(key);
    });
  historyRequests.set(key, request);
  return request;
}
