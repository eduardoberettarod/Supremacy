import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ProgressBar from '@/components/ProgressBar';
import WishImage from '@/components/Wishlist/WishImage';
import type { WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { monthsUntil, percentLabel, savingsProgress } from '@/utils/wishlistPlan';

type Props = {
  item: WishlistItem;
  featured?: boolean; // destaque: o desejo mais perto da meta
  onPress: () => void;
};

function deadlineLabel(item: WishlistItem) {
  if (!item.targetDate) return null;
  const { months, overdue } = monthsUntil(item.targetDate);
  if (overdue) return 'Prazo vencido';
  return `${months} ${months === 1 ? 'mês' : 'meses'}`;
}

// Card horizontal compacto: foto quadrada centralizada à esquerda, informações à direita.
export default function WishCard({ item, featured = false, onPress }: Props) {
  const purchased = item.status === 'purchased';
  const progress = savingsProgress(item.saved, item.price);
  const deadline = deadlineLabel(item);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${purchased ? ', comprado' : ''}`}
      style={({ pressed }) => [styles.card, featured && styles.featured, pressed && styles.pressed]}
    >
      <WishImage
        uri={item.imageUri}
        style={[featured ? styles.featuredImage : styles.image, purchased && styles.faded]}
      />

      <View style={styles.body}>
        <View>
          <Text style={styles.name} numberOfLines={featured ? 2 : 1}>{item.name}</Text>
          <View style={styles.meta}>
            <Text style={[styles.muted, styles.category]} numberOfLines={1}>{item.category || 'Sem categoria'}</Text>
            {!purchased && deadline && <Text style={styles.muted}>{deadline}</Text>}
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={[styles.price, purchased && styles.purchasedPrice]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(item.price)}
          </Text>
          {purchased ? (
            <Text style={styles.purchased}>Comprado</Text>
          ) : (
            <>
              <ProgressBar progress={progress} color={colors.finances.medium} />
              <Text style={styles.saved} numberOfLines={1}>
                {formatCurrency(item.saved)} guardados ({percentLabel(progress)})
              </Text>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  featured: { padding: 12, borderColor: colors.finances.dark },
  image: { width: 76, height: 76, borderRadius: 12 },
  featuredImage: { width: 104, height: 104, borderRadius: 14 },
  faded: { opacity: 0.4 },
  body: { flex: 1, gap: 6 },
  name: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 2 },
  category: { flexShrink: 1 },
  muted: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  bottom: { gap: 5 },
  price: { color: colors.white, fontFamily: fonts.bold, fontSize: 16 },
  purchasedPrice: { color: colors.gray[400] },
  saved: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 11 },
  purchased: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 12 },
  pressed: { opacity: 0.8 },
});
