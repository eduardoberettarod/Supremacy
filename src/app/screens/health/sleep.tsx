import React, { memo, useCallback, useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { askUnsaved, useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { dialog } from '@/components/Dialog';
import { Chip, DetailPage, Field, LoadState, PrimaryButton } from '@/components/HealthDetail';
import { styles as ui } from '@/components/HealthDetail/style';
import Bars from '@/components/HealthDetail/Bars';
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

const weekday = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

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

  const snapshot = JSON.stringify([wakeDate, bedtime, wakeTime, quality]);
  const [savedSnapshot] = useState(snapshot);
  const dirty = record ? snapshot !== savedSnapshot : !!(bedtime || wakeTime || quality);
  useUnsavedGuard(dirty, () => submit(), { leaveAfterSave: true });
  const cancel = () => (dirty ? askUnsaved(() => submit(), () => onCancel?.()) : onCancel?.());

  const submit = async (): Promise<boolean> => {
    const result = buildSleepInterval(wakeDate, bedtime, wakeTime);
    if ('error' in result) {
      setError(result.error);
      return false;
    }

    setSaving(true);
    setError('');
    try {
      await onSubmit(
        { sleepDate: wakeDate, start: result.start, end: result.end, durationMinutes: result.durationMinutes, quality },
        record?.id,
      );
      dialog.toast(record ? 'Registro atualizado' : 'Noite registrada');
      Keyboard.dismiss();
      if (record) onCancel?.();
      else {
        setBedtime('');
        setWakeTime('');
        setQuality(null);
      }
      return true;
    } catch (e) {
      dialog.toast('Não foi possível salvar', 'error', errorMessage(e));
      setError(errorMessage(e));
      return false;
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
      <PrimaryButton label={record ? 'Salvar alterações' : 'Registrar noite'} onPress={() => void submit()} loading={saving} />
      {record && (
        <Pressable onPress={cancel} accessibilityRole="button" style={ui.link}>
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
        <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.red[300]} />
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
  const [adding, setAdding] = useState(false);
  const saveNew = useCallback(async (input: SleepInput) => { await save(input); setAdding(false); }, [save]);
  const bars = Array.from({ length: period === 'week' ? 7 : HISTORY_DAYS }, (_, i, ) => {
    const key = localDateKeyDaysAgo((period === 'week' ? 6 : HISTORY_DAYS - 1) - i);
    const value = visible.filter((r) => r.sleepDate === key).reduce((sum, r) => sum + r.durationMinutes, 0);
    return { key, label: weekday(key), value, text: value ? formatDuration(value) : '–' };
  });
  const best = Math.max(0, ...visible.map((r) => r.durationMinutes));

  const stopEditing = useCallback(() => setEditingId(null), []);

  const confirmDelete = useCallback((record: SleepRecord) => {
    dialog.alert('Excluir registro?', `Noite de ${formatLocalDateLabel(record.sleepDate)} (${formatDuration(record.durationMinutes)}).`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          remove(record.id)
            .then(() => {
              setEditingId((current) => (current === record.id ? null : current));
              dialog.toast('Registro excluído', 'delete');
            })
            .catch((e: unknown) => dialog.toast('Não foi possível excluir', 'error', errorMessage(e)));
        },
      },
    ]);
  }, [remove]);

  return (
    <DetailPage title="Sono">
      <View style={ui.card}>
        <Text style={ui.muted}>{last ? `Último registro, ${formatLocalDateLabel(last.sleepDate)}` : loaded ? 'Nenhum registro ainda' : 'Carregando…'}</Text>
        <View style={ui.inline}>
          <Text style={ui.value}>{last ? formatDuration(last.durationMinutes) : '—'}</Text>
          {!!last?.quality && <Text style={ui.badge}>{capitalize(last.quality)}</Text>}
        </View>
        {last && (
          <View style={local.times}>
            {([['Dormiu', last.sleepStart], ['Acordou', last.sleepEnd]] as const).map(([label, time]) => (
              <View key={label} style={local.rowInfo}>
                <Text style={ui.muted}>{label}</Text>
                <Text style={local.time}>{formatClock(time)}</Text>
              </View>
            ))}
          </View>
        )}
        {loaded && <Chip label={adding ? 'Fechar' : 'Registrar noite'} onPress={() => setAdding((v) => !v)} />}
        {adding && <View style={ui.inline}><SleepForm onSubmit={saveNew} /></View>}
      </View>

      {!loaded ? (
        <LoadState loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={ui.section}>
            <Text style={ui.sectionTitle}>Histórico de duração</Text>
            <View style={ui.row}>
              <Chip label="Semana" selected={period === 'week'} onPress={() => setPeriod('week')} />
              <Chip label="Mês" selected={period === 'month'} onPress={() => setPeriod('month')} />
            </View>
            <View style={ui.row}>
              {[
                ['Média', stats ? formatDuration(stats.average) : '—'],
                ['Melhor noite', best ? formatDuration(best) : '—'],
                ['Noites', String(stats?.nights ?? 0)],
              ].map(([label, value]) => (
                <View key={label} style={local.stat}>
                  <Text style={ui.muted}>{label}</Text>
                  <Text style={local.time}>{value}</Text>
                </View>
              ))}
            </View>
            <Bars items={bars} compact={period === 'month'} />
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
  times: { flexDirection: 'row', paddingTop: 12, borderTopWidth: 1, borderColor: colors.surface.border },
  time: { color: colors.white, fontFamily: fonts.semibold, fontSize: 17 },
  stat: { flex: 1, gap: 4, padding: 12, borderRadius: 16, backgroundColor: colors.surface.raised },
  form: { gap: 12, flex: 1 },
  caption: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  date: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  cancel: { color: colors.gray[300], fontFamily: fonts.medium },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 20,
    backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border,
  },
  rowInfo: { flex: 1, gap: 2 },
  rowCaption: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13 },
  rowTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  rowValue: { color: colors.white, fontFamily: fonts.semibold, fontSize: 17 },
});
