import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { TransactionType } from '@/services/transactionsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

const OPTIONS: readonly { key: TransactionType; label: string; icon: 'arrow-down-left' | 'arrow-up-right' }[] = [
  { key: 'expense', label: 'Despesa', icon: 'arrow-up-right' },
  { key: 'income', label: 'Receita', icon: 'arrow-down-left' },
];

// Escolha entre receita e despesa: dois segmentos no mesmo bloco, no estilo dos chips do módulo.
export default function TypeSwitch({ value, onChange }: { value: TransactionType; onChange: (type: TransactionType) => void }) {
  return (
    <View style={styles.box} accessibilityRole="tablist">
      {OPTIONS.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.selected]}
          >
            <MaterialCommunityIcons name={option.icon} size={16} color={selected ? colors.white : colors.gray[500]} />
            <Text style={[styles.text, selected && styles.textSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 22, backgroundColor: colors.black, borderWidth: 1, borderColor: colors.surface.border },
  segment: { flex: 1, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 18 },
  selected: { backgroundColor: colors.onyx },
  text: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 14 },
  textSelected: { color: colors.white, fontFamily: fonts.semibold },
});
