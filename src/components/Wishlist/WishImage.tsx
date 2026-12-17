import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';

type Props = { uri: string | null; style?: StyleProp<ViewStyle>; iconSize?: number };

// Foto local do produto; sem arquivo (ou ilegível) mostra um ícone de imagem.
export default function WishImage({ uri, style, iconSize = 32 }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const photo = uri && !failed ? uri : null;

  return (
    <View style={[styles.box, style]}>
      {photo ? (
        <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" onError={() => setFailed(true)} />
      ) : (
        <MaterialCommunityIcons name="image-outline" size={iconSize} color={colors.gray[700]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised },
  // absoluto: preenche também quando a altura vem do card ao lado
  photo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
