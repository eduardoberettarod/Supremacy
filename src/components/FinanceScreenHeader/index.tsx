import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import BackButton from '@/components/BackButton';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type Props = { title: string; subtitle?: string; right?: ReactNode };

// Cabeçalho das telas internas de Finanças: voltar + título + ação opcional.
export default function FinanceScreenHeader({ title, subtitle, right }: Props) {
  const router = useRouter();

  return (
    <View style={styles.header}>
      <BackButton onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" />
      <View style={styles.titleBlock}>
        <Text style={styles.overline}>Financeiro</Text>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  titleBlock: { flex: 1 },
  overline: { color: colors.finances.medium, fontFamily: fonts.medium, fontSize: 12 },
  title: { color: colors.white, fontFamily: fonts.semibold, fontSize: 22 },
  subtitle: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
});
