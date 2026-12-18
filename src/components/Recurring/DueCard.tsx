import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import { toneColor } from '@/components/Recurring/ExpenseCard';
import type { FinancialCategory } from '@/services/categoriesService';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { Tone } from '@/utils/recurringDisplay';
import { dateLabel, FREQUENCY_LABELS } from '@/utils/recurrence';

type Props = {
  expense: RecurringExpense;
  category?: FinancialCategory;
  situation: { label: string; tone: Tone };
  onPress: () => void;
};

// Card do carrossel de próximos vencimentos.
export default function DueCard({ expense, category, situation, onPress }: Props) {
  const frequencyLabel = `${FREQUENCY_LABELS[expense.frequency]}mente por ${formatCurrency(expense.amount)}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${expense.name}, ${frequencyLabel}, ${dateLabel(expense.nextDueDate)}, ${situation.label}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <ExpenseIcon uri={expense.imageUri} category={category} size={48} round />
        <View style={styles.due}>
          <View style={styles.situationRow}>
            <View style={[styles.dot, { backgroundColor: toneColor[situation.tone] }]} />
            <Text style={[styles.situation, { color: toneColor[situation.tone] }]} numberOfLines={1}>
              {situation.label}
            </Text>
          </View>
          <Text style={styles.date}>{dateLabel(expense.nextDueDate).slice(0, 5)}</Text>
        </View>
      </View>

      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
        <View style={styles.frequency}>
          <MaterialCommunityIcons name="repeat" size={14} color={colors.gray[300]} />
          <Text style={styles.amount} numberOfLines={1}>{frequencyLabel}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 240,
    minHeight: 160,
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  pressed: { opacity: 0.8 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  due: { alignItems: 'flex-end', gap: 3, flexShrink: 1 },
  situationRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  date: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  situation: { fontFamily: fonts.medium, fontSize: 11 },
  text: { gap: 2 },
  frequency: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  amount: { flexShrink: 1, color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13 },
});
