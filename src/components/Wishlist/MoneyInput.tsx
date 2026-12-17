import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { sanitizeDigits } from '@/utils/categoryLimit';
import { formatCentsInput } from '@/utils/currency';

type Props = { digits: string; onChange: (digits: string) => void; label: string; autoFocus?: boolean };

// Campo em reais com máscara de centavos (não aceita negativos).
export default function MoneyInput({ digits, onChange, label, autoFocus }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.prefix}>R$</Text>
      <TextInput
        value={formatCentsInput(digits)}
        onChangeText={(text) => onChange(sanitizeDigits(text))}
        keyboardType="number-pad"
        placeholder="0,00"
        placeholderTextColor={colors.gray[500]}
        accessibilityLabel={label}
        autoFocus={autoFocus}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  prefix: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 15 },
  input: { flex: 1, color: colors.white, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 0 },
});
