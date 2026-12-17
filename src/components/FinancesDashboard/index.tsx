import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, router } from 'expo-router';

import FinanceCard from '@/components/FinanceCard';
import AnimatedFinancialValue from '@/components/AnimatedFinancialValue';
import UpcomingBills from '@/components/UpcomingBills';
import { useCategories } from '@/hooks/useCategories';
import { useSalary } from '@/hooks/useSalary';
import { useWishlist } from '@/hooks/useWishlist';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { useFxQuotes } from '@/hooks/useMarketData';
import { deltaColor } from '@/components/Market/ui';
import { formatBRL, formatPercent } from '@/utils/marketFormat';

type Feature = 'transactions' | 'recurring' | 'wishlist' | 'market' | 'categories';

// CONECTAR NAVEGAÇÃO AQUI: as páginas ainda não existem. Ao criar cada uma,
// troque o null pela rota (ex.: '/screens/finances/categories').
const ROUTES: Record<Feature, Href | null> = {
  transactions: null,
  recurring: null,
  wishlist: '/screens/finances/wishlist',
  market: '/screens/finances/market',
  categories: '/screens/finances/categories',
};

const open = (feature: Feature) => {
  const route = ROUTES[feature];
  if (route) router.push(route);
};

// CONECTAR A CONTA AQUI quando existir a página de detalhe, por exemplo:
// (id) => ({ pathname: '/screens/finances/bill/[id]', params: { id } })
const BILL_ROUTE = null as ((billId: string) => Href) | null;

const openBill = (billId: string) => {
  if (BILL_ROUTE) router.push(BILL_ROUTE(billId));
};

// Dados fictícios, apenas para visualização
const MOCK = {
  transactions: { income: 5, expense: 19 },
  recurring: { total: 6, pending: 2 },
};

// Barra dividida em duas partes proporcionais
function SplitBar({ first, second }: { first: number; second: number }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.segment, { flex: first, backgroundColor: colors.finances.light }]} />
      <View style={[styles.segment, { flex: second, backgroundColor: colors.finances.dark }]} />
    </View>
  );
}

export default function FinancesDashboard({ valuesVisible }: { valuesVisible: boolean }) {
  const { transactions, recurring } = MOCK;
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

  return (
    <View style={styles.grid}>
      <FinanceCard
        featured
        style={styles.featured}
        title="Movimentações"
        icon="swap-vertical"
        value={String(transactions.income + transactions.expense)}
        unit="este mês"
        caption={`${transactions.income} entradas · ${transactions.expense} saídas`}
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
          value={String(recurring.total)}
          unit="contas"
          caption={`${recurring.pending} pendentes`}
          onPress={() => open('recurring')}
        >
          {/* um traço por conta; os apagados estão pendentes */}
          <View style={styles.bar}>
            {Array.from({ length: recurring.total }, (_, i) => (
              <View
                key={i}
                style={[styles.segment, {
                  flex: 1,
                  backgroundColor: i < recurring.total - recurring.pending
                    ? colors.finances.medium
                    : colors.surface.raised,
                }]}
              />
            ))}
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
                : String(financialCategories.length)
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
          value={wishlist.loaded ? String(activeWishes.length) : wishlist.error ? '—' : '...'}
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
  retry: { alignSelf: 'flex-start', paddingVertical: 4 },
  retryText: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 13 },
  pressed: { opacity: 0.6 },
});
