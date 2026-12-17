import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        disabled && styles.dim,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={variant === 'primary' ? colors.black : colors.finances.light} />
      ) : (
        <Text
          style={[styles.text, variant === 'primary' && styles.primaryText, variant === 'danger' && styles.dangerText]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// Carregando, erro ou vazio: mensagem e, se fizer sentido, uma ação.
export function StateView({
  loading,
  message,
  action,
  onAction,
}: {
  loading?: boolean;
  message?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.state}>
      {loading ? <ActivityIndicator color={colors.finances.light} /> : <Text style={styles.message}>{message}</Text>}
      {!loading && action && onAction && (
        <Pressable onPress={onAction} accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 25, paddingHorizontal: 16 },
  primary: { backgroundColor: colors.finances.light },
  secondary: { borderWidth: 1, borderColor: colors.surface.borderStrong, backgroundColor: colors.surface.card },
  text: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  primaryText: { color: colors.black },
  dangerText: { color: colors.red[300] },
  dim: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
  state: { alignItems: 'center', gap: 12, paddingVertical: 48, paddingHorizontal: 16 },
  message: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  link: { padding: 8 },
  linkText: { color: colors.finances.light, fontFamily: fonts.medium },
});
