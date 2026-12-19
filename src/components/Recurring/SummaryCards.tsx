import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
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

/*
 * Logos em "bolhas": tamanhos e posições variados, como num empacotamento de círculos.
 * Cada posição é (centro x, centro y, raio) em fração da largura da área; a área é quadrada.
 * Valores conferidos para as bolhas não se tocarem. Com poucas despesas há arranjos próprios,
 * para o grupo ficar equilibrado em vez de encostado num canto.
 */
type Slot = readonly [x: number, y: number, r: number];

const PACK: readonly Slot[] = [
  [0.26, 0.27, 0.18],
  [0.72, 0.22, 0.14],
  [0.62, 0.58, 0.135],
  [0.25, 0.65, 0.14],
  [0.50, 0.90, 0.15],
  [0.84, 0.8, 0.1],
];

const FEW: Record<number, readonly Slot[]> = {
  1: [[0.5, 0.5, 0.3]],
  2: [[0.3, 0.34, 0.22], [0.68, 0.64, 0.17]],
  3: [[0.3, 0.3, 0.2], [0.72, 0.34, 0.15], [0.46, 0.72, 0.17]],
};

// Máximo de bolhas; passando disso a última vira "+N".
const MAX_BUBBLES = PACK.length;

const slotsFor = (count: number): readonly Slot[] => FEW[count] ?? PACK.slice(0, Math.min(count, MAX_BUBBLES));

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
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width));

  const overflow = active.length > MAX_BUBBLES;
  const shown = overflow ? active.slice(0, MAX_BUBBLES - 1) : active;
  const slots = slotsFor(active.length);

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
        {/* Logos das despesas ativas em bolhas de tamanhos variados. */}
        <View style={[styles.bubbles, { height: width }]} onLayout={onLayout}>
          {width > 0 && active.length === 0 && (
            <View style={styles.emptyBubbles}>
              <MaterialCommunityIcons name="repeat-off" size={28} color={colors.gray[700]} />
            </View>
          )}
          {width > 0 &&
            shown.map((expense, index) => {
              const [x, y, r] = slots[index];
              const size = Math.round(r * 2 * width);
              return (
                <View key={expense.id} style={[styles.bubble, { left: x * width - size / 2, top: y * width - size / 2 }]}>
                  <ExpenseIcon uri={expense.imageUri} category={categoryById.get(expense.categoryId)} size={size} round />
                </View>
              );
            })}
          {width > 0 && overflow && (
            <MoreBubble slot={slots[MAX_BUBBLES - 1]} width={width} count={active.length - shown.length} />
          )}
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

function MoreBubble({ slot, width, count }: { slot: Slot; width: number; count: number }) {
  const [x, y, r] = slot;
  const size = Math.round(r * 2 * width);
  return (
    <View style={[styles.bubble, styles.more, { width: size, height: size, borderRadius: size / 2, left: x * width - size / 2, top: y * width - size / 2 }]}>
      <Text style={[styles.moreText, { fontSize: Math.max(9, Math.round(size * 0.4)) }]}>+{count}</Text>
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
  wide: { flex: 1.6, gap: 14, justifyContent: 'space-between' },
  narrow: { flex: 1, justifyContent: 'space-between', gap: 12 },
  block: { gap: 6 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labelText: { flexShrink: 1, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  total: { color: colors.white, fontFamily: fonts.semibold, fontSize: 28 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surface.borderStrong },
  pending: { color: colors.white, fontFamily: fonts.medium, fontSize: 18 },
  count: { color: colors.white, fontFamily: fonts.semibold, fontSize: 36, lineHeight: 40 },
  countLabel: { flexShrink: 1, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  countBlock: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  bubbles: { width: '100%' },
  bubble: { position: 'absolute' },
  emptyBubbles: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  more: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised },
  moreText: { color: colors.gray[400], fontFamily: fonts.semibold },
});
