import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import { toneColor } from '@/components/Recurring/ExpenseCard';
import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import Scroll from '@/components/Scroll';
import OptionsMenu from '@/components/Wishlist/OptionsMenu';
import type { MenuOption } from '@/components/Wishlist/OptionsMenu';
import { Button, StateView } from '@/components/Wishlist/ui';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';
import { paymentMethodLabel } from '@/services/recurringExpensesService';
import type { StatusAction } from '@/services/recurringExpensesService';
import { sortPayments } from '@/services/recurringPaymentsStorage';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { localDateKey } from '@/utils/localDate';
import { FREQUENCY_LABELS, averageLastThreeMonths, dateLabel, recurrenceStatus, scheduleSummary } from '@/utils/recurrence';
import { expenseSituation } from '@/utils/recurringDisplay';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

export default function RecurringDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { expenses, payments, loaded, loading, error, pay, changeStatus, remove, reload } = useRecurringExpenses();
  const { categories } = useCategories();
  const [busy, setBusy] = useState(false);

  const expense = expenses.find((current) => current.id === id);
  const history = useMemo(() => sortPayments(payments[id ?? ''] ?? []), [payments, id]);

  if (!expense) {
    return (
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader title="Despesa recorrente" />
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Despesa não encontrada.'}
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      </Scroll>
    );
  }

  const category = categories.find((item) => item.id === expense.categoryId);
  const status = recurrenceStatus(expense);
  const todayKey = localDateKey(new Date());
  const situation = expenseSituation(expense, history, todayKey);
  const average = averageLastThreeMonths(history);
  const recentCount = history.filter((payment) => averageLastThreeMonths([payment]) !== null).length;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      return true;
    } catch (e) {
      dialog.toast('Não foi possível concluir', 'error', errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const confirmPay = () =>
    dialog.alert(
      'Marcar como pago?',
      `${expense.name} · ${formatCurrency(expense.amount)}\nVencimento: ${dateLabel(expense.nextDueDate)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar pagamento',
          onPress: () =>
            void run(async () => {
              const result = await pay(expense, category?.name ?? null);
              if (result.alreadyProcessed) dialog.alert('Já registrado', 'Este vencimento já tinha sido marcado como pago.');
              else if (result.transactionFailed) {
                dialog.alert('Pagamento registrado', 'O pagamento foi salvo. A saída aparecerá em Movimentações na próxima vez que você abrir a página.');
              } else if (result.historyFailed) {
                dialog.alert('Pagamento registrado', 'O pagamento foi salvo. O histórico deste aparelho será atualizado automaticamente na próxima vez que você abrir a tela.');
              } else dialog.toast('Pagamento registrado');
            }),
        },
      ],
    );

  const confirmStatus = (action: StatusAction) => {
    const texts: Record<StatusAction, { title: string; body: string; confirm: string }> = {
      pause: { title: 'Pausar recorrência?', body: 'Os vencimentos deixam de aparecer até você retomar.', confirm: 'Pausar' },
      end: { title: 'Encerrar recorrência?', body: 'A despesa deixa de gerar vencimentos. O histórico é mantido.', confirm: 'Encerrar' },
      resume: { title: 'Retomar recorrência?', body: 'O próximo vencimento será o primeiro a partir de hoje.', confirm: 'Retomar' },
    };
    const text = texts[action];
    dialog.alert(text.title, text.body, [
      { text: 'Cancelar', style: 'cancel' },
      { text: text.confirm, onPress: () => void run(async () => {
        await changeStatus(expense, action);
        dialog.toast('Situação atualizada');
      }) },
    ]);
  };

  const doDelete = (keepHistory: boolean) =>
    void run(async () => {
      await remove(expense.id, keepHistory);
      dialog.toast('Despesa excluída', 'delete');
      router.back();
    });

  // O histórico local só é apagado se a pessoa escolher isso explicitamente.
  const confirmDelete = () =>
    dialog.alert(
      `Excluir "${expense.name}"?`,
      history.length > 0
        ? `Há ${history.length} ${history.length === 1 ? 'pagamento' : 'pagamentos'} no histórico deste aparelho. Movimentações financeiras já realizadas não são apagadas.`
        : 'Movimentações financeiras já realizadas não são apagadas.',
      history.length > 0
        ? [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Excluir e manter histórico', onPress: () => doDelete(true) },
            { text: 'Excluir e apagar histórico', style: 'destructive', onPress: () => doDelete(false) },
          ]
        : [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Excluir', style: 'destructive', onPress: () => doDelete(true) },
          ],
    );

  const options: MenuOption[] = [
    { label: 'Editar', onPress: () => router.push({ pathname: '/screens/finances/recurring/form', params: { id: expense.id } }) },
    ...(status === 'active'
      ? [
          { label: 'Pausar', onPress: () => confirmStatus('pause') },
          { label: 'Encerrar', onPress: () => confirmStatus('end') },
        ]
      : [{ label: 'Retomar', onPress: () => confirmStatus('resume') }]),
    { label: 'Excluir', danger: true, onPress: confirmDelete },
  ];

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader title={expense.name} right={<OptionsMenu disabled={busy} options={options} />} />

      <View style={styles.content}>
        <View style={styles.hero}>
          <ExpenseIcon uri={expense.imageUri} category={category} size={64} />
          <View style={styles.heroText}>
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(expense.amount)}</Text>
            <Text style={[styles.situation, { color: toneColor[situation.tone] }]}>{situation.label}</Text>
          </View>
        </View>

        {status === 'active' && (
          <View style={styles.dueBox}>
            <View>
              <Text style={styles.statLabel}>Próximo vencimento</Text>
              <Text style={styles.dueDate}>{dateLabel(expense.nextDueDate)}</Text>
            </View>
          </View>
        )}

        <View style={styles.grid}>
          <Stat label="Frequência" value={`${FREQUENCY_LABELS[expense.frequency]} · ${scheduleSummary(expense.startDate, expense.frequency)}`} />
          <Stat label="Categoria" value={category?.name ?? '—'} />
          <Stat label="Forma de pagamento" value={paymentMethodLabel(expense.paymentMethod)} />
          <Stat
            label="Média dos últimos 3 meses"
            value={average === null ? 'Sem pagamentos no período' : `${formatCurrency(average)} (${recentCount} ${recentCount === 1 ? 'pagamento' : 'pagamentos'})`}
          />
        </View>

        {status === 'active' ? (
          <Button label="Marcar como pago" onPress={confirmPay} busy={busy} />
        ) : (
          <Text style={styles.note}>
            {status === 'paused' ? 'Recorrência pausada. Retome no menu para voltar a receber vencimentos.' : 'Recorrência encerrada.'}
          </Text>
        )}

        <View style={styles.history}>
          <View style={styles.historyHeader}>
            <Text style={styles.section}>Histórico de pagamentos</Text>
            <Text style={styles.count}>{history.length}</Text>
          </View>
          {history.length === 0 ? (
            <Text style={styles.note}>Nenhum pagamento registrado neste aparelho.</Text>
          ) : (
            history.map((payment) => (
              <View key={payment.id} style={styles.payment}>
                <View style={styles.paymentText}>
                  <Text style={styles.paymentDate}>Pago em {new Date(payment.paidAt).toLocaleDateString('pt-BR')}</Text>
                  <Text style={styles.statLabel}>Vencimento {dateLabel(payment.dueDate)}</Text>
                </View>
                <Text style={styles.paymentAmount}>{formatCurrency(payment.amount)}</Text>
              </View>
            ))
          )}
        </View>
      </View>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, marginTop: 20 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroText: { flex: 1, gap: 4 },
  amount: { color: colors.white, fontFamily: fonts.bold, fontSize: 32 },
  situation: { fontFamily: fonts.medium, fontSize: 13 },
  dueBox: { padding: 16, borderRadius: 20, backgroundColor: colors.onyx },
  dueDate: { color: colors.white, fontFamily: fonts.bold, fontSize: 22, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', gap: 4, paddingVertical: 14, paddingRight: 8, borderTopWidth: 1, borderTopColor: colors.surface.border },
  statLabel: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  statValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  note: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  history: { gap: 4 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  section: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  count: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  payment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surface.border,
  },
  paymentText: { flex: 1, gap: 2 },
  paymentDate: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  paymentAmount: { color: colors.gray[300], fontFamily: fonts.semibold, fontSize: 14 },
});
