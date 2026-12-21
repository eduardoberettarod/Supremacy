import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import WishImage from '@/components/Wishlist/WishImage';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { PREVIEW_COVERS, type CollectionPreview } from '@/services/diaryService';

type Props = {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  preview: CollectionPreview | undefined;
  failed: boolean;
  onPress: () => void;
};

export default function CollectionCard({ title, icon, preview, failed, onPress }: Props) {
  const total = preview?.total;
  const caption =
    total === undefined ? (failed ? 'Toque para abrir' : 'Carregando…')
    : total === 0 ? 'Nenhum item ainda'
    : total === 1 ? '1 item' : `${total} itens`;

  return (
    <MediumCard onPress={onPress} style={styles.card} accessibilityRole="button" accessibilityLabel={`${title}: ${caption}`}>
      <View style={styles.header}>
        <MaterialCommunityIcons name={icon} size={22} color={colors.diary.light} />
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
      </View>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      <Text style={styles.caption}>{caption}</Text>

      <View style={styles.covers}>
        {Array.from({ length: PREVIEW_COVERS }, (_, index) => {
          const item = preview?.covers[index];
          return item
            ? <WishImage key={item.id} uri={item.uri} style={styles.cover} iconSize={18} />
            : <View key={index} style={[styles.cover, styles.slot]} />;
        })}
      </View>
    </MediumCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // altura de duas linhas: os dois cards ficam alinhados
  title: { marginTop: 10, minHeight: 36, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: colors.white },
  caption: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12, color: colors.gray[400] },
  covers: { flexDirection: 'row', gap: 6, marginTop: 12 },
  cover: { flex: 1, aspectRatio: 2 / 3, borderRadius: 8 },
  slot: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.surface.borderStrong },
});
