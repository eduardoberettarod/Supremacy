import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, router } from 'expo-router';

import FinanceCard from '@/components/FinanceCard';
import AnimatedFinancialValue from '@/components/AnimatedFinancialValue';
import UpcomingBills from '@/components/UpcomingBills';
import type { Bill } from '@/components/UpcomingBills';
import { iconGlyph } from '@/constants/categoryOptions';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';
import { useTransactions } from '@/hooks/useTransactions';
import { useSalary } from '@/hooks/useSalary';
import { useWishlist } from '@/hooks/useWishlist';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { localDateKey } from '@/utils/localDate';
import { DUE_SOON_DAYS, daysUntil, shortDateLabel } from '@/utils/recurrence';
import { recurringSummary, upcomingExpenses } from '@/utils/recurringDisplay';
import { monthSummary } from '@/utils/transactionsDisplay';
import { useFxQuotes } from '@/hooks/useMarketData';
import { deltaColor } from '@/components/Market/ui';
import { formatBRL, formatPercent } from '@/utils/marketFormat';

type Feature = 'transactions' | 'recurring' | 'wishlist' | 'market' | 'categories';

const ROUTES: Record<Feature, Href | null> = {
  transactions: '/screens/finances/transactions',
  recurring: '/screens/finances/recurring',
  wishlist: '/screens/finances/wishlist',
  market: '/screens/finances/market',
  categories: '/screens/finances/categories',
};

const open = (feature: Feature) => {
  const route = ROUTES[feature];
  if (route) router.push(route);
};

// Toque numa conta do dashboard abre o detalhe da despesa recorrente.
const BILL_ROUTE = (billId: string): Href => ({
  pathname: '/screens/finances/recurring/[id]',
  params: { id: billId },
});

const openBill = (billId: string) => {
  router.push(BILL_ROUTE(billId));
};

const UPCOMING_LIMIT = 5; // linhas da seção "Próximos vencimentos"
const SOON_DAYS = 1; // hoje ou amanhã recebe o destaque de data

// Círculos compactos preservam a largura pelo número de dígitos, sem revelar a contagem.
function CountValue({ value, visible, featured }: { value: number; visible: boolean; featured?: boolean }) {
  const style = featured ? styles.featuredCount : styles.count;
  if (visible) {
    return (
      <Text style={style} numberOfLines={1} accessibilityLabel={String(value)}>
        {value}
      </Text>
    );
  }
  const dotSize = featured ? 10 : 8;
  const lineHeight = featured ? 50 : 34;
  return (
    <View accessible accessibilityLabel="Valor oculto" style={[styles.maskRow, { height: lineHeight }]}>
      {Array.from({ length: String(Math.abs(value)).length }, (_, index) => (
        <View
          key={index}
          style={{ width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: colors.white }}
        />
      ))}
    </View>
  );
}

// Barra dividida em duas partes proporcionais
function SplitBar({ first, second }: { first: number; second: number }) {
  if (first + second === 0) {
    return (
      <View style={styles.bar}>
        <View style={[styles.segment, { flex: 1, backgroundColor: colors.surface.raised }]} />
      </View>
    );
  }
  return (
    <View style={styles.bar}>
      <View style={[styles.segment, { flex: first, backgroundColor: colors.finances.light }]} />
      <View style={[styles.segment, { flex: second, backgroundColor: colors.finances.dark }]} />
    </View>
  );
}

