import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { styles as ui } from './style';

export type Bar = { key: string; label: string; value: number; text: string };

// Barras simples; a última (hoje) fica destacada. `compact` oculta os textos (30 dias).
export default function Bars({ items, compact }: { items: Bar[]; compact?: boolean }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <View style={[ui.card, local.chart, { gap: compact ? 2 : 6 }]}>
      {items.map((item, index) => (
        <View key={item.key} style={local.column} accessible accessibilityLabel={`${item.key}: ${item.text}`}>
          {!compact && <Text style={local.text} numberOfLines={1} adjustsFontSizeToFit>{item.text}</Text>}
          <View style={[local.bar, { height: Math.max(3, (item.value / max) * 96), backgroundColor: index === items.length - 1 ? colors.health.medium : colors.surface.borderStrong }]} />
          {!compact && <Text style={local.text}>{item.label}</Text>}
        </View>
      ))}
    </View>
  );
}

const local = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  bar: { width: '100%', borderRadius: 6 },
  text: { color: colors.gray[400], fontSize: 11 },
});
