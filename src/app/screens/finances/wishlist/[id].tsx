import React, { ComponentRef, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ProgressBar from '@/components/ProgressBar';
import Scroll from '@/components/Scroll';
import MoneyInput from '@/components/Wishlist/MoneyInput';
import PurchasePanel from '@/components/Wishlist/PurchasePanel';
import WishImage from '@/components/Wishlist/WishImage';
import { Button, StateView } from '@/components/Wishlist/ui';
import { useMonthlyIncome } from '@/hooks/useMonthlyIncome';
import { useWishlist } from '@/hooks/useWishlist';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber, formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { formatPercent } from '@/utils/wishlistFormat';
import { buildWishlistPlan, monthsUntil, percentLabel, savingsProgress } from '@/utils/wishlistPlan';

const dateLabel = (key: string) => key.split('-').reverse().join('/');
const monthsLabel = (months: number) => `${months} ${months === 1 ? 'mês' : 'meses'}`;

// Mesma linguagem do dropdown de módulos: só texto, fundo escuro no toque.
function MenuOption({
  label,
  onPress,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.menuOption, pressed && styles.menuOptionPressed, disabled && styles.dim]}
    >
      <Text style={[styles.menuOptionLabel, danger && styles.menuOptionDanger]}>{label}</Text>
    </Pressable>
  );
}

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
  const [draft, setDraft] = useState<string | null>(null); // null = campo fechado
  const [busy, setBusy] = useState(false);
  const [buying, setBuying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const item = items.find((current) => current.id === id);

  if (!item) {
    return (
      <Scroll>
        <FinanceScreenHeader title="Desejo" />
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Desejo não encontrado.'}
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
      Alert.alert('Não foi possível concluir', errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = async () => {
    Keyboard.dismiss();
    if (await run(() => updateSaved(item.id, centsToNumber(draft ?? '')))) setDraft(null);
  };

  const confirmDelete = () =>
    Alert.alert(`Excluir "${item.name}"?`, purchased ? 'A despesa da compra continua no Financeiro.' : 'Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await remove(item.id);
            router.back();
          }),
      },
    ]);

  // O painel de compra é o último bloco: rola até o fim quando ele aparece ou cresce.
  const revealPanel = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

  return (
    <Scroll scrollRef={scrollRef}>
      <FinanceScreenHeader
        title={item.name}
        subtitle={item.category || undefined}
        right={
          draft === null && !buying ? (
            <View style={styles.menuAnchor}>
              <Pressable
                onPress={() => setMenuOpen((open) => !open)}
                accessibilityRole="button"
                accessibilityLabel="Mais opções"
                accessibilityState={{ expanded: menuOpen }}
                hitSlop={8}
                style={({ pressed }) => [styles.menuButton, pressed && styles.dim]}
              >
                <MaterialCommunityIcons name="dots-vertical" size={22} color={colors.white} />
              </Pressable>
              {menuOpen && (
                <Animated.View entering={FadeInUp.duration(180)} exiting={FadeOutUp.duration(120)} style={styles.menu}>
                  {!purchased && (
                    <MenuOption
                      label="Já comprei"
                      disabled={busy}
                      onPress={() => {
                        setMenuOpen(false);
                        setBuying(true);
                      }}
                    />
                  )}
                  <MenuOption
                    label="Editar"
                    disabled={busy}
                    onPress={() => {
                      setMenuOpen(false);
                      router.push({ pathname: '/screens/finances/wishlist/form', params: { id: item.id } });
                    }}
                  />
                  <View style={styles.menuDivider} />
                  <MenuOption
                    label="Excluir"
                    danger
                    disabled={busy}
                    onPress={() => {
                      setMenuOpen(false);
                      confirmDelete();
                    }}
                  />
                </Animated.View>
              )}
            </View>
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
          <Stat label="Preço desejado" value={formatCurrency(item.price)} />
          {!purchased && <Stat label="Falta" value={formatCurrency(Math.max(item.price - item.saved, 0))} />}
          <Stat
            label="Data da compra"
            value={item.targetDate ? dateLabel(item.targetDate) : item.targetMonths ? monthsLabel(item.targetMonths) : 'Não definida'}
          />
          {!purchased && schedule && (
            <Stat label="Tempo restante" value={schedule.overdue ? 'Prazo vencido' : monthsLabel(schedule.months)} />
          )}
        </View>

        {!purchased && (
          <>
            {!plan && <Text style={styles.note}>Defina preço e prazo em "Editar desejo" para ver o planejamento.</Text>}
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
                if (await run(() => purchase(item, input))) setBuying(false);
              }}
            />
          </View>
        ) : (
          <>
            {!purchased && (
              <Button
                label="Atualizar economia"
                onPress={() => setDraft(item.saved ? String(Math.round(item.saved * 100)) : '')}
                disabled={busy}
              />
            )}
          </>
        )}

        {/* toque fora fecha o menu */}
        {menuOpen && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityLabel="Fechar menu"
          />
        )}
      </View>
    </Scroll>
  );
}

const styles = StyleSheet.create({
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
  menuAnchor: { position: 'relative', zIndex: 10, elevation: 10 },
  menuButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  menu: {
    position: 'absolute',
    top: 48,
    right: 0,
    width: 168,
    gap: 4,
    padding: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.gray[800],
    backgroundColor: colors.gray[900],
    zIndex: 11,
    elevation: 12,
  },
  menuOption: { height: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14 },
  menuOptionPressed: { backgroundColor: colors.black },
  menuDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14, backgroundColor: colors.gray[800] },
  dim: { opacity: 0.6 },
  menuOptionLabel: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  menuOptionDanger: { color: colors.red[300] },
});
