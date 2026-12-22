import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { dialog } from '@/components/Dialog';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ChipTabs from '@/components/Recurring/ChipTabs';
import Scroll from '@/components/Scroll';
import TransactionRow, { TransactionList } from '@/components/Transactions/TransactionRow';
import OptionsMenu from '@/components/Wishlist/OptionsMenu';
import { StateView } from '@/components/Wishlist/ui';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';
import { useTransactions } from '@/hooks/useTransactions';
import type { Transaction } from '@/services/transactionsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { dayHeading, groupByDay, monthSummary, todayLocal, totalBalance } from '@/utils/transactionsDisplay';

type Filter = 'all' | 'income' | 'expense';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'income', label: 'Receitas' },
  { key: 'expense', label: 'Despesas' },
];

const MONTH = new Intl.DateTimeFormat('pt-BR', { month: 'long' });

export default function TransactionsScreen() {
  const router = useRouter();
  const { transactions, loaded, loading, error, reload, removeAll } = useTransactions();
  const [clearing, setClearing] = useState(false);
  const { categories } = useCategories();
  // Os logos das despesas recorrentes vivem no aparelho; a saída gerada por elas reaproveita o mesmo.
  const { expenses } = useRecurringExpenses();
  const [filter, setFilter] = useState<Filter>('all');

  const todayKey = todayLocal();
  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const imageByExpense = useMemo(() => new Map(expenses.map((expense) => [expense.id, expense.imageUri])), [expenses]);
  const summary = useMemo(() => monthSummary(transactions, todayKey), [transactions, todayKey]);
  // Saldo: acumulado de sempre. Receitas e despesas: só o mês atual.
  const balance = useMemo(() => totalBalance(transactions), [transactions]);
  const groups = useMemo(
    () => groupByDay(transactions.filter((item) => filter === 'all' || item.type === filter)),
    [transactions, filter],
  );

  const add = () => router.push('/screens/finances/transactions/form');
  const open = (item: Transaction) =>
    router.push({ pathname: '/screens/finances/transactions/[id]', params: { id: item.id } });
  const monthName = MONTH.format(new Date());

  const confirmClear = () =>
    dialog.alert(
      'Zerar todas as movimentações?',
      'Todas as receitas e despesas serão apagadas, inclusive as geradas por pagamentos recorrentes e compras da lista de desejos. Categorias e despesas recorrentes continuam. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Zerar tudo',
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            try {
              await removeAll();
              dialog.toast('Movimentações apagadas', 'delete');
            } catch (e) {
              dialog.toast('Não foi possível concluir', 'error', errorMessage(e));
            } finally {
              setClearing(false);
            }
          },
        },
      ],
    );

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader
        title="Movimentações"
        subtitle="Receitas e despesas do seu dinheiro"
        right={
          transactions.length > 0 ? (
            <OptionsMenu disabled={clearing} options={[{ label: 'Zerar movimentações', danger: true, onPress: confirmClear }]} />
          ) : undefined
        }
      />

      {!loaded ? (
        <StateView loading={loading} message={error ?? undefined} action="Tentar novamente" onAction={reload} />
      ) : (
        <View style={styles.content}>
          {!!error && <StateView message={error} action="Tentar novamente" onAction={reload} />}

          <View style={styles.top}>
            <View style={styles.summary}>
              <View style={styles.label}>
                <MaterialCommunityIcons name="swap-vertical" size={15} color={colors.finances.light} />
                <Text style={styles.labelText}>Saldo total</Text>
              </View>
              <Text style={styles.balance} numberOfLines={1} adjustsFontSizeToFit>
                {balance < 0 ? '-' : ''}{formatCurrency(Math.abs(balance))}
              </Text>

              <View style={styles.separator} />

              <View style={styles.split}>
                <View style={styles.half}>
                  <View style={styles.label}>
                    <MaterialCommunityIcons name="arrow-down-left" size={15} color={colors.finances.light} />
                    <Text style={styles.labelText}>Receitas de {monthName}</Text>
                  </View>
                  <Text style={styles.income} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(summary.income)}</Text>
                </View>
                <View style={styles.half}>
                  <View style={styles.label}>
                    <MaterialCommunityIcons name="arrow-up-right" size={15} color={colors.gray[400]} />
                    <Text style={styles.labelText}>Despesas de {monthName}</Text>
                  </View>
                  <Text style={styles.expense} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(summary.expense)}</Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={add}
              accessibilityRole="button"
              accessibilityLabel="Adicionar movimentação"
              style={({ pressed }) => [styles.add, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="plus" size={26} color={colors.black} />
            </Pressable>
          </View>

          <View style={styles.group}>
            <Text style={styles.section}>Todas as movimentações</Text>
            <ChipTabs options={FILTERS} value={filter} onChange={setFilter} />

            {transactions.length === 0 ? (
              <StateView
                message="Você ainda não registrou nenhuma movimentação. Pagamentos de despesas recorrentes aparecem aqui automaticamente."
                action="Adicionar movimentação"
                onAction={add}
              />
            ) : groups.length === 0 ? (
              <StateView message="Nenhuma movimentação neste filtro." />
            ) : (
              groups.map((group) => (
                <View key={group.date} style={styles.day}>
                  <Text style={styles.dayHeading}>{dayHeading(group.date, todayKey)}</Text>
                  <TransactionList>
                    {group.items.map((item) => (
                      <TransactionRow
                        key={item.id}
                        transaction={item}
                        category={item.categoryId ? categoryById.get(item.categoryId) : undefined}
                        recurringImageUri={item.recurringExpenseId ? (imageByExpense.get(item.recurringExpenseId) ?? null) : null}
                        onPress={() => open(item)}
                      />
                    ))}
                  </TransactionList>
                </View>
              ))
            )}
          </View>
        </View>
      )}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { gap: 24, marginTop: 24 },
  top: { gap: 10 },
  summary: {
    gap: 14,
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labelText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  balance: { color: colors.white, fontFamily: fonts.bold, fontSize: 32 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surface.borderStrong },
  split: { flexDirection: 'row', gap: 16 },
  half: { flex: 1, gap: 6 },
  income: { color: colors.dolar, fontFamily: fonts.semibold, fontSize: 17 },
  expense: { color: colors.red[700], fontFamily: fonts.semibold, fontSize: 17 },
  add: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.finances.light,
  },
  pressed: { opacity: 0.7 },
  group: { gap: 12 },
  section: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  day: { gap: 8 },
  dayHeading: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 13, marginLeft: 4 },
});
