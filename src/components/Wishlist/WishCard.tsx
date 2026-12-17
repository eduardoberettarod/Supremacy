import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ProgressBar from '@/components/ProgressBar';
import WishImage from '@/components/Wishlist/WishImage';
import type { WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { monthsUntil, percentLabel, savingsProgress } from '@/utils/wishlistPlan';

type Props = { item: WishlistItem; onPress: () => void };

// Prazo em texto curto: "Em 3 meses", "Prazo vencido" ou "Sem prazo".
function deadlineLabel(item: WishlistItem) {
  if (item.targetDate) {
    const { months, overdue } = monthsUntil(item.targetDate);
    return overdue ? 'Prazo vencido' : `Em ${months} ${months === 1 ? 'mês' : 'meses'}`;
  }
  if (item.targetMonths) return `Em ${item.targetMonths} ${item.targetMonths === 1 ? 'mês' : 'meses'}`;
  return 'Sem prazo';
}

// Card enxuto: foto à esquerda; à direita nome, preço (com o prazo ao lado) e progresso.
export default function WishCard({ item, onPress }: Props) {
  const purchased = item.status === 'purchased';
  const progress = savingsProgress(item.saved, item.price);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${purchased ? ', comprado' : ''}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <WishImage uri={item.imageUri} iconSize={24} style={[styles.image, purchased && styles.faded]} />

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>

        <View style={styles.row}>
          <Text style={styles.price} numberOfLines={1}>{formatCurrency(item.price)}</Text>
          <Text style={purchased ? styles.purchased : styles.meta} numberOfLines={1}>
            {purchased ? 'Comprado' : deadlineLabel(item)}
          </Text>
        </View>

        {!purchased && (
          <View style={styles.progressRow}>
            <ProgressBar progress={progress} color={colors.finances.medium} style={styles.bar} />
            <Text style={styles.percent}>{percentLabel(progress)}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  image: { width: 68, height: 68, borderRadius: 14 },
  faded: { opacity: 0.4 },
  body: { flex: 1, gap: 6 },
  name: { color: colors.white, fontFamily: fonts.medium, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  price: { flexShrink: 1, color: colors.gray[300], fontFamily: fonts.regular, fontSize: 14 },
  meta: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  purchased: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 12 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  bar: { flex: 1 },
  percent: { minWidth: 30, textAlign: 'right', color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  pressed: { opacity: 0.8 },
});
