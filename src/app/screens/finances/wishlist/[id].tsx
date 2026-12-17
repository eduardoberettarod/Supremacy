import React, { useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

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

function MenuOption({
  icon,
  label,
  onPress,
  danger = false,
  disabled = false,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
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
      accessibilityLabel={label}
      style={({ pressed }) => [styles.menuOption, (pressed || disabled) && styles.menuOptionDim]}
    >
      <MaterialCommunityIcons name={icon} size={19} color={danger ? colors.red[300] : colors.gray[300]} />
      <Text style={[styles.menuOptionLabel, danger && styles.menuOptionDanger]}>{label}</Text>
    </Pressable>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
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

  return (
    <Scroll>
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
                style={({ pressed }) => [styles.menuButton, pressed && styles.menuOptionDim]}
              >
                <MaterialCommunityIcons name="dots-vertical" size={22} color={colors.white} />
              </Pressable>
              {menuOpen && (
                <View style={styles.menu}>
                  {!purchased && (
                    <MenuOption
                      icon="shopping-outline"
                      label="Comprei"
                      disabled={busy}
                      onPress={() => {
                        setMenuOpen(false);
                        setBuying(true);
                      }}
                    />
                  )}
                  <MenuOption
                    icon="pencil-outline"
                    label="Editar"
                    disabled={busy}
                    onPress={() => {
                      setMenuOpen(false);
                      router.push({ pathname: '/screens/finances/wishlist/form', params: { id: item.id } });
                    }}
                  />
                  <MenuOption
                    icon="trash-can-outline"
                    label="Excluir"
                    danger
                    disabled={busy}
                    onPress={() => {
                      setMenuOpen(false);
                      confirmDelete();
                    }}
                  />
                </View>
              )}
            </View>
          ) : undefined
        }
      />

      <View style={styles.content}>
        <WishImage uri={item.imageUri} style={styles.image} iconSize={48} />
        {!!item.description && <Text style={styles.description}>{item.description}</Text>}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{purchased ? 'Compra concluída' : 'Já economizado'}</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(purchased ? item.price : item.saved)}
          </Text>
          {purchased ? (
            !!item.purchasedAt && (
              <Text style={styles.note}>Comprado em {new Date(item.purchasedAt).toLocaleDateString('pt-BR')}</Text>
            )
          ) : (
            <>
              <ProgressBar progress={progress} color={colors.finances.medium} />
              <Text style={styles.note}>{percentLabel(progress)} de {formatCurrency(item.price)}</Text>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Line label="Preço desejado" value={formatCurrency(item.price)} />
          <Line
            label="Prazo de compra"
            value={item.targetDate ? dateLabel(item.targetDate) : item.targetMonths ? monthsLabel(item.targetMonths) : 'Não definido'}
          />
          {!purchased && (
            <>
              <Line label="Valor restante" value={formatCurrency(Math.max(item.price - item.saved, 0))} />
              {plan && schedule && (
                <>
                  <Line label="Meses até a compra" value={schedule.overdue ? 'Prazo vencido' : monthsLabel(schedule.months)} />
                  <Line label="Guardar por mês" value={formatCurrency(plan.monthlySaving)} />
                  {plan.incomePercent !== null && (
                    <Line label="Da sua renda mensal" value={formatPercent(plan.incomePercent)} />
                  )}
                </>
              )}
            </>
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
          <PurchasePanel
            price={item.price}
            busy={busy}
            onCancel={() => setBuying(false)}
            onConfirm={async (input) => {
              if (await run(() => purchase(item, input))) setBuying(false);
            }}
          />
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
  big: { color: colors.white, fontFamily: fonts.bold, fontSize: 34 },
  note: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  warning: { color: colors.orange[300], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  lineLabel: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14 },
  lineValue: { flexShrink: 1, color: colors.white, fontFamily: fonts.semibold, fontSize: 14, textAlign: 'right' },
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
    top: 46,
    right: 0,
    width: 176,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.raised,
    zIndex: 11,
    elevation: 12,
  },
  menuOption: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  menuOptionDim: { opacity: 0.6 },
  menuOptionLabel: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  menuOptionDanger: { color: colors.red[300] },
});
