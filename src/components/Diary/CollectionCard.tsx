import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import CollectionArt, { type CollectionVariant } from '@/components/Diary/CollectionArt';
import WishImage from '@/components/Wishlist/WishImage';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { PREVIEW_COVERS, type CollectionPreview } from '@/services/diaryService';

type Props = {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  /** Define o aparelho, a cor da luz e a textura do card. */
  variant: CollectionVariant;
  preview: CollectionPreview | undefined;
  failed: boolean;
  onPress: () => void;
};

export default function CollectionCard({ title, icon, variant, preview, failed, onPress }: Props) {
  const total = preview?.total;
  const caption =
    total === undefined ? (failed ? 'Toque para abrir' : 'Carregando…')
    : total === 0 ? 'Nenhum item ainda'
    : total === 1 ? '1 item' : `${total} itens`;

  const [size, setSize] = useState({ width: 0, height: 0 });
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    setSize({ width: layout.width, height: layout.height });

  return (
    <MediumCard onPress={onPress} style={styles.card} accessibilityRole="button" accessibilityLabel={`${title}: ${caption}`}>
      {/* Fundo: fora do fluxo; também mede a área interna do card */}
      <View style={StyleSheet.absoluteFill} onLayout={measure} pointerEvents="none">
        {size.width > 0 && <CollectionArt variant={variant} {...size} />}
      </View>

      <View style={styles.header}>
        <MaterialCommunityIcons name={icon} size={22} color={colors.diary.light} />
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[500]} />
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <Text style={styles.caption}>{caption}</Text>

        {!!preview?.covers.length && (
          <View style={styles.covers}>
            {preview.covers.slice(0, PREVIEW_COVERS).map((item) => (
              <WishImage key={item.id} uri={item.uri} style={styles.cover} iconSize={16} />
            ))}
          </View>
        )}
      </View>
    </MediumCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 0, alignSelf: 'stretch', minHeight: 196, padding: 18 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // texto ancorado embaixo, à esquerda; o aparelho ocupa o lado direito
  content: { marginTop: 'auto', paddingTop: 14, width: '60%' },
  title: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: colors.white },
  caption: { marginTop: 3, fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400] },
  covers: { flexDirection: 'row', gap: 7, marginTop: 12 },
  cover: { width: 40, aspectRatio: 2 / 3, borderRadius: 8, borderWidth: 1, borderColor: colors.surface.borderStrong },
});
