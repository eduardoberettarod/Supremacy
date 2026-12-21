import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import WishImage from '@/components/Wishlist/WishImage';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { PREVIEW_COVERS, type CollectionPreview } from '@/services/diaryService';

type Props = {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  /** Imagem decorativa exibida como fundo, à direita do card. */
  image: ImageSourcePropType;
  preview: CollectionPreview | undefined;
  failed: boolean;
  onPress: () => void;
};

export default function CollectionCard({ title, icon, image, preview, failed, onPress }: Props) {
  const total = preview?.total;
  const caption =
    total === undefined ? (failed ? 'Toque para abrir' : 'Carregando…')
    : total === 0 ? 'Nenhum item ainda'
    : total === 1 ? '1 item' : `${total} itens`;

  return (
    <MediumCard onPress={onPress} style={styles.card} accessibilityRole="button" accessibilityLabel={`${title}: ${caption}`}>
      {/* Fundo: fica fora do fluxo, então não interfere no layout do conteúdo */}
      <Image
        source={image}
        style={styles.background}
        resizeMode="contain"
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      />

      <View style={styles.content}>
        <View style={styles.header}>
          <MaterialCommunityIcons name={icon} size={24} color={colors.diary.light} />
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
        </View>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <Text style={styles.caption}>{caption}</Text>

        <View style={styles.covers}>
          {Array.from({ length: PREVIEW_COVERS }, (_, index) => {
            const item = preview?.covers[index];
            return item
              ? <WishImage key={item.id} uri={item.uri} style={styles.cover} iconSize={16} />
              : <View key={index} style={[styles.cover, styles.slot]} />;
          })}
        </View>
      </View>
    </MediumCard>
  );
}

const styles = StyleSheet.create({
  // linha inteira e levemente maior que o card anterior
  card: { flex: 0, alignSelf: 'stretch', minHeight: 190, padding: 18 },
  background: {
    position: 'absolute',
    right: -34,
    top: -10,
    bottom: -10,
    width: 230,
    height: undefined,
    opacity: 0.6,
  },
  // o conteúdo ocupa só a metade esquerda para não ficar sobre a imagem
  content: { width: '58%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { marginTop: 10, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: colors.white },
  caption: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12, color: colors.gray[400] },
  covers: { flexDirection: 'row', gap: 6, marginTop: 14 },
  cover: { width: 38, aspectRatio: 2 / 3, borderRadius: 8 },
  slot: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.surface.borderStrong },
});
