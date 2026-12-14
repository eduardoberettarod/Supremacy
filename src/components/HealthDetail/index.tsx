import React, { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import Scroll from '@/components/Scroll';
import BackButton from '@/components/BackButton';
import { colors } from '@/theme/colors';
import { formatNumber } from '@/utils/formatNumber';
import { styles } from './style';

export function DetailPage({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();

  return (
    <View style={styles.page}>
      <Scroll>
        <View style={styles.header}>
        <BackButton
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        />
          <View>
            <Text style={styles.overline}>Saúde</Text>
            <Text style={styles.title}>{title}</Text>
          </View>
        </View>
        <View style={styles.content}>{children}</View>
      </Scroll>
    </View>
  );
}

type ChipProps = { label: string; onPress: () => void; selected?: boolean };

export function Chip({ label, onPress, selected }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

type StepperProps = {
  value: number;
  unit: string;
  step: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  buttonsBelow?: boolean;
};

export function GoalStepper({ value, unit, step, min, max, onChange, buttonsBelow }: StepperProps) {
  const button = (icon: 'minus' | 'plus', next: number, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={icon === 'plus' ? 'Aumentar meta' : 'Diminuir meta'}
      style={({ pressed }) => [styles.round, (pressed || disabled) && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={colors.white} />
    </Pressable>
  );
  const goal = (
    <Text style={styles.goal}>
      {formatNumber(value)} <Text style={styles.goalUnit}>{unit}</Text>
    </Text>
  );

  return (
    <View style={[styles.stepper, buttonsBelow && styles.stepperStacked]}>
      {buttonsBelow ? (
        <>
          {goal}
          <View style={styles.stepperButtons}>
            {button('minus', Math.max(min, value - step), value <= min)}
            {button('plus', Math.min(max, value + step), value >= max)}
          </View>
        </>
      ) : (
        <>
          {button('minus', Math.max(min, value - step), value <= min)}
          {goal}
          {button('plus', Math.min(max, value + step), value >= max)}
        </>
      )}
    </View>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
};

export function Field({ label, value, onChangeText, placeholder, suffix, keyboardType = 'decimal-pad', maxLength }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}{suffix ? ` (${suffix})` : ''}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.gray[500]}
        keyboardType={keyboardType}
        maxLength={maxLength}
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

type PrimaryButtonProps = { label: string; onPress: () => void; loading?: boolean; disabled?: boolean };

export function PrimaryButton({ label, onPress, loading, disabled }: PrimaryButtonProps) {
  const blocked = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={({ pressed }) => [styles.primary, (pressed || blocked) && styles.pressed]}
    >
      {loading ? <ActivityIndicator color={colors.black} /> : <Text style={styles.primaryText}>{label}</Text>}
    </Pressable>
  );
}

// Carregamento / erro de rede com opção de tentar de novo.
export function LoadState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  if (error) {
    return (
      <View style={styles.section}>
        <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
        <Pressable onPress={onRetry} accessibilityRole="button" style={styles.link}>
          <Text style={styles.retry}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }
  if (loading) {
    return (
      <View style={styles.section}>
        <ActivityIndicator color={colors.health.light} />
      </View>
    );
  }
  return null;
}
