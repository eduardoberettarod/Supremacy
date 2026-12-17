import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';

type Props = { label: string; onPress: () => void; disabled?: boolean };

export const BUY_SIZE = 60;

// Botão circular só com o ícone da sacola; o rótulo existe apenas para acessibilidade.
export default function BuyButton({ label, onPress, disabled = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dim]}
    >
      <MaterialCommunityIcons name="shopping-outline" size={24} color={colors.black} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BUY_SIZE,
    height: BUY_SIZE,
    borderRadius: BUY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.finances.light,
  },
  dim: { opacity: 0.6 },
});
