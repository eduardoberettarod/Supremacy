import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ProgressBar from '@/components/ProgressBar';
import Scroll from '@/components/Scroll';
import CategoryCarousel, { ALL_CATEGORIES } from '@/components/Wishlist/CategoryCarousel';
import WishCard from '@/components/Wishlist/WishCard';
import { StateView } from '@/components/Wishlist/ui';
import { wishCategoryOf } from '@/constants/wishCategories';
import { useWishlist } from '@/hooks/useWishlist';
import type { WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { monthsUntil, savingsProgress } from '@/utils/wishlistPlan';

// Quem tem prazo mais curto aparece primeiro; sem prazo vai para o fim.
const remainingMonths = (item: WishlistItem) =>
  item.targetDate ? monthsUntil(item.targetDate).months : (item.targetMonths ?? Infinity);

const cents = (value: number) => Math.round(value * 100);

export default function WishlistScreen() {
  const router = useRouter();
  const { items, loaded, loading, error, reload } = useWishlist();
  const [category, setCategory] = useState(ALL_CATEGORIES);

  // O resumo considera todas as metas ativas; o filtro de categoria vale só para a lista.
  const active = items.filter((item) => item.status === 'wanted');
  const totalPrice = active.reduce((sum, item) => sum + cents(item.price), 0) / 100;
  const totalSaved = active.reduce((sum, item) => sum + Math.min(cents(item.saved), cents(item.price)), 0) / 100;

  const visible = items.filter((item) => category === ALL_CATEGORIES || wishCategoryOf(item.category) === category);
  const wanted = visible
    .filter((item) => item.status === 'wanted')
    .sort((a, b) => remainingMonths(a) - remainingMonths(b));
  const purchased = visible.filter((item) => item.status === 'purchased');

  const add = () => router.push('/screens/finances/wishlist/form');
  const card = (item: WishlistItem) => (
    <WishCard
      key={item.id}
      item={item}
      onPress={() => router.push({ pathname: '/screens/finances/wishlist/[id]', params: { id: item.id } })}
    />
  );

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader
        title="Metas"
        right={
          <Pressable
            onPress={add}
            accessibilityRole="button"
            accessibilityLabel="Adicionar meta"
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

          {active.length > 0 && (
            <View style={styles.summary}>
              <Text style={styles.summaryLabel}>Total das metas</Text>
              <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(totalPrice)}</Text>
              <ProgressBar progress={totalPrice > 0 ? totalSaved / totalPrice : 0} color={colors.finances.medium} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryNote}>{formatCurrency(totalSaved)} guardados</Text>
                <Text style={styles.summaryNote}>
                  {active.length} {active.length === 1 ? 'meta' : 'metas'}
                </Text>
              </View>
            </View>
          )}

          {items.length === 0 ? (
            <StateView message="Nenhuma meta cadastrada ainda." action="Adicionar meta" onAction={add} />
          ) : (
            <>
              <CategoryCarousel value={category} onChange={setCategory} />

              {visible.length === 0 && <StateView message="Nenhuma meta nesta categoria." />}

              {wanted.length > 0 && (
                <View style={styles.group}>
                  <Text style={styles.section}>Quero comprar</Text>
                  {wanted.map(card)}
                </View>
              )}

              {purchased.length > 0 && (
                <View style={styles.group}>
                  <Text style={styles.section}>Já comprei</Text>
                  {purchased.map(card)}
                </View>
              )}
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
    gap: 10,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  summaryLabel: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  total: { color: colors.white, fontFamily: fonts.bold, fontSize: 32 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  summaryNote: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  group: { gap: 12 },
  section: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
});
