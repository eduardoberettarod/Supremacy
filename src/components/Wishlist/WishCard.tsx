import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ProgressBar from '@/components/ProgressBar';
import WishImage from '@/components/Wishlist/WishImage';
import type { WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatCurrency } from '@/utils/currency';
import { percentLabel, savingsProgress } from '@/utils/wishlistPlan';

type Props = {
  item: WishlistItem;
  featured?: boolean; // destaque: o desejo mais perto da meta
  onPress: () => void;
};

// Card compacto: foto, nome, preço e progresso. Os demais dados ficam na página do desejo.
export default function WishCard({ item, featured = false, onPress }: Props) {
  const purchased = item.status === 'purchased';
  const progress = savingsProgress(item.saved, item.price);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${purchased ? ', comprado' : ''}`}
      style={({ pressed }) => [styles.card, featured && styles.featured, pressed && styles.pressed]}
    >
      <WishImage uri={item.imageUri} iconSize={24} style={[styles.image, purchased && styles.faded]} />

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <View style={styles.row}>
          <Text style={styles.price}>{formatCurrency(item.price)}</Text>
          <Text style={purchased ? styles.purchased : styles.percent}>
            {purchased ? 'Comprado' : percentLabel(progress)}
          </Text>
        </View>
        {!purchased && <ProgressBar progress={progress} color={colors.finances.medium} />}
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
  featured: { borderColor: colors.finances.dark },
  image: { width: 60, height: 60, borderRadius: 12 },
  faded: { opacity: 0.4 },
  body: { flex: 1, gap: 6 },
  name: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  price: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  percent: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  purchased: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 12 },
  pressed: { opacity: 0.8 },
});
