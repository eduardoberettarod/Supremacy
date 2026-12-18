import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import { toneColor } from '@/components/Recurring/ExpenseCard';
import type { FinancialCategory } from '@/services/categoriesService';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { Tone } from '@/utils/recurringDisplay';
import { dateLabel } from '@/utils/recurrence';

type Props = {
  expense: RecurringExpense;
  category?: FinancialCategory;
  situation: { label: string; tone: Tone };
  onPress: () => void;
};

// Card do carrossel de próximos vencimentos.
export default function DueCard({ expense, category, situation, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${expense.name}, ${situation.label}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ExpenseIcon uri={expense.imageUri} category={category} size={40} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
        <Text style={styles.amount} numberOfLines={1}>{formatCurrency(expense.amount)}</Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.date}>{dateLabel(expense.nextDueDate).slice(0, 5)}</Text>
        <Text style={[styles.situation, { color: toneColor[situation.tone] }]} numberOfLines={1}>{situation.label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 168,
    gap: 14,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  pressed: { opacity: 0.8 },
  text: { gap: 2 },
  name: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  amount: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13 },
  footer: { gap: 2 },
  date: { color: colors.white, fontFamily: fonts.semibold, fontSize: 18 },
  situation: { fontFamily: fonts.medium, fontSize: 12 },
});
