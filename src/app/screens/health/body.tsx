import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';

import { dialog } from '@/components/Dialog';
import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { DetailPage, Field, LoadState, PrimaryButton } from '@/components/HealthDetail';
import { styles as ui } from '@/components/HealthDetail/style';
import { useBodyMetrics } from '@/hooks/useBodyMetrics';
import type { BodyMetrics } from '@/services/bodyMetricsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { bmiCategory, calculateBmi, formatDecimal, parseMeasure } from '@/utils/body';
import { errorMessage } from '@/utils/errors';

type FieldKey = keyof BodyMetrics;
type Form = Record<FieldKey, string>;

const EMPTY_FORM: Form = {
  weightKg: '', heightCm: '', chestCm: '', waistCm: '', abdomenCm: '',
  hipCm: '', armCm: '', thighCm: '', calfCm: '',
};

const OPTIONAL_FIELDS: { key: FieldKey; label: string }[] = [
  { key: 'chestCm', label: 'Peito' },
  { key: 'waistCm', label: 'Cintura' },
  { key: 'abdomenCm', label: 'Abdômen' },
  { key: 'hipCm', label: 'Quadril' },
  { key: 'armCm', label: 'Braço' },
  { key: 'thighCm', label: 'Coxa' },
  { key: 'calfCm', label: 'Panturrilha' },
];

const toText = (value: number | null) => (value === null ? '' : String(value).replace('.', ','));

const toForm = (metrics: BodyMetrics | null): Form => {
  if (!metrics) return EMPTY_FORM;
  const form = { ...EMPTY_FORM };
  (Object.keys(form) as FieldKey[]).forEach((key) => { form[key] = toText(metrics[key]); });
  return form;
};

export default function BodyScreen() {
  const { metrics, loaded, loading, error, reload, save } = useBodyMetrics();
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const initialized = useRef(false);

  // Preenche o formulário uma única vez, quando os dados chegam.
  useEffect(() => {
    if (loaded && !initialized.current) {
      initialized.current = true;
      setForm(toForm(metrics));
    }
  }, [loaded, metrics]);

  const change = useCallback((key: FieldKey) => (text: string) => {
    setForm((previous) => ({ ...previous, [key]: text }));
    setSaved(false);
    setFormError('');
  }, []);

  // IMC ao vivo, a partir do que está digitado.
  const bmi = useMemo(() => {
    const weight = parseMeasure(form.weightKg);
    const height = parseMeasure(form.heightCm);
    return calculateBmi(weight ?? null, height ?? null);
  }, [form.weightKg, form.heightCm]);

  const [baseline, setBaseline] = useState<string | null>(null);
  const snapshot = JSON.stringify(form);
  // a primeira leitura carregada vira a referência; salvar atualiza a referência
  useEffect(() => {
    if (loaded && baseline === null) setBaseline(snapshot);
  }, [loaded, baseline, snapshot]);
  useUnsavedGuard(baseline !== null && snapshot !== baseline, () => submit(), { leaveAfterSave: true });

  const submit = async (): Promise<boolean> => {
    const invalid = (message: string) => {
      setFormError(message);
      return false;
    };
    const parsed = {} as BodyMetrics;
    for (const key of Object.keys(form) as FieldKey[]) {
      const value = parseMeasure(form[key]);
      if (value === undefined) return invalid('Use apenas números, com até 2 casas decimais (ex.: 72,5).');
      parsed[key] = value;
    }
    if (parsed.weightKg === null || parsed.weightKg < 20 || parsed.weightKg > 400) {
      return invalid('Informe um peso entre 20 e 400 kg.');
    }
    if (parsed.heightCm === null || parsed.heightCm < 80 || parsed.heightCm > 260) {
      return invalid('Informe uma altura entre 80 e 260 cm.');
    }
    for (const { key, label } of OPTIONAL_FIELDS) {
      const value = parsed[key];
      if (value !== null && (value < 5 || value > 300)) return invalid(`${label}: informe um valor entre 5 e 300 cm.`);
    }

    setSaving(true);
    setFormError('');
    try {
      await save(parsed);
      setSaved(true);
      setBaseline(snapshot);
      dialog.toast('Medidas salvas');
      Keyboard.dismiss();
      return true;
    } catch (e) {
      dialog.toast('Não foi possível salvar', 'error', errorMessage(e));
      setFormError(errorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <DetailPage title="Dados corporais">
      <View style={ui.card}>
        <Text style={ui.muted}>IMC calculado</Text>
        <View style={ui.inline}>
          <Text style={ui.value}>{bmi !== null ? formatDecimal(bmi, 1) : '—'}</Text>
          {bmi !== null && <Text style={ui.badge}>{bmiCategory(bmi)}</Text>}
        </View>
        <Text style={ui.muted}>{bmi !== null ? 'Calculado com o peso e a altura informados' : 'Informe peso e altura'}</Text>
      </View>

      {!loaded ? (
        <LoadState loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Peso e altura</Text>
            <View style={ui.row}>
              <Field label="Peso" suffix="kg" value={form.weightKg} onChangeText={change('weightKg')} placeholder="72,5" maxLength={6} />
              <Field label="Altura" suffix="cm" value={form.heightCm} onChangeText={change('heightCm')} placeholder="177" maxLength={6} />
            </View>
          </View>

          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Medidas corporais</Text>
            <View style={local.list}>
              {OPTIONAL_FIELDS.map(({ key, label }, index) => (
                <View
                  key={key}
                  style={[
                    local.line,
                    index > 0 && local.divider,
                    index === 0 && local.firstLine,
                    index === OPTIONAL_FIELDS.length - 1 && local.lastLine,
                  ]}
                >
                  <Text style={local.label}>{label}</Text>
                  <TextInput value={form[key]} onChangeText={change(key)} keyboardType="decimal-pad" maxLength={6}
                    placeholder="–" placeholderTextColor={colors.gray[500]} accessibilityLabel={`${label} em centímetros`} style={local.input} />
                  <Text style={ui.muted}>cm</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={ui.section}>
            {!!formError && <Text style={ui.error} accessibilityLiveRegion="polite">{formError}</Text>}
            {saved && !formError && <Text style={ui.caption} accessibilityLiveRegion="polite">Dados salvos.</Text>}
            <PrimaryButton label="Atualizar dados corporais" onPress={() => void submit()} loading={saving} />
          </View>
        </>
      )}
    </DetailPage>
  );
}

const local = StyleSheet.create({
  list: { borderRadius: 20, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border, paddingHorizontal: 16, paddingVertical: 12},
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  firstLine: { paddingTop: 0 },
  lastLine: { paddingBottom: 0 },
  divider: { borderTopWidth: 1, borderColor: colors.surface.border },
  label: { flex: 1, color: colors.white, fontFamily: fonts.regular, fontSize: 15 },
  input: { width: 80, height: 36, paddingVertical: 0, paddingHorizontal: 10, textAlign: 'right', borderRadius: 10, backgroundColor: colors.surface.raised, color: colors.white, fontFamily: fonts.medium },
});