export default function FinancesDashboard({ valuesVisible }: { valuesVisible: boolean }) {
  // Movimentações reais do mês: mesmo cache da página de movimentações.
  const transactionsData = useTransactions();
  const transactions = useMemo(
    () => {
      const month = monthSummary(transactionsData.transactions, localDateKey(new Date()));
      return { income: month.incomeCount, expense: month.expenseCount };
    },
    [transactionsData.transactions],
  );
  const wishlist = useWishlist();
  const activeWishes = wishlist.items.filter((item) => item.status === 'wanted');
  const wishesTotal = activeWishes.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
  const { data: fxData } = useFxQuotes();
  const usd = fxData?.quotes.find((quote) => quote.code === 'USD');
  const {
    categories: financialCategories,
    loaded: categoriesLoaded,
    loading: categoriesLoading,
    error: categoriesError,
    reload: reloadCategories,
  } = useCategories();
  const { salary, loaded: salaryLoaded, loading: salaryLoading, error: salaryError, reload } = useSalary();
  const incomeCategories = financialCategories.filter((category) => category.type === 'income').length;
  const expenseCategories = financialCategories.filter((category) => category.type === 'expense').length;
  const categoriesUnavailable = !categoriesLoaded && !categoriesLoading;

  // Despesas recorrentes reais: mesmo cache da tela de despesas recorrentes.
  const recurringData = useRecurringExpenses();
  const todayKey = localDateKey(new Date());
  const recurring = useMemo(
    () => recurringSummary(recurringData.expenses, todayKey),
    [recurringData.expenses, todayKey],
  );
  const bills = useMemo<Bill[]>(() => {
    const byId = new Map(financialCategories.map((category) => [category.id, category]));
    return upcomingExpenses(recurringData.expenses, todayKey)
      .slice(0, UPCOMING_LIMIT)
      .map((expense) => {
        const category = byId.get(expense.categoryId);
        return {
          id: expense.id,
          color: category?.color ?? colors.finances.light,
          name: expense.name,
          icon: iconGlyph(category?.iconKey ?? 'other'),
          due: shortDateLabel(expense.nextDueDate),
          amount: formatCurrency(expense.amount),
          soon: daysUntil(expense.nextDueDate, todayKey) <= SOON_DAYS,
        };
      });
  }, [recurringData.expenses, financialCategories, todayKey]);
  const billsEmptyMessage = !recurringData.loaded
    ? recurringData.error
      ? 'Não foi possível carregar os vencimentos.'
      : 'Carregando vencimentos...'
    : `Nenhuma conta vence hoje nem nos próximos ${DUE_SOON_DAYS} dias.`;
  const recurringCaption = !recurringData.loaded
    ? recurringData.error
      ? 'Não foi possível carregar'
      : 'Carregando despesas'
    : recurring.total === 0
      ? 'Nenhuma cadastrada'
      : recurring.pending === 0
        ? 'Nenhuma pendente'
        : `${recurring.pending} ${recurring.pending === 1 ? 'pendente' : 'pendentes'}`;

  return (
    <View style={styles.grid}>
      <FinanceCard
        featured
        style={styles.featured}
        title="Movimentações"
        icon="swap-vertical"
        value={
          transactionsData.loaded
            ? <CountValue value={transactions.income + transactions.expense} visible={valuesVisible} featured />
            : transactionsData.error
              ? '—'
              : '...'
        }
        unit="este mês"
        caption={
          transactionsData.loaded
            ? `${transactions.income} ${transactions.income === 1 ? 'entrada' : 'entradas'} · ${transactions.expense} ${transactions.expense === 1 ? 'saída' : 'saídas'}`
            : transactionsData.error
              ? 'Não foi possível carregar'
              : 'Carregando movimentações'
        }
        onPress={() => open('transactions')}
      >
        <SplitBar first={transactions.income} second={transactions.expense} />
      </FinanceCard>

      {/* Larguras alternadas entre as linhas: 5/4 e depois 4/5 */}
      <View style={styles.row}>
        <FinanceCard
          style={styles.wide}
          title="Despesas recorrentes"
          icon="calendar-sync-outline"
          value={
            recurringData.loaded
              ? <CountValue value={recurring.total} visible={valuesVisible} />
              : recurringData.error
                ? '—'
                : '...'
          }
          unit={recurring.total === 1 ? 'conta' : 'contas'}
          caption={recurringCaption}
          onPress={() => open('recurring')}
        >
          {/* um traço por conta ativa; os apagados estão pendentes neste mês */}
          <View style={styles.bar}>
            {recurringData.loaded && recurring.total > 0 ? (
              Array.from({ length: recurring.total }, (_, i) => (
                <View
                  key={i}
                  style={[styles.segment, {
                    flex: 1,
                    backgroundColor: i < recurring.total - recurring.pending
                      ? colors.finances.medium
                      : colors.surface.raised,
                  }]}
                />
              ))
            ) : (
              <View style={[styles.segment, { flex: 1, backgroundColor: colors.surface.raised }]} />
            )}
          </View>
        </FinanceCard>

        <FinanceCard
          style={styles.narrow}
          title="Mercado"
          icon="chart-line"
          value={usd ? formatBRL(usd.rate, 2) : '—'}
          caption="USD/BRL"
          onPress={() => open('market')}
        >
          <Text style={[styles.change, { color: deltaColor(usd?.changePercent) }]}>
            {usd && usd.changePercent !== null
              ? `${formatPercent(usd.changePercent)} ${usd.delayed ? 'no último dia útil' : 'hoje'}`
              : 'Ver cotações'}
          </Text>
        </FinanceCard>
      </View>

      <View style={styles.row}>
        <FinanceCard
          style={styles.narrow}
          title="Categorias"
          icon="shape-outline"
          value={
            categoriesLoading && !categoriesLoaded
              ? '...'
              : categoriesUnavailable
                ? '—'
                : <CountValue value={financialCategories.length} visible={valuesVisible} />
          }
          caption={
            categoriesLoading && !categoriesLoaded
              ? 'Carregando categorias'
              : categoriesUnavailable
                ? 'Não foi possível carregar'
                : `${incomeCategories} receitas · ${expenseCategories} despesas`
          }
          onPress={() => open('categories')}
        >
          {categoriesLoading && !categoriesLoaded ? (
            <ActivityIndicator size="small" color={colors.finances.light} />
          ) : categoriesError ? (
            <Pressable
              onPress={() => void reloadCategories()}
              accessibilityRole="button"
              style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>Tentar novamente</Text>
            </Pressable>
          ) : (
            <SplitBar first={incomeCategories} second={expenseCategories} />
          )}
        </FinanceCard>

        <FinanceCard
          style={styles.wide}
          title="Metas"
          icon="heart-outline"
          value={
            wishlist.loaded
              ? <CountValue value={activeWishes.length} visible={valuesVisible} />
              : wishlist.error
                ? '—'
                : '...'
          }
          unit={activeWishes.length === 1 ? 'produto' : 'produtos'}
          caption={wishlist.error ? 'Não foi possível atualizar' : 'Total estimado'}
          onPress={() => open('wishlist')}
        >
          {!wishlist.loaded ? (
            <Text style={styles.total}>—</Text>
          ) : (
            <AnimatedFinancialValue
              value={formatCurrency(wishesTotal)}
              visible={valuesVisible}
              style={styles.total}
              maskIconSize={6}
            />
          )}
        </FinanceCard>
      </View>

      <FinanceCard
        style={styles.salaryCard}
        title="Salário mensal"
        icon="cash-multiple"
        value={
          salaryLoading && !salaryLoaded
            ? '...'
            : salary !== null
              ? (
                <AnimatedFinancialValue
                  value={formatCurrency(salary)}
                  visible={valuesVisible}
                  style={styles.cardSalaryValue}
                  containerStyle={styles.cardValueAlignment}
                  maskIconSize={8}
                />
              )
              : salaryError
                ? 'Indisponível'
                : 'Cadastrar'
        }
        caption={
          salaryLoading && !salaryLoaded
            ? 'Verificando salário mensal'
            : salaryError
              ? salaryLoaded && salary !== null
                ? 'Valor atual · Não foi possível atualizar'
                : 'Não foi possível carregar o salário'
              : salary !== null
                ? 'Valor mensal cadastrado · Toque para editar'
                : 'Toque para cadastrar o salário de referência'
        }
        onPress={() => router.push('/screens/finances/salary')}
      >
        {salaryLoading && !salaryLoaded ? (
          <ActivityIndicator size="small" color={colors.finances.light} />
        ) : salaryError ? (
          <Pressable
            onPress={() => void reload()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        ) : null}
      </FinanceCard>

      {/* O marginTop da seção soma ao gap do grid, separando-a dos cards */}
      <UpcomingBills
        bills={bills}
        emptyMessage={billsEmptyMessage}
        valuesVisible={valuesVisible}
        onSeeAll={() => open('recurring')}
        onPressBill={openBill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  // flex: 0 anula o flex: 1 do MediumCard, para a altura seguir o conteúdo
  featured: { flex: 0 },
  salaryCard: { paddingVertical: 24 },
  wide: { flex: 5, minHeight: 156 },
  narrow: { flex: 4, minHeight: 156 },
  bar: { flexDirection: 'row', gap: 3 },
  segment: { height: 4, borderRadius: 2 },
  change: { fontFamily: fonts.medium, fontSize: 13 },
  total: { fontFamily: fonts.medium, fontSize: 18, color: colors.finances.light },
  cardSalaryValue: { fontFamily: fonts.medium, fontSize: 30, lineHeight: 34, color: colors.white },
  cardValueAlignment: { alignSelf: 'center' },
  count: { fontFamily: fonts.medium, fontSize: 30, lineHeight: 34, color: colors.white },
  featuredCount: { fontFamily: fonts.medium, fontSize: 44, lineHeight: 50, color: colors.white },
  maskRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  retry: { alignSelf: 'flex-start', paddingVertical: 4 },
  retryText: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 13 },
  pressed: { opacity: 0.6 },
});
