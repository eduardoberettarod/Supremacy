import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import type { FinancialCategory } from '@/services/categoriesService';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

type Props = {
  monthlyTotal: number;
  pending: number;
  active: readonly RecurringExpense[];
  categoryById: ReadonlyMap<string, FinancialCategory>;
};

const MAX_LOGOS = 6;
const LOGO_SIZE = 24;

function Label({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.label}>
      <MaterialCommunityIcons name={icon} size={15} color={colors.finances.light} />
      <Text style={styles.labelText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

// Resumo no topo: card largo (total mensal + quanto falta pagar) e card estreito (quantidade de ativas).
export default function SummaryCards({ monthlyTotal, pending, active, categoryById }: Props) {
  const overflow = active.length > MAX_LOGOS;
  const shown = overflow ? active.slice(0, MAX_LOGOS - 1) : active;

  return (
    <View style={styles.row}>
      <View style={[styles.card, styles.wide]}>
        <View style={styles.block}>
          <Label icon="calendar-sync-outline" text="Total mensal" />
          <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(monthlyTotal)}</Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.block}>
          <Label icon="calendar-clock-outline" text="Falta pagar este mês" />
          <Text style={styles.pending} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(pending)}</Text>
        </View>
      </View>

      <View style={[styles.card, styles.narrow]}>
        {/* Logos das despesas ativas: preenche o card e dá uma noção visual do que está rodando. */}
        <View style={styles.logos}>
          {shown.map((expense) => (
            <ExpenseIcon
              key={expense.id}
              uri={expense.imageUri}
              category={categoryById.get(expense.categoryId)}
              size={LOGO_SIZE}
              round
            />
          ))}
          {overflow && (
            <View style={styles.more}>
              <Text style={styles.moreText}>+{active.length - shown.length}</Text>
            </View>
          )}
          {active.length === 0 && <MaterialCommunityIcons name="repeat-off" size={LOGO_SIZE} color={colors.gray[700]} />}
        </View>

        <View style={styles.countBlock}>
          <Text style={styles.count}>{active.length}</Text>
          <Text style={styles.countLabel} numberOfLines={1}>
            {active.length === 1 ? 'despesa' : 'despesas'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  card: {
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  wide: { flex: 1.8, gap: 14 },
  narrow: { flex: 1, justifyContent: 'space-between', gap: 14 },
  block: { gap: 6 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labelText: { flexShrink: 1, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  total: { color: colors.white, fontFamily: fonts.semibold, fontSize: 28 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surface.borderStrong },
  pending: { color: colors.white, fontFamily: fonts.medium, fontSize: 18 },
  count: { color: colors.white, fontFamily: fonts.semibold, fontSize: 36, lineHeight: 40 },
  countLabel: { flexShrink: 1, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  countBlock: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  logos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center' },
  more: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.raised,
  },
  moreText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 9 },
});
