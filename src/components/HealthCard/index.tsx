import React, { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import MediumCard from '@/components/MediumCard';
import { styles as health } from '@/app/screens/health/styles';
import { colors } from '@/theme/colors';
import { styles } from './style';

type Props = {
  title: string;
  value: string;
  unit?: string;
  caption: string;
  captionStyle?: StyleProp<TextStyle>;
  children: ReactNode; // representação visual própria de cada card
  onPress?: () => void;
};

// Moldura comum: mesmo cabeçalho, número grande e legenda do card de Hidratação.
export default function HealthCard({ title, value, unit, caption, captionStyle, children, onPress }: Props) {
  return (
    <MediumCard onPress={onPress}>
      <View style={health.headerCard}>
        <Text style={[health.titleCard, styles.title]} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        <MaterialCommunityIcons name="chevron-right" size={24} color={colors.gray[700]} />
      </View>

      <View style={styles.visual}>{children}</View>

      <View style={styles.footer}>
        <View style={styles.valueRow}>
          <Text style={health.percentage} numberOfLines={1}>{value}</Text>
          {unit && <Text style={styles.unit}>{unit}</Text>}
        </View>
        <Text style={[health.Cardlabel, captionStyle]}>{caption}</Text>
      </View>
    </MediumCard>
  );
}
