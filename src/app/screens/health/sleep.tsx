import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { Chip, DetailPage, Field, LoadState, PrimaryButton } from '@/components/HealthDetail';
import { styles as ui } from '@/components/HealthDetail/style';
import { useSleepRecords } from '@/hooks/useSleepRecords';
import { HISTORY_DAYS } from '@/services/sleepService';
import type { SleepInput, SleepRecord } from '@/services/sleepService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';
import {
  formatLocalDateLabel,
  localDateKey,
  localDateKeyDaysAgo,
  shiftLocalDateKey,
} from '@/utils/localDate';
import {
  buildSleepInterval,
  capitalize,
  formatClock,
  formatDuration,
  maskTime,
  SLEEP_QUALITIES,
} from '@/utils/sleep';
import type { SleepQuality } from '@/utils/sleep';

type FormProps = {
  record?: SleepRecord; // presente = edição
  onSubmit: (input: SleepInput, id?: string) => Promise<void>;
  onCancel?: () => void;
};

// Estado próprio: digitar não re-renderiza o histórico.
const SleepForm = memo(function SleepForm({ record, onSubmit, onCancel }: FormProps) {
  const [wakeDate, setWakeDate] = useState(record?.sleepDate ?? localDateKey(new Date()));
  const [bedtime, setBedtime] = useState(record ? formatClock(record.sleepStart) : '');
  const [wakeTime, setWakeTime] = useState(record ? formatClock(record.sleepEnd) : '');
  const [quality, setQuality] = useState<SleepQuality | null>(record?.quality ?? null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const newest = localDateKey(new Date());
  const oldest = localDateKeyDaysAgo(HISTORY_DAYS - 1);

  const preview = useMemo(() => {
    const result = buildSleepInterval(wakeDate, bedtime, wakeTime);
    return 'durationMinutes' in result ? result.durationMinutes : null;
  }, [wakeDate, bedtime, wakeTime]);

  const submit = async () => {
    const result = buildSleepInterval(wakeDate, bedtime, wakeTime);
    if ('error' in result) return setError(result.error);

    setSaving(true);
    setError('');
    try {
      await onSubmit(
        { sleepDate: wakeDate, start: result.start, end: result.end, durationMinutes: result.durationMinutes, quality },
        record?.id,
      );
      Keyboard.dismiss();
      if (record) onCancel?.();
      else {
        setBedtime('');
        setWakeTime('');
        setQuality(null);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const dateButton = (icon: 'chevron-left' | 'chevron-right', next: string, disabled: boolean) => (
    <Pressable
      onPress={() => setWakeDate(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={icon === 'chevron-left' ? 'Dia anterior' : 'Próximo dia'}
      style={({ pressed }) => [ui.round, (pressed || disabled) && ui.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={colors.white} />
    </Pressable>
  );

  return (
    <View style={local.form}>
      <Text style={local.caption}>Data em que você acordou</Text>
      <View style={ui.stepper}>
        {dateButton('chevron-left', shiftLocalDateKey(wakeDate, -1), wakeDate <= oldest)}
        <Text style={local.date}>{formatLocalDateLabel(wakeDate)}</Text>
        {dateButton('chevron-right', shiftLocalDateKey(wakeDate, 1), wakeDate >= newest)}
      </View>

      <View style={ui.row}>
        <Field label="Dormiu às" value={bedtime} onChangeText={(t) => { setBedtime(maskTime(t)); setError(''); }} placeholder="23:00" keyboardType="number-pad" maxLength={5} />
        <Field label="Acordou às" value={wakeTime} onChangeText={(t) => { setWakeTime(maskTime(t)); setError(''); }} placeholder="07:00" keyboardType="number-pad" maxLength={5} />
      </View>
      {preview !== null && <Text style={local.caption}>Duração: {formatDuration(preview)}</Text>}

      <Text style={local.caption}>Qualidade do sono (opcional)</Text>
      <View style={ui.row}>
        {SLEEP_QUALITIES.map((item) => (
          <Chip
            key={item}
            label={capitalize(item)}
            selected={quality === item}
            onPress={() => setQuality((current) => (current === item ? null : item))}
          />
        ))}
      </View>

      {!!error && <Text style={ui.error} accessibilityLiveRegion="polite">{error}</Text>}
      <PrimaryButton label={record ? 'Salvar alterações' : 'Registrar noite'} onPress={submit} loading={saving} />
      {record && (
        <Pressable onPress={onCancel} accessibilityRole="button" style={ui.link}>
          <Text style={local.cancel}>Cancelar edição</Text>
        </Pressable>
      )}
    </View>
  );
});

type RowProps = {
  record: SleepRecord;
  onEdit: (id: string) => void;
  onDelete: (record: SleepRecord) => void;
};

const SleepRow = memo(function SleepRow({ record, onEdit, onDelete }: RowProps) {
  return (
    <Pressable
      onPress={() => onEdit(record.id)}
      accessibilityRole="button"
      accessibilityLabel={`Editar registro de ${formatLocalDateLabel(record.sleepDate)}`}
      style={({ pressed }) => [local.row, pressed && ui.pressed]}
    >
      <View style={local.rowInfo}>
        <Text style={local.rowTitle}>{formatLocalDateLabel(record.sleepDate)}</Text>
        <Text style={local.rowCaption}>
          {formatClock(record.sleepStart)} → {formatClock(record.sleepEnd)}
          {record.quality ? ` · ${capitalize(record.quality)}` : ''}
        </Text>
      </View>
      <Text style={local.rowValue}>{formatDuration(record.durationMinutes)}</Text>
      <Pressable
        onPress={() => onDelete(record)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Excluir registro"
        style={({ pressed }) => pressed && ui.pressed}
      >
        <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.red[300]} />
      </Pressable>
    </Pressable>
  );
});

export default function SleepScreen() {
  const { records, loaded, loading, error, reload, save, remove } = useSleepRecords();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [editingId, setEditingId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const cutoff = localDateKeyDaysAgo(period === 'week' ? 6 : HISTORY_DAYS - 1);
    return records.filter((record) => record.sleepDate >= cutoff);
  }, [records, period]);

  // Média sobre as noites que têm registro no período.
  const stats = useMemo(() => {
    if (visible.length === 0) return null;
    const total = visible.reduce((sum, record) => sum + record.durationMinutes, 0);
    return { average: Math.round(total / visible.length), nights: visible.length };
  }, [visible]);

  const last = records[0];

  const stopEditing = useCallback(() => setEditingId(null), []);

  const confirmDelete = useCallback((record: SleepRecord) => {
    Alert.alert('Excluir registro?', `Noite de ${formatLocalDateLabel(record.sleepDate)} (${formatDuration(record.durationMinutes)}).`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          remove(record.id)
            .then(() => setEditingId((current) => (current === record.id ? null : current)))
            .catch((e: unknown) => Alert.alert('Não foi possível excluir', errorMessage(e)));
        },
      },
    ]);
  }, [remove]);

  return (
    <DetailPage>
      <View style={[ui.card, local.card]}>
        <Text style={ui.sectionTitle}>Última noite</Text>
        <View>
          <Text style={local.value}>{last ? formatDuration(last.durationMinutes) : '—'}</Text>
          <Text style={local.cardCaption}>
            {last
              ? `${formatClock(last.sleepStart)} → ${formatClock(last.sleepEnd)}${last.quality ? ` · ${capitalize(last.quality)}` : ''}`
              : loaded ? 'Nenhum registro ainda' : 'Carregando…'}
          </Text>
        </View>
      </View>

      {!loaded ? (
        <LoadState loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Registrar noite</Text>
            <SleepForm onSubmit={save} />
          </View>

          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Histórico</Text>
            <View style={ui.row}>
              <Chip label="Semana" selected={period === 'week'} onPress={() => setPeriod('week')} />
              <Chip label="Mês" selected={period === 'month'} onPress={() => setPeriod('month')} />
            </View>
            <Text style={local.caption}>
              {stats
                ? `Média de ${formatDuration(stats.average)} · ${stats.nights} ${stats.nights === 1 ? 'noite registrada' : 'noites registradas'}`
                : `Sem registros ${period === 'week' ? 'nos últimos 7 dias' : 'nos últimos 30 dias'}`}
            </Text>
            {!!error && <Text style={ui.error}>{error}</Text>}
            {visible.map((record) =>
              record.id === editingId ? (
                <View key={record.id} style={local.row}>
                  <SleepForm record={record} onSubmit={save} onCancel={stopEditing} />
                </View>
              ) : (
                <SleepRow key={record.id} record={record} onEdit={setEditingId} onDelete={confirmDelete} />
              ),
            )}
          </View>
        </>
      )}
    </DetailPage>
  );
}

const local = StyleSheet.create({
  card: { height: 200, justifyContent: 'space-between' },
  value: { color: colors.white, fontFamily: fonts.black, fontSize: 44 },
  cardCaption: { color: colors.gray[200], fontFamily: fonts.regular, fontSize: 15 },
  form: { gap: 12, flex: 1 },
  caption: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  date: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  cancel: { color: colors.gray[300], fontFamily: fonts.medium },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18,
    backgroundColor: colors.onyx, borderWidth: 1, borderColor: colors.gray[800],
  },
  rowInfo: { flex: 1, gap: 2 },
  rowCaption: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13 },
  rowTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  rowValue: { color: colors.health.light, fontFamily: fonts.black, fontSize: 18 },
});
