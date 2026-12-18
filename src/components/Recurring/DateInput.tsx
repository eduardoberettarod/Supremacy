import React from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatDateDigits } from '@/utils/recurrence';

type Props = { digits: string; onChange: (digits: string) => void; label: string };

// Campo DD/MM/AAAA com máscara (sem biblioteca de calendário). A validação fica em parseDateDigits.
export default function DateInput({ digits, onChange, label }: Props) {
  return (
    <TextInput
      value={formatDateDigits(digits)}
      onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 8))}
      keyboardType="number-pad"
      placeholder="DD/MM/AAAA"
      placeholderTextColor={colors.gray[500]}
      accessibilityLabel={label}
      maxLength={10}
      style={styles.input}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
    color: colors.white,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
});
