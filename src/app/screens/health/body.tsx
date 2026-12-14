import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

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

// Pares de campos por linha.
const OPTIONAL_ROWS = OPTIONAL_FIELDS.reduce<(typeof OPTIONAL_FIELDS)[number][][]>((rows, item, index) => {
  if (index % 2 === 0) rows.push([item]);
  else rows[rows.length - 1].push(item);
  return rows;
}, []);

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

  const submit = async () => {
    const parsed = {} as BodyMetrics;
    for (const key of Object.keys(form) as FieldKey[]) {
      const value = parseMeasure(form[key]);
      if (value === undefined) return setFormError('Use apenas números, com até 2 casas decimais (ex.: 72,5).');
      parsed[key] = value;
    }
    if (parsed.weightKg === null || parsed.weightKg < 20 || parsed.weightKg > 400) {
      return setFormError('Informe um peso entre 20 e 400 kg.');
    }
    if (parsed.heightCm === null || parsed.heightCm < 80 || parsed.heightCm > 260) {
      return setFormError('Informe uma altura entre 80 e 260 cm.');
    }
    for (const { key, label } of OPTIONAL_FIELDS) {
      const value = parsed[key];
      if (value !== null && (value < 5 || value > 300)) return setFormError(`${label}: informe um valor entre 5 e 300 cm.`);
    }

    setSaving(true);
    setFormError('');
    try {
      await save(parsed);
      setSaved(true);
      Keyboard.dismiss();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DetailPage>
      <View style={[ui.card, local.card]}>
        <Text style={ui.sectionTitle}>IMC</Text>
        <View>
          <Text style={local.value}>{bmi !== null ? formatDecimal(bmi, 1) : '—'}</Text>
          <Text style={local.caption}>{bmi !== null ? bmiCategory(bmi) : 'Informe peso e altura'}</Text>
        </View>
      </View>

      {!loaded ? (
        <LoadState loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Medidas principais</Text>
            <View style={ui.row}>
              <Field label="Peso" suffix="kg" value={form.weightKg} onChangeText={change('weightKg')} placeholder="72,5" maxLength={6} />
              <Field label="Altura" suffix="cm" value={form.heightCm} onChangeText={change('heightCm')} placeholder="177" maxLength={6} />
            </View>
          </View>

          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Medidas corporais (opcional)</Text>
            {OPTIONAL_ROWS.map((row) => (
              <View key={row[0].key} style={ui.row}>
                {row.map(({ key, label }) => (
                  <Field key={key} label={label} suffix="cm" value={form[key]} onChangeText={change(key)} maxLength={6} />
                ))}
                {row.length === 1 && <View style={{ flex: 1 }} />}
              </View>
            ))}
          </View>

          <View style={ui.section}>
            {!!formError && <Text style={ui.error} accessibilityLiveRegion="polite">{formError}</Text>}
            {saved && !formError && <Text style={ui.caption} accessibilityLiveRegion="polite">Dados salvos.</Text>}
            <PrimaryButton label="Salvar" onPress={submit} loading={saving} />
          </View>
        </>
      )}
    </DetailPage>
  );
}

const local = StyleSheet.create({
  card: { height: 200, justifyContent: 'space-between' },
  value: { color: colors.white, fontFamily: fonts.black, fontSize: 44 },
  caption: { color: colors.gray[200], fontFamily: fonts.regular, fontSize: 15 },
});
