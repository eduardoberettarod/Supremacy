import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import type { FinancialCategory } from '@/services/categoriesService';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { Tone } from '@/utils/recurringDisplay';

export const toneColor: Record<Tone, string> = {
  neutral: colors.gray[500],
  good: colors.finances.light,
  warn: colors.orange[300],
  bad: colors.red[300],
};

type Props = {
  expense: RecurringExpense;
  category?: FinancialCategory;
  due: string; // "20/12", "Pausada"...
  situation: { label: string; tone: Tone };
  onPress: () => void;
};

// Card da listagem: ícone/logo, nome, valor, próximo vencimento e situação.
export default function ExpenseCard({ expense, category, due, situation, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${expense.name}, ${formatCurrency(expense.amount)}, ${situation.label}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ExpenseIcon uri={expense.imageUri} category={category} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
        <Text style={[styles.situation, { color: toneColor[situation.tone] }]} numberOfLines={1}>{situation.label}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.amount} numberOfLines={1}>{formatCurrency(expense.amount)}</Text>
        <Text style={styles.due}>{due}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  pressed: { opacity: 0.8 },
  body: { flex: 1, gap: 4 },
  name: { color: colors.white, fontFamily: fonts.medium, fontSize: 15 },
  situation: { fontFamily: fonts.regular, fontSize: 12 },
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  due: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
});
