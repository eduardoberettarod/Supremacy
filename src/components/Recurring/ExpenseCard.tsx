import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import type { FinancialCategory } from '@/services/categoriesService';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { FREQUENCY_LABELS, recurrenceStatus } from '@/utils/recurrence';
import { Tone } from '@/utils/recurringDisplay';

export const toneColor: Record<Tone, string> = {
  neutral: colors.gray[500],
  good: colors.finances.light,
  warn: colors.orange[300],
  bad: colors.red[300],
};

export const ICON_SIZE = 44;
const ROW_PADDING = 14;
const ROW_GAP = 14;

// Recuo do divisor: começa no texto, não no ícone (como numa lista do iOS).
export const DIVIDER_INSET = ROW_PADDING + ICON_SIZE + ROW_GAP;

type Props = {
  expense: RecurringExpense;
  category?: FinancialCategory;
  due: string; // "20/12", "Pausada"...
  situation: { label: string; tone: Tone };
  onPress: () => void;
};

// Linha da listagem: logo redondo, nome, situação/vencimento, valor e frequência.
// O fundo e as bordas ficam no ExpenseList, que junta todas as linhas num único bloco.
export default function ExpenseCard({ expense, category, due, situation, onPress }: Props) {
  const running = recurrenceStatus(expense) === 'active';
  // Perto do vencimento ou atrasada: aviso colorido. Longe: mostra a data do próximo vencimento.
  const alert = situation.tone === 'warn' || situation.tone === 'bad';
  const subtitle = !running || alert
    ? situation.label
    : situation.tone === 'good'
      ? `Paga · vence em ${due}`
      : `Vence em ${due}`;
  const subtitleColor = alert ? toneColor[situation.tone] : running && situation.tone === 'good' ? toneColor.good : colors.gray[500];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${expense.name}, ${formatCurrency(expense.amount)}, ${FREQUENCY_LABELS[expense.frequency]}, ${subtitle}`}
      style={({ pressed }) => [styles.row, !running && styles.inactive, pressed && styles.pressed]}
    >
      <ExpenseIcon uri={expense.imageUri} category={category} size={ICON_SIZE} round />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
        <Text style={[styles.subtitle, { color: subtitleColor }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.amount} numberOfLines={1}>{formatCurrency(expense.amount)}</Text>
        <View style={styles.frequency}>
          <Text style={styles.frequencyText}>{FREQUENCY_LABELS[expense.frequency]}</Text>
          <MaterialCommunityIcons name="repeat" size={13} color={colors.gray[500]} />
        </View>
      </View>
    </Pressable>
  );
}

// Todas as despesas num só bloco, com divisores finos entre as linhas.
export function ExpenseList({ children }: { children: React.ReactNode }) {
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.list}>
      {rows.map((row, index) => (
        <React.Fragment key={index}>
          {index > 0 && <View style={styles.divider} />}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: DIVIDER_INSET, backgroundColor: colors.surface.borderStrong },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ROW_GAP,
    paddingVertical: 14,
    paddingHorizontal: ROW_PADDING,
  },
  pressed: { backgroundColor: colors.surface.raised },
  // Pausada ou encerrada: conteúdo esmaecido para indicar que não gera mais vencimentos.
  inactive: { opacity: 0.45 },
  body: { flex: 1, gap: 3 },
  name: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13 },
  right: { alignItems: 'flex-end', gap: 3 },
  amount: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  frequency: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  frequencyText: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
});
