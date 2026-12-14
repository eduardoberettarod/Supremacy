import { supabase } from '@/services/supabaseClient';

export type BodyMetrics = {
  weightKg: number | null;
  heightCm: number | null;
  chestCm: number | null;
  waistCm: number | null;
  abdomenCm: number | null;
  hipCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  calfCm: number | null;
};

type BodyRow = {
  weight_kg: number | string | null;
  height_cm: number | string | null;
  chest_cm: number | string | null;
  waist_cm: number | string | null;
  abdomen_cm: number | string | null;
  hip_cm: number | string | null;
  arm_cm: number | string | null;
  thigh_cm: number | string | null;
  calf_cm: number | string | null;
};

const COLUMNS = 'weight_kg,height_cm,chest_cm,waist_cm,abdomen_cm,hip_cm,arm_cm,thigh_cm,calf_cm';

const num = (value: number | string | null) => (value === null ? null : Number(value));

const fromRow = (row: BodyRow): BodyMetrics => ({
  weightKg: num(row.weight_kg),
  heightCm: num(row.height_cm),
  chestCm: num(row.chest_cm),
  waistCm: num(row.waist_cm),
  abdomenCm: num(row.abdomen_cm),
  hipCm: num(row.hip_cm),
  armCm: num(row.arm_cm),
  thighCm: num(row.thigh_cm),
  calfCm: num(row.calf_cm),
});

function ensureSuccessful(error: { message: string } | null, action: string) {
  if (error) throw new Error(`Falha ao ${action}: ${error.message}`);
}

// metrics === null: o usuário ainda não cadastrou nada.
export type BodyState = { metrics: BodyMetrics | null };

export async function fetchBodyMetrics(userId: string): Promise<BodyState> {
  const { data, error } = await supabase
    .from('body_metrics')
    .select(COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  ensureSuccessful(error, 'carregar os dados corporais');
  return { metrics: data ? fromRow(data as BodyRow) : null };
}

// Um registro atual por usuário (user_id é UNIQUE): UPSERT, sem histórico.
export async function saveBodyMetrics(userId: string, metrics: BodyMetrics): Promise<BodyMetrics> {
  const { data, error } = await supabase
    .from('body_metrics')
    .upsert(
      {
        user_id: userId,
        weight_kg: metrics.weightKg,
        height_cm: metrics.heightCm,
        chest_cm: metrics.chestCm,
        waist_cm: metrics.waistCm,
        abdomen_cm: metrics.abdomenCm,
        hip_cm: metrics.hipCm,
        arm_cm: metrics.armCm,
        thigh_cm: metrics.thighCm,
        calf_cm: metrics.calfCm,
      },
      { onConflict: 'user_id' },
    )
    .select(COLUMNS)
    .single();
  ensureSuccessful(error, 'salvar os dados corporais');
  return fromRow(data as BodyRow);
}
