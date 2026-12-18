import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { iconGlyph, withAlpha } from '@/constants/categoryOptions';
import type { FinancialCategory } from '@/services/categoriesService';
import { colors } from '@/theme/colors';

type Props = { uri: string | null; category?: FinancialCategory; size?: number; round?: boolean };

// Logo personalizado (arquivo local) quando existe; senão o ícone e a cor da categoria.
// round: círculo perfeito (usado na listagem); sem ele mantém os cantos arredondados de antes.
export default function ExpenseIcon({ uri, category, size = 44, round = false }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const photo = uri && !failed ? uri : null;
  const tint = category?.color ?? colors.finances.light;
  const radius = round ? size / 2 : Math.round(size * 0.32);

  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, borderRadius: radius, backgroundColor: photo ? colors.surface.raised : withAlpha(tint, 0.14) },
      ]}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" onError={() => setFailed(true)} />
      ) : (
        <MaterialCommunityIcons name={iconGlyph(category?.iconKey ?? 'other')} size={Math.round(size * 0.5)} color={tint} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' } });
