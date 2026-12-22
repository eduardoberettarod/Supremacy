import React, { memo, useCallback, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { dialog } from '@/components/Dialog';
import { Chip, DetailPage, GoalStepper, LoadState } from '@/components/HealthDetail';
import { styles as ui } from '@/components/HealthDetail/style';
import { useHydration } from '@/hooks/useHydration';
import { MAX_GOAL_ML, MIN_GOAL_ML } from '@/services/hydrationService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatNumber } from '@/utils/formatNumber';

const QUICK_AMOUNTS = [150, 250, 350, 500];
const MAX_ENTRY = 5000;

// Estado próprio: digitar não re-renderiza o restante da página.
const CustomAmount = memo(function CustomAmount({ onAdd }: { onAdd: (ml: number) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const raw = text.trim();
    const ml = Number(raw);
    if (!raw) return setError('Digite uma quantidade.');
    if (!/^\d+$/.test(raw) || ml <= 0) return setError('Use um número inteiro maior que zero.');
    if (ml > MAX_ENTRY) return setError(`O máximo por registro é ${formatNumber(MAX_ENTRY)} ml.`);
    onAdd(ml);
    setText('');
    setError('');
    Keyboard.dismiss();
  };

  return (
    <View style={local.custom}>
      <View style={ui.row}>
        <TextInput
          value={text}
          onChangeText={(t) => { setText(t); setError(''); }}
          onSubmitEditing={submit}
          keyboardType="number-pad"
          returnKeyType="done"
          placeholder="Outra quantidade (ml)"
          placeholderTextColor={colors.gray[500]}
          style={local.input}
        />
        <Pressable onPress={submit} accessibilityRole="button" style={({ pressed }) => [local.add, pressed && ui.pressed]}>
          <Text style={local.addText}>Adicionar</Text>
        </Pressable>
      </View>
      {!!error && <Text style={local.error} accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
});

export default function HydrationScreen() {
  const { day, loading, error, add: addWater, setGoal, reset, reload } = useHydration();
  const add = useCallback((ml: number) => { void addWater(ml); }, [addWater]);
  const changeGoal = useCallback((ml: number) => { void setGoal(ml).then((ok) => { if (ok) dialog.toast('Meta atualizada'); }); }, [setGoal]);

  if (!day) {
    return (
      <DetailPage title="Hidratação">
        <LoadState loading={loading} error={error} onRetry={reload} />
      </DetailPage>
    );
  }

  const consumed = day.consumedMl;
  const goal = day.goalMl;
  const percent = Math.round((consumed / goal) * 100);
  const remaining = goal - consumed;

  const confirmReset = () =>
    dialog.alert('Zerar o dia?', 'O consumo de hoje voltará a 0 ml. A meta não muda.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Zerar', style: 'destructive', onPress: () => { void reset().then((ok) => { if (ok) dialog.toast('Consumo zerado', 'delete'); }); } },
    ]);

  return (
    <DetailPage title="Hidratação">
      <View style={ui.card}>
        <Text style={ui.muted}>Consumido hoje</Text>
        <Text style={ui.value}>{formatNumber(consumed)} ml</Text>
        <View style={local.track}>
          <View style={[local.fill, { width: `${Math.min(100, percent)}%` }]} />
        </View>
        <Text style={ui.muted}>
          {percent}% de {formatNumber(goal)} ml. {remaining > 0 ? `Faltam ${formatNumber(remaining)} ml` : 'Meta alcançada'}
        </Text>
      </View>

      <View style={ui.section}>
        <Text style={ui.sectionTitle}>Adicionar água</Text>
        <View style={ui.row}>
          {QUICK_AMOUNTS.map((ml) => (
            <Chip key={ml} label={`+${ml}`} onPress={() => add(ml)} />
          ))}
        </View>
        <CustomAmount onAdd={add} />
      </View>

      <View style={ui.section}>
        <Text style={ui.sectionTitle}>Meta diária</Text>
        <View style={ui.card}>
        <GoalStepper value={goal} unit="ml" step={250} min={MIN_GOAL_ML} max={MAX_GOAL_ML} onChange={changeGoal} />
        </View>
      </View>

      {!!error && <Text style={ui.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Pressable onPress={confirmReset} disabled={consumed === 0} style={[ui.link, consumed === 0 && ui.pressed]} accessibilityRole="button">
        <Text style={local.reset}>Zerar o dia</Text>
      </Pressable>
    </DetailPage>
  );
}

const local = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface.raised, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.health.medium },
  custom: { gap: 6 },
  input: {
    flex: 1, color: colors.white, fontFamily: fonts.regular, paddingHorizontal: 16, borderRadius: 18,
    backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.borderStrong,
  },
  add: { justifyContent: 'center', paddingHorizontal: 18, height: 48, borderRadius: 24, backgroundColor: colors.health.light },
  addText: { color: colors.black, fontFamily: fonts.semibold },
  error: { color: colors.red[300], fontSize: 13 },
  reset: { color: colors.red[300], fontFamily: fonts.medium },
});
