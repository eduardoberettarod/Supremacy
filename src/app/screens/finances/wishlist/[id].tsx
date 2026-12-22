import React, { ComponentRef, useRef, useState } from 'react';
import { Keyboard, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { dialog } from '@/components/Dialog';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ProgressBar from '@/components/ProgressBar';
import Scroll from '@/components/Scroll';
import BuyButton from '@/components/Wishlist/BuyButton';
import MoneyInput from '@/components/Wishlist/MoneyInput';
import OptionsMenu from '@/components/Wishlist/OptionsMenu';
import PurchasePanel from '@/components/Wishlist/PurchasePanel';
import SwipeToConfirm from '@/components/Wishlist/SwipeToConfirm';
import WishImage from '@/components/Wishlist/WishImage';
import { Button, StateView } from '@/components/Wishlist/ui';
import { useMonthlyIncome } from '@/hooks/useMonthlyIncome';
import { useWishlist } from '@/hooks/useWishlist';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber, formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { normalizePurchaseUrl } from '@/utils/purchaseLink';
import { formatPercent } from '@/utils/wishlistFormat';
import { buildWishlistPlan, monthsUntil, percentLabel, savingsProgress } from '@/utils/wishlistPlan';

const dateLabel = (key: string) => key.split('-').reverse().join('/');
const monthsLabel = (months: number) => `${months} ${months === 1 ? 'mês' : 'meses'}`;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

export default function WishDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, loaded, loading, error, updateSaved, purchase, remove, reload } = useWishlist();
  const income = useMonthlyIncome();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<string | null>(null); // null = campo fechado
  const [busy, setBusy] = useState(false);
  const [buying, setBuying] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const item = items.find((current) => current.id === id);

  if (!item) {
    return (
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader title="Meta" />
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Meta não encontrada.'}
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      </Scroll>
    );
  }

  const purchased = item.status === 'purchased';
  const progress = savingsProgress(item.saved, item.price);
  const schedule = item.targetDate
    ? monthsUntil(item.targetDate)
    : item.targetMonths
      ? { months: item.targetMonths, overdue: false }
      : null;
  const plan =
    schedule && item.price > 0
      ? buildWishlistPlan({ price: item.price, saved: item.saved, months: schedule.months, monthlyIncome: income.income })
      : null;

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

  const saveDraft = async () => {
    Keyboard.dismiss();
    if (await run(() => updateSaved(item.id, centsToNumber(draft ?? '')))) {
      setDraft(null);
      dialog.toast('Valor atualizado');
    }
  };

  const confirmDelete = () =>
    dialog.alert(`Excluir "${item.name}"?`, purchased ? 'A despesa da compra continua no Financeiro.' : 'Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await remove(item.id);
            dialog.toast('Meta excluída', 'delete');
            router.back();
          }),
      },
    ]);

  const confirmOpenPurchaseLink = () => {
    const url = normalizePurchaseUrl(item.purchaseLocation);
    if (!url) {
      dialog.toast('Link inválido', 'error', 'Edite a meta e informe um endereço web válido.');
      return;
    }

    dialog.alert('Abrir link?', 'Deseja abrir este endereço fora do app?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Abrir',
        onPress: () => {
          void Linking.openURL(url).catch((e: unknown) =>
            dialog.toast('Não foi possível abrir o link', 'error', errorMessage(e)),
          );
        },
      },
    ]);
  };

  // O painel de compra é o último bloco: rola até o fim quando ele aparece ou cresce.
  const revealPanel = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

  const showActions = draft === null && !buying;
  const showFooter = showActions && !purchased; // desejo já comprado não tem barra de ações
  const startUpdate = () => setDraft(item.saved ? String(Math.round(item.saved * 100)) : '');

  return (
    <View style={styles.screen}>
    <Scroll moduleGradient="finances" scrollRef={scrollRef} style={showFooter ? styles.withFooter : undefined}>
      <FinanceScreenHeader
        title={item.name}
        subtitle={item.category || undefined}
        right={
          showActions ? (
            <OptionsMenu
              disabled={busy}
              options={[
                {
                  label: 'Editar',
                  onPress: () => router.push({ pathname: '/screens/finances/wishlist/form', params: { id: item.id } }),
                },
                { label: 'Excluir', danger: true, onPress: confirmDelete },
              ]}
            />
          ) : undefined
        }
      />

      <View style={styles.content}>
        <WishImage uri={item.imageUri} style={styles.image} iconSize={48} />
        {!!item.description && <Text style={styles.description}>{item.description}</Text>}

        <View style={styles.summary}>
          <Text style={styles.statLabel}>{purchased ? 'Compra concluída' : 'Já economizado'}</Text>
          <View style={styles.amountRow}>
            <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(purchased ? item.price : item.saved)}
            </Text>
            {!purchased && <Text style={styles.percent}>{percentLabel(progress)}</Text>}
          </View>
          {!purchased && <ProgressBar progress={progress} color={colors.finances.medium} />}
          {purchased && !!item.purchasedAt && (
            <Text style={styles.note}>Comprado em {new Date(item.purchasedAt).toLocaleDateString('pt-BR')}</Text>
          )}
        </View>

        {!purchased && plan && (
          <View style={styles.monthly}>
            <View style={styles.monthlyText}>
              <Text style={styles.statLabel}>Guardar por mês</Text>
              {plan.incomePercent !== null && (
                <Text style={styles.note}>{formatPercent(plan.incomePercent)} da sua renda</Text>
              )}
            </View>
            <Text style={styles.monthlyValue}>{formatCurrency(plan.monthlySaving)}</Text>
          </View>
        )}

        <View style={styles.grid}>
          <Stat label="Preço da meta" value={formatCurrency(item.price)} />
          {!purchased && <Stat label="Falta" value={formatCurrency(Math.max(item.price - item.saved, 0))} />}
          <Stat
            label="Data da compra"
            value={item.targetDate ? dateLabel(item.targetDate) : item.targetMonths ? monthsLabel(item.targetMonths) : 'Não definida'}
          />
          {!purchased && schedule && (
            <Stat label="Tempo restante" value={schedule.overdue ? 'Prazo vencido' : monthsLabel(schedule.months)} />
          )}
        </View>

        {!!item.purchaseLocation.trim() && (
          <View style={styles.purchaseLocation}>
            <Text style={styles.statLabel}>Onde comprar</Text>
            {item.purchaseLocationIsLink ? (
              <Pressable
                onPress={confirmOpenPurchaseLink}
                accessibilityRole="link"
                accessibilityLabel={`Abrir link: ${item.purchaseLocation}`}
                style={({ pressed }) => [styles.purchaseLink, pressed && styles.purchaseLinkPressed]}
              >
                <Text style={styles.purchaseLinkText}>{item.purchaseLocation}</Text>
                <MaterialCommunityIcons name="open-in-new" size={16} color={colors.finances.light} />
              </Pressable>
            ) : (
              <Text style={styles.purchaseLocationText}>{item.purchaseLocation}</Text>
            )}
          </View>
        )}

        {!purchased && (
          <>
            {!plan && <Text style={styles.note}>Defina preço e prazo em "Editar meta" para ver o planejamento.</Text>}
            {plan && schedule?.overdue && plan.remaining > 0 && (
              <Text style={styles.warning}>O prazo passou. O valor mensal considera 1 mês; ajuste o prazo se quiser.</Text>
            )}
            {plan?.exceedsIncome && (
              <Text style={styles.warning}>Esta meta não é compatível com a sua renda cadastrada neste prazo.</Text>
            )}
            {income.income !== null && income.loaded ? (
              <Text style={styles.note}>Renda considerada: {formatCurrency(income.income)} por mês.</Text>
            ) : income.error ? (
              <StateView message={income.error} action="Tentar novamente" onAction={income.reload} />
            ) : income.loaded ? (
              <StateView
                message="Cadastre suas receitas para ver quanto da renda esta meta exige."
                action="Cadastrar salário"
                onAction={() => router.push('/screens/finances/salary')}
              />
            ) : null}
          </>
        )}

        {draft !== null ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Total economizado até agora</Text>
            <MoneyInput digits={draft} onChange={setDraft} label="Total economizado" autoFocus />
            <Button label="Salvar economia" onPress={saveDraft} busy={busy} />
            <Button label="Cancelar" variant="secondary" onPress={() => setDraft(null)} disabled={busy} />
          </View>
        ) : buying && !purchased ? (
          <View onLayout={revealPanel}>
            <PurchasePanel
              price={item.price}
              busy={busy}
              onCancel={() => setBuying(false)}
              onConfirm={async (input) => {
                if (await run(() => purchase(item, input))) {
                  setBuying(false);
                  dialog.toast('Compra registrada');
                }
              }}
            />
          </View>
        ) : null}
      </View>
    </Scroll>

    {showFooter && (
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <SwipeToConfirm label="Atualizar economia" icon="piggy-bank-outline" onComplete={startUpdate} disabled={busy} />
        <BuyButton label="Comprei" disabled={busy} onPress={() => setBuying(true)} />
      </View>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  withFooter: { paddingBottom: 96 }, // espaço para a barra de ações fixa
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.black,
  },
  content: { gap: 16, marginTop: 20 },
  image: { width: '100%', aspectRatio: 1, borderRadius: 24 },
  description: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  cardLabel: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  big: { flexShrink: 1, color: colors.white, fontFamily: fonts.bold, fontSize: 36 },
  note: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  warning: { color: colors.orange[300], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  summary: { gap: 8 },
  amountRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  percent: { color: colors.finances.light, fontFamily: fonts.semibold, fontSize: 18, marginBottom: 6 },
  monthly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.onyx,
  },
  monthlyText: { gap: 2 },
  monthlyValue: { color: colors.white, fontFamily: fonts.bold, fontSize: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', gap: 4, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.surface.border },
  statLabel: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  statValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 16, paddingRight: 8 },
  purchaseLocation: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.surface.border },
  purchaseLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  purchaseLinkText: { flexShrink: 1, color: colors.finances.light, fontFamily: fonts.medium, fontSize: 14, textDecorationLine: 'underline' },
  purchaseLocationText: { color: colors.white, fontFamily: fonts.regular, fontSize: 14 },
  purchaseLinkPressed: { opacity: 0.65 },
});
