import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import { withAlpha } from '@/constants/categoryOptions';
import type { FinancialCategory } from '@/services/categoriesService';
import type { Transaction } from '@/services/transactionsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { signedAmount } from '@/utils/transactionsDisplay';

export const ICON_SIZE = 44;
const ROW_PADDING = 14;
const ROW_GAP = 14;

// Recuo do divisor: começa no texto, não no ícone (igual às despesas recorrentes).
export const DIVIDER_INSET = ROW_PADDING + ICON_SIZE + ROW_GAP;

export const typeColor = (type: Transaction['type']) => (type === 'income' ? colors.finances.light : colors.white);

export const originLabel = (origin: Transaction['origin']) =>
  origin === 'recurring' ? 'Despesa recorrente' : origin === 'wishlist' ? 'Lista de desejos' : 'Manual';

type Props = {
  transaction: Transaction;
  category?: FinancialCategory;
  // Logo da despesa recorrente que gerou a saída (arquivo local). Null para as demais.
  recurringImageUri: string | null;
  onPress: () => void;
};

/*
 * Ícone da movimentação:
 *  - saída gerada por despesa recorrente: o mesmo logo (ou ícone da categoria) usado lá;
 *  - demais: ícone e cor da categoria; sem categoria, uma seta indicando entrada ou saída.
 */
export function TransactionIcon({ transaction, category, recurringImageUri, size = ICON_SIZE }: Omit<Props, 'onPress'> & { size?: number }) {
  if (transaction.origin === 'recurring' || category) {
    return <ExpenseIcon uri={transaction.origin === 'recurring' ? recurringImageUri : null} category={category} size={size} round />;
  }
  const tint = transaction.type === 'income' ? colors.finances.light : colors.gray[400];
  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2, backgroundColor: withAlpha(tint, 0.14) }]}>
      <MaterialCommunityIcons
        name={transaction.type === 'income' ? 'arrow-down-left' : 'arrow-up-right'}
        size={Math.round(size * 0.5)}
        color={tint}
      />
    </View>
  );
}

// Linha da listagem: ícone, descrição, categoria/origem e valor com sinal.
export default function TransactionRow({ transaction, category, recurringImageUri, onPress }: Props) {
  const recurring = transaction.origin === 'recurring';
  const subtitle = category?.name ?? (transaction.type === 'income' ? 'Receita' : 'Despesa');
  const amount = `${signedAmount(transaction.type)}${formatCurrency(transaction.amount)}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${transaction.description}, ${transaction.type === 'income' ? 'receita' : 'despesa'} de ${formatCurrency(transaction.amount)}, ${subtitle}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <TransactionIcon transaction={transaction} category={category} recurringImageUri={recurringImageUri} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{transaction.description}</Text>
        <View style={styles.subRow}>
          {recurring && <MaterialCommunityIcons name="repeat" size={13} color={colors.gray[500]} />}
          <Text style={styles.subtitle} numberOfLines={1}>{recurring ? `Recorrente · ${subtitle}` : subtitle}</Text>
        </View>
      </View>
      <Text style={[styles.amount, { color: typeColor(transaction.type) }]} numberOfLines={1}>{amount}</Text>
    </Pressable>
  );
}

// Todas as movimentações de um dia num só bloco, com divisores finos entre as linhas.
export function TransactionList({ children }: { children: React.ReactNode }) {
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
  row: { flexDirection: 'row', alignItems: 'center', gap: ROW_GAP, paddingVertical: 14, paddingHorizontal: ROW_PADDING },
  pressed: { backgroundColor: colors.surface.raised },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
  name: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  subtitle: { flexShrink: 1, color: colors.gray[500], fontFamily: fonts.regular, fontSize: 13 },
  amount: { fontFamily: fonts.semibold, fontSize: 15 },
});
