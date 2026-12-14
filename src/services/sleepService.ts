import { supabase } from '@/services/supabaseClient';
import { localDateKeyDaysAgo } from '@/utils/localDate';
import type { SleepQuality } from '@/utils/sleep';

export const HISTORY_DAYS = 30;

export type SleepRecord = {
  id: string;
  sleepDate: string; // data local em que a pessoa acordou (YYYY-MM-DD)
  sleepStart: string; // ISO (UTC)
  sleepEnd: string; // ISO (UTC)
  durationMinutes: number;
  quality: SleepQuality | null;
};

export type SleepInput = {
  sleepDate: string;
  start: Date;
  end: Date;
  durationMinutes: number;
  quality: SleepQuality | null;
};

type SleepRow = {
  id: string;
  sleep_date: string;
  sleep_start: string;
  sleep_end: string;
  duration_minutes: number;
  quality: SleepQuality | null;
};

const COLUMNS = 'id,sleep_date,sleep_start,sleep_end,duration_minutes,quality';

const fromRow = (row: SleepRow): SleepRecord => ({
  id: row.id,
  sleepDate: row.sleep_date,
  sleepStart: row.sleep_start,
  sleepEnd: row.sleep_end,
  durationMinutes: row.duration_minutes,
  quality: row.quality,
});

const toPayload = (input: SleepInput) => ({
  sleep_date: input.sleepDate,
  sleep_start: input.start.toISOString(),
  sleep_end: input.end.toISOString(),
  duration_minutes: input.durationMinutes,
  quality: input.quality,
});

type DbError = { message: string; code?: string };

function ensureSuccessful(error: DbError | null, action: string) {
  if (!error) return;
  if (error.code === '23505') {
    throw new Error('Já existe um registro de sono para essa data. Edite o registro existente.');
  }
  throw new Error(`Falha ao ${action}: ${error.message}`);
}

// Últimos 30 dias (cobre semana e mês, e o cartão do dashboard), mais recente primeiro.
export async function fetchRecentSleep(userId: string): Promise<SleepRecord[]> {
  const { data, error } = await supabase
    .from('sleep_records')
    .select(COLUMNS)
    .eq('user_id', userId)
    .gte('sleep_date', localDateKeyDaysAgo(HISTORY_DAYS - 1))
    .order('sleep_date', { ascending: false });
  ensureSuccessful(error, 'carregar os registros de sono');
  return ((data ?? []) as SleepRow[]).map(fromRow);
}

export async function createSleep(userId: string, input: SleepInput): Promise<SleepRecord> {
  const { data, error } = await supabase
    .from('sleep_records')
    .insert({ user_id: userId, ...toPayload(input) })
    .select(COLUMNS)
    .single();
  ensureSuccessful(error, 'salvar o registro de sono');
  return fromRow(data as SleepRow);
}

export async function updateSleep(userId: string, id: string, input: SleepInput): Promise<SleepRecord> {
  const { data, error } = await supabase
    .from('sleep_records')
    .update(toPayload(input))
    .eq('id', id)
    .eq('user_id', userId)
    .select(COLUMNS)
    .maybeSingle();
  ensureSuccessful(error, 'atualizar o registro de sono');
  if (!data) throw new Error('Registro não encontrado. Atualize a tela e tente novamente.');
  return fromRow(data as SleepRow);
}

export async function deleteSleep(userId: string, id: string) {
  const { data, error } = await supabase
    .from('sleep_records')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id');
  ensureSuccessful(error, 'excluir o registro de sono');
  if (!data || data.length === 0) throw new Error('Registro não encontrado. Atualize a tela e tente novamente.');
}
