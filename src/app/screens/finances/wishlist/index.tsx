import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import WishCard from '@/components/Wishlist/WishCard';
import { StateView } from '@/components/Wishlist/ui';
import { useWishlist } from '@/hooks/useWishlist';
import type { WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { NEAR_GOAL_RATIO, monthsUntil, savingsProgress } from '@/utils/wishlistPlan';

// Faixas de prazo que organizam a lista (do mais urgente ao mais distante).
const HORIZONS = [
  { title: 'Nos próximos 3 meses', max: 3 },
  { title: 'Em até 1 ano', max: 12 },
  { title: 'Mais adiante', max: Infinity },
];

const remainingMonths = (item: WishlistItem) =>
  item.targetDate ? monthsUntil(item.targetDate).months : (item.targetMonths ?? Infinity);

export default function WishlistScreen() {
  const router = useRouter();
  const { items, loaded, loading, error, reload } = useWishlist();
  const active = items.filter((item) => item.status === 'wanted');
  const purchased = items.filter((item) => item.status === 'purchased');
  const total = active.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
  const near = active.filter((item) => savingsProgress(item.saved, item.price) >= NEAR_GOAL_RATIO).length;

  // Destaque: quem tem o maior progresso (só quando já há algo guardado).
  const featured = active.reduce<WishlistItem | null>((best, item) => {
    const progress = savingsProgress(item.saved, item.price);
    return progress > (best ? savingsProgress(best.saved, best.price) : 0) ? item : best;
  }, null);
  const others = active
    .filter((item) => item.id !== featured?.id)
    .sort((a, b) => remainingMonths(a) - remainingMonths(b));
  const groups = HORIZONS.map((horizon, index) => ({
    title: horizon.title,
    list: others.filter((item) => {
      const months = remainingMonths(item);
      const min = index === 0 ? 0 : HORIZONS[index - 1].max;
      return months > min && months <= horizon.max;
    }),
  }));
  groups.push({ title: 'Comprados', list: purchased });

  const add = () => router.push('/screens/finances/wishlist/form');
  const card = (item: WishlistItem, highlight = false) => (
    <WishCard
      key={item.id}
      item={item}
      featured={highlight}
      onPress={() => router.push({ pathname: '/screens/finances/wishlist/[id]', params: { id: item.id } })}
    />
  );

  return (
    <Scroll>
      <FinanceScreenHeader
        title="Wishlist"
        right={
          <Pressable
            onPress={add}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Adicionar desejo"
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="plus" size={26} color={colors.finances.light} />
          </Pressable>
        }
      />
      <Text style={styles.description}>Seus objetivos de compra em um só lugar.</Text>

      {!loaded ? (
        <StateView loading={loading} message={error ?? undefined} action="Tentar novamente" onAction={reload} />
      ) : (
        <View style={styles.content}>
          {!!error && <StateView message={error} action="Tentar novamente" onAction={reload} />}

          {/* Total em destaque à esquerda, contadores empilhados à direita */}
          <View style={styles.summary}>
            <View style={[styles.stat, styles.totalStat]}>
              <Text style={styles.statLabel}>Valor total dos desejos</Text>
              <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(total)}</Text>
            </View>
            <View style={styles.counters}>
              <View style={[styles.stat, styles.counter]}>
                <Text style={styles.count}>{active.length}</Text>
                <Text style={styles.counterLabel}>Itens cadastrados</Text>
              </View>
              <View style={[styles.stat, styles.counter]}>
                <Text style={[styles.count, near > 0 && styles.highlight]}>{near}</Text>
                <Text style={styles.counterLabel}>Próximos da meta</Text>
              </View>
            </View>
          </View>

          {items.length === 0 && (
            <StateView message="Nenhum desejo cadastrado ainda." action="Adicionar desejo" onAction={add} />
          )}

          {featured && (
            <View style={styles.group}>
              <Text style={styles.section}>Mais perto de conquistar</Text>
              {card(featured, true)}
            </View>
          )}

          {groups.map(
            (group) =>
              group.list.length > 0 && (
                <View key={group.title} style={styles.group}>
                  <Text style={styles.section}>{group.title}</Text>
                  {group.list.map((item) => card(item))}
                </View>
              ),
          )}
        </View>
      )}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  add: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  description: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, marginTop: 14 },
  content: { gap: 24, marginTop: 20 },
  summary: { flexDirection: 'row', gap: 10 },
  stat: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  totalStat: { flex: 3, padding: 16, justifyContent: 'space-between', gap: 16 },
  statLabel: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  total: { color: colors.white, fontFamily: fonts.bold, fontSize: 30 },
  counters: { flex: 2, gap: 10 },
  counter: { paddingHorizontal: 14, paddingVertical: 10 },
  count: { color: colors.white, fontFamily: fonts.semibold, fontSize: 22 },
  counterLabel: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 11 },
  highlight: { color: colors.finances.light },
  group: { gap: 10 },
  section: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
});
