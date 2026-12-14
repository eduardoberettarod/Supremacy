import { supabase } from '@/services/supabaseClient';
import { localDateKey } from '@/utils/localDate';

export const DEFAULT_GOAL_ML = 2000;
export const MIN_GOAL_ML = 500;
export const MAX_GOAL_ML = 6000;
export const MAX_DAILY_ML = 20_000;

export type HydrationDay = {
  date: string; // YYYY-MM-DD (data local)
  consumedMl: number;
  goalMl: number;
};

type HydrationRow = { recorded_date: string; consumed_ml: number; daily_goal_ml: number };

function ensureSuccessful(error: { message: string } | null, action: string) {
  if (error) throw new Error(`Falha ao ${action}: ${error.message}`);
}

const toDay = (row: HydrationRow): HydrationDay => ({
  date: row.recorded_date,
  consumedMl: row.consumed_ml,
  goalMl: row.daily_goal_ml,
});

/*
 * Carrega o registro de hoje. Se ainda não existe (novo dia), cria um zerado
 * herdando a última meta usada. Os dias anteriores nunca são alterados.
 */
export async function fetchHydrationToday(userId: string): Promise<HydrationDay> {
  const today = localDateKey(new Date());

  const { data, error } = await supabase
    .from('hydration_daily')
    .select('recorded_date,consumed_ml,daily_goal_ml')
    .eq('user_id', userId)
    .eq('recorded_date', today)
    .maybeSingle();
  ensureSuccessful(error, 'carregar a hidratação');
  if (data) return toDay(data as HydrationRow);

  const { data: latest, error: latestError } = await supabase
    .from('hydration_daily')
    .select('daily_goal_ml')
    .eq('user_id', userId)
    .order('recorded_date', { ascending: false })
    .limit(1)
    .maybeSingle();
  ensureSuccessful(latestError, 'carregar a meta de hidratação');

  const goalMl = (latest as { daily_goal_ml: number } | null)?.daily_goal_ml ?? DEFAULT_GOAL_ML;
  const { error: insertError } = await supabase
    .from('hydration_daily')
    .upsert(
      { user_id: userId, recorded_date: today, consumed_ml: 0, daily_goal_ml: goalMl },
      { onConflict: 'user_id,recorded_date', ignoreDuplicates: true },
    );
  ensureSuccessful(insertError, 'criar o registro de hoje');

  return { date: today, consumedMl: 0, goalMl };
}

// UPSERT do valor absoluto do dia: (user_id, recorded_date) é único.
export async function saveHydration(userId: string, day: HydrationDay) {
  const { error } = await supabase
    .from('hydration_daily')
    .upsert(
      {
        user_id: userId,
        recorded_date: day.date,
        consumed_ml: day.consumedMl,
        daily_goal_ml: day.goalMl,
      },
      { onConflict: 'user_id,recorded_date' },
    );
  ensureSuccessful(error, 'salvar a hidratação');
}
