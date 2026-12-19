import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ChipTabs from '@/components/Recurring/ChipTabs';
import DueCard from '@/components/Recurring/DueCard';
import ExpenseCard, { ExpenseList } from '@/components/Recurring/ExpenseCard';
import SortDropdown from '@/components/Recurring/SortDropdown';
import Scroll from '@/components/Scroll';
import { StateView } from '@/components/Wishlist/ui';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';
import type { RecurringExpense } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { localDateKey } from '@/utils/localDate';
import { DUE_SOON_DAYS, monthlyEquivalent, recurrenceStatus } from '@/utils/recurrence';
import type { RecurrenceStatus } from '@/utils/recurrence';
import { expenseSituation, nextDueText, upcomingExpenses } from '@/utils/recurringDisplay';

type Filter = 'all' | 'active' | 'paused';
type Sort = 'due' | 'name' | 'amount';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'active', label: 'Ativas' },
  { key: 'paused', label: 'Pausadas' },
];

const SORTS: readonly { key: Sort; label: string }[] = [
  { key: 'due', label: 'Próximo vencimento' },
  { key: 'name', label: 'Nome' },
  { key: 'amount', label: 'Valor' },
];

// Sentido padrão de cada ordenação: vencimento mais próximo, A-Z e menor valor primeiro.
// A seta ao lado do menu inverte o sentido (mais distante, Z-A, maior valor primeiro).
const COMPARATORS: Record<Sort, (a: RecurringExpense, b: RecurringExpense) => number> = {
  due: (a, b) => a.nextDueDate.localeCompare(b.nextDueDate),
  name: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
  amount: (a, b) => a.amount - b.amount,
};

const STATUS_RANK: Record<RecurrenceStatus, number> = { active: 0, paused: 1, ended: 2 };

export default function RecurringScreen() {
  const router = useRouter();
  const { expenses, payments, loaded, loading, error, reload } = useRecurringExpenses();
  const { categories } = useCategories();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('due');
  const [descending, setDescending] = useState(false);

  const todayKey = localDateKey(new Date());
  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);

  const active = expenses.filter((expense) => recurrenceStatus(expense) === 'active');

  // Em centavos para não acumular erro de ponto flutuante.
  const monthlyTotal =
    active.reduce((sum, expense) => sum + Math.round(monthlyEquivalent(expense.amount, expense.frequency, expense.intervalCount) * 100), 0) / 100;

  // Somente de hoje até os próximos DUE_SOON_DAYS dias. Atrasadas ficam fora do carrossel.
  const upcoming = upcomingExpenses(expenses, todayKey);

  // Ativas primeiro; pausadas e encerradas sempre no fim, mantendo a ordenação escolhida dentro de cada grupo.
  const visible = expenses
    .filter((expense) => filter === 'all' || recurrenceStatus(expense) === filter)
    .sort((a, b) => STATUS_RANK[recurrenceStatus(a)] - STATUS_RANK[recurrenceStatus(b)] || (descending ? -1 : 1) * COMPARATORS[sort](a, b) || a.name.localeCompare(b.name, 'pt-BR'));

  const add = () => router.push('/screens/finances/recurring/form');
  const open = (expense: RecurringExpense) =>
    router.push({ pathname: '/screens/finances/recurring/[id]', params: { id: expense.id } });

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader
        title="Despesas recorrentes"
        subtitle="Contas que se repetem e seus vencimentos"
        right={
          <Pressable
            onPress={add}
            accessibilityRole="button"
            accessibilityLabel="Adicionar despesa recorrente"
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="plus" size={26} color={colors.black} />
          </Pressable>
        }
      />

      {!loaded ? (
        <StateView loading={loading} message={error ?? undefined} action="Tentar novamente" onAction={reload} />
      ) : (
        <View style={styles.content}>
          {!!error && <StateView message={error} action="Tentar novamente" onAction={reload} />}

          {expenses.length === 0 ? (
            <StateView
              message="Você ainda não cadastrou nenhuma despesa recorrente. Comece por uma assinatura ou conta fixa."
              action="Cadastrar primeira despesa"
              onAction={add}
            />
          ) : (
            <>
              <View style={styles.summary}>
                <Text style={styles.summaryLabel}>Total mensal equivalente</Text>
                <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(monthlyTotal)}</Text>
                <Text style={styles.summaryNote}>
                  {active.length} {active.length === 1 ? 'despesa ativa' : 'despesas ativas'}
                </Text>
              </View>

              <View style={styles.group}>
                <Text style={styles.section}>Próximos vencimentos</Text>
                {upcoming.length === 0 ? (
                  <Text style={styles.empty}>Nenhuma conta vence hoje nem nos próximos {DUE_SOON_DAYS} dias.</Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.carousel}
                    contentContainerStyle={styles.carouselContent}
                  >
                    {upcoming.map((expense) => (
                      <DueCard
                        key={expense.id}
                        expense={expense}
                        category={categoryById.get(expense.categoryId)}
                        situation={expenseSituation(expense, payments[expense.id] ?? [], todayKey)}
                        onPress={() => open(expense)}
                      />
                    ))}
                  </ScrollView>
                )}
              </View>

              <View style={styles.group}>
                <Text style={styles.section}>Todas as despesas</Text>
                <ChipTabs options={FILTERS} value={filter} onChange={setFilter} />
                <SortDropdown
                  options={SORTS}
                  value={sort}
                  onChange={setSort}
                  descending={descending}
                  onToggleDirection={() => setDescending((value) => !value)}
                />

                {visible.length === 0 ? (
                  <StateView message="Nenhuma despesa nesta situação." />
                ) : (
                  <ExpenseList>
                    {visible.map((expense) => (
                      <ExpenseCard
                        key={expense.id}
                        expense={expense}
                        category={categoryById.get(expense.categoryId)}
                        due={nextDueText(expense)}
                        situation={expenseSituation(expense, payments[expense.id] ?? [], todayKey)}
                        onPress={() => open(expense)}
                      />
                    ))}
                  </ExpenseList>
                )}
              </View>
            </>
          )}
        </View>
      )}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.finances.light,
  },
  pressed: { opacity: 0.7 },
  content: { gap: 24, marginTop: 24 },
  summary: {
    gap: 8,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  summaryLabel: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  total: { color: colors.white, fontFamily: fonts.bold, fontSize: 32 },
  summaryNote: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  group: { gap: 12 },
  section: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  empty: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 13 },
  carousel: { flexGrow: 0, marginHorizontal: -16 },
  carouselContent: { gap: 10, paddingHorizontal: 16 },
});
