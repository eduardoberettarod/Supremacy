import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import { TransactionIcon, originLabel, typeColor } from '@/components/Transactions/TransactionRow';
import OptionsMenu from '@/components/Wishlist/OptionsMenu';
import type { MenuOption } from '@/components/Wishlist/OptionsMenu';
import { Button, StateView } from '@/components/Wishlist/ui';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';
import { useTransactions } from '@/hooks/useTransactions';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { dateLabel } from '@/utils/recurrence';
import { signedAmount } from '@/utils/transactionsDisplay';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

export default function TransactionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, loaded, loading, error, remove, reload } = useTransactions();
  const { categories } = useCategories();
  const { expenses } = useRecurringExpenses();
  const [busy, setBusy] = useState(false);

  const transaction = transactions.find((current) => current.id === id);

  if (!transaction) {
    return (
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader title="Movimentação" />
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Movimentação não encontrada.'}
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      </Scroll>
    );
  }

  const category = categories.find((item) => item.id === transaction.categoryId);
  const recurring = expenses.find((item) => item.id === transaction.recurringExpenseId);
  const manual = transaction.origin === 'manual';

  const confirmDelete = () =>
    dialog.alert(
      `Excluir "${transaction.description}"?`,
      manual
        ? 'Esta ação não pode ser desfeita.'
        : 'Esta movimentação foi gerada automaticamente. Ela será removida do histórico, sem alterar a origem. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await remove(transaction.id);
              dialog.toast('Movimentação excluída', 'delete');
              router.back();
            } catch (e) {
              dialog.toast('Não foi possível concluir', 'error', errorMessage(e));
              setBusy(false);
            }
          },
        },
      ],
    );

  const edit = () => router.push({ pathname: '/screens/finances/transactions/form', params: { id: transaction.id } });

  // Saídas geradas por pagamentos recorrentes ou compras da Wishlist não são editáveis, mas podem ser excluídas.
  const options: MenuOption[] = [
    ...(manual ? [{ label: 'Editar', onPress: edit }] : []),
    { label: 'Excluir', danger: true, onPress: confirmDelete },
  ];

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader
        title={transaction.description}
        right={<OptionsMenu disabled={busy} options={options} />}
      />

      <View style={styles.content}>
        <View style={styles.hero}>
          <TransactionIcon
            transaction={transaction}
            category={category}
            recurringImageUri={recurring?.imageUri ?? null}
            size={72}
          />
          <Text style={[styles.amount, { color: typeColor(transaction.type) }]} numberOfLines={1} adjustsFontSizeToFit>
            {signedAmount(transaction.type)}{formatCurrency(transaction.amount)}
          </Text>
          <Text style={styles.type}>{transaction.type === 'income' ? 'Receita' : 'Despesa'}</Text>
        </View>

        <View style={styles.grid}>
          <Stat label="Tipo" value={transaction.type === 'income' ? 'Receita' : 'Despesa'} />
          <Stat label="Data" value={dateLabel(transaction.date)} />
          <Stat label="Categoria" value={category?.name ?? '—'} />
          <Stat label="Origem" value={originLabel(transaction.origin)} />
          <Stat label="Situação" value="Concluída" />
        </View>

        {transaction.origin === 'recurring' && (
          <>
            <Text style={styles.note}>
              Esta saída foi gerada pelo pagamento de uma despesa recorrente
              {recurring ? ` (${recurring.name})` : ', que já foi excluída'}.
            </Text>
            {recurring && (
              <Button
                label="Ver despesa recorrente"
                variant="secondary"
                onPress={() => router.push({ pathname: '/screens/finances/recurring/[id]', params: { id: recurring.id } })}
              />
            )}
          </>
        )}
        {transaction.origin === 'wishlist' && (
          <Text style={styles.note}>Esta saída foi gerada pela compra de um item da lista de desejos.</Text>
        )}
      </View>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, marginTop: 20 },
  hero: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  amount: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fonts.bold, fontSize: 36 },
  type: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', gap: 4, paddingVertical: 14, paddingRight: 8, borderTopWidth: 1, borderTopColor: colors.surface.border },
  statLabel: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  statValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  note: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
});
