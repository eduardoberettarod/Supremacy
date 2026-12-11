import React, { memo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import Scroll from '@/components/Scroll';
import { colors } from '@/theme/colors';
import { formatNumber } from '@/utils/formatNumber';
import { styles } from './style';

// Glow verde estático: desenhado uma vez, sem animação.
const Glow = memo(function Glow() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="healthGlow" cx="50%" cy="100%" rx="90%" ry="50%" fx="50%" fy="100%" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colors.health.medium} stopOpacity={0.32} />
            <Stop offset="1" stopColor={colors.health.dark} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#healthGlow)" />
      </Svg>
    </View>
  );
});

export function DetailPage({ children }: { children: ReactNode }) {
  return (
    <View style={styles.page}>
      <Glow />
      <Scroll>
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
