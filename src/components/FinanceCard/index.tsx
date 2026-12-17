import React, { ReactNode } from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import { colors } from '@/theme/colors';
import { styles } from './style';

type Props = {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  value: ReactNode;
  unit?: string;
  caption: string;
  featured?: boolean; // card principal: valor maior
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  children?: ReactNode; // elemento gráfico opcional no rodapé
};

// Moldura comum dos cards de finanças, na mesma linguagem do HealthCard
export default function FinanceCard({
  title, icon, value, unit, caption, featured, style, onPress, children,
}: Props) {
  return (
    <MediumCard onPress={onPress} style={[styles.card, style]} accessibilityRole="button">
      <View style={styles.header}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.finances.light} />
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
      </View>

      <View style={styles.valueRow}>
        {typeof value === 'string' ? (
          <Text
            style={[styles.value, featured && styles.featuredValue]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {value}
          </Text>
        ) : value}
        {unit && <Text style={styles.unit}>{unit}</Text>}
      </View>
      <Text style={styles.caption}>{caption}</Text>

      {children && <View style={styles.footer}>{children}</View>}
    </MediumCard>
  );
}
