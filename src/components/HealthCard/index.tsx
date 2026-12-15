import React from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import ProgressBar from '@/components/ProgressBar';
import { colors } from '@/theme/colors';
import { styles } from './style';

type Props = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  value: string;
  unit?: string;
  caption: string;
  captionStyle?: StyleProp<TextStyle>;
  progress?: number; // 0–1; sem valor, o card não mostra barra
  onPress?: () => void;
};

// Moldura comum dos cards de saúde: título, valor principal, uma linha de apoio
// e, só quando faz sentido, uma única barra de progresso.
export default function HealthCard({ icon, title, value, unit, caption, captionStyle, progress, onPress }: Props) {
  return (
    <MediumCard onPress={onPress}>
      <View style={styles.header}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.health.light} />
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
      </View>

      <View style={styles.valueRow}>
        <Text style={styles.value} numberOfLines={1}>{value}</Text>
        {unit && <Text style={styles.unit}>{unit}</Text>}
      </View>
      <Text style={[styles.caption, captionStyle]}>{caption}</Text>

      {progress !== undefined && <ProgressBar progress={progress} style={styles.progress} />}
    </MediumCard>
  );
}
