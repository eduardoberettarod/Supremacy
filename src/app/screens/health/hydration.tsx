import React, { memo, useCallback, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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
  const changeGoal = useCallback((ml: number) => { void setGoal(ml); }, [setGoal]);

  if (!day) {
    return (
      <DetailPage>
        <LoadState loading={loading} error={error} onRetry={reload} />
      </DetailPage>
    );
  }

  const consumed = day.consumedMl;
  const goal = day.goalMl;
  const percent = Math.round((consumed / goal) * 100);
  const remaining = goal - consumed;

  const confirmReset = () =>
    Alert.alert('Zerar o dia?', 'O consumo de hoje voltará a 0 ml. A meta não muda.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Zerar', style: 'destructive', onPress: () => { void reset(); } },
    ]);

  return (
    <DetailPage>
      <View style={[ui.card, local.water]}>
        {/* Nível de água estático: só muda quando o consumo ou a meta mudam */}
        {consumed > 0 && <View style={[local.fill, { height: `${Math.min(100, percent)}%` }]} />}
        <Text style={ui.sectionTitle}>Hoje · {percent}%</Text>
        <View>
          <Text style={local.value}>{formatNumber(consumed)} ml</Text>
          <Text style={local.caption}>de {formatNumber(goal)} ml</Text>
          <Text style={local.caption}>
            {remaining > 0 ? `Faltam ${formatNumber(remaining)} ml` : 'Meta alcançada'}
          </Text>
        </View>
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
        <GoalStepper value={goal} unit="ml" step={250} min={MIN_GOAL_ML} max={MAX_GOAL_ML} onChange={changeGoal} />
      </View>

      {!!error && <Text style={ui.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Pressable onPress={confirmReset} disabled={consumed === 0} style={[ui.link, consumed === 0 && ui.pressed]} accessibilityRole="button">
        <Text style={local.reset}>Zerar o dia</Text>
      </Pressable>
    </DetailPage>
  );
}

const local = StyleSheet.create({
  water: { height: 240, justifyContent: 'space-between' },
  fill: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: colors.sky[900], borderTopWidth: 3, borderTopColor: colors.sky[400],
  },
  value: { color: colors.white, fontFamily: fonts.black, fontSize: 44 },
  caption: { color: colors.gray[200], fontFamily: fonts.regular, fontSize: 15 },
  custom: { gap: 6 },
  input: {
    flex: 1, color: colors.white, fontFamily: fonts.regular, paddingHorizontal: 16, borderRadius: 18,
    backgroundColor: colors.onyx, borderWidth: 1, borderColor: colors.gray[800],
  },
  add: { justifyContent: 'center', paddingHorizontal: 18, height: 48, borderRadius: 18, backgroundColor: colors.health.light },
  addText: { color: colors.black, fontFamily: fonts.semibold },
  error: { color: colors.red[300], fontSize: 13 },
  reset: { color: colors.red[300], fontFamily: fonts.medium },
});
