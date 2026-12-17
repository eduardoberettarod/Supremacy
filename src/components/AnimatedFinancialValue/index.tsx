import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';

type Props = {
  value: string;
  visible: boolean;
  style: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  align?: 'left' | 'right';
  maskIconSize?: number;
};

export default function AnimatedFinancialValue({
  value,
  visible,
  style,
  containerStyle,
  align = 'left',
  maskIconSize,
}: Props) {
  const fontSize = StyleSheet.flatten(style)?.fontSize;
  const resolvedFontSize = typeof fontSize === 'number' ? fontSize : 14;
  const lineHeight = StyleSheet.flatten(style)?.lineHeight;
  const slotHeight = typeof lineHeight === 'number' ? lineHeight : resolvedFontSize * 1.3;
  const iconSize = maskIconSize ?? Math.max(6, Math.round(resolvedFontSize * 0.4));
  const textColor = StyleSheet.flatten(style)?.color;
  const iconColor = typeof textColor === 'string' ? textColor : colors.white;
  const digits = value.match(/\d/g) ?? [];
  const prefix = value.match(/^\D*/)?.[0] ?? '';
  const suffix = value.match(/\D*$/)?.[0] ?? '';

  return (
    <View
      accessible
      accessibilityLabel={visible ? value : 'Valor oculto'}
      style={[styles.container, containerStyle]}
    >
      <Text
        accessible={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[style, styles.measure]}
      >
        {value}
      </Text>

      <View
        pointerEvents="none"
        style={[styles.display, align === 'right' && styles.alignRight]}
      >
        {visible ? (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[style, align === 'right' && styles.rightText]}
          >
            {value}
          </Text>
        ) : (
          <>
            <Text style={style}>{prefix}</Text>
            <View style={[styles.dots, { height: slotHeight }]}>
              {digits.map((_, index) => (
                <View key={`mask-${index}`} style={styles.dotSlot}>
                  <MaterialCommunityIcons
                    name="circle"
                    size={iconSize}
                    color={iconColor}
                    style={{ transform: [{ translateY: -resolvedFontSize * 0.05 }] }}
                  />
                </View>
              ))}
            </View>
            <Text style={style}>{suffix}</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative', flexShrink: 1, alignSelf: 'flex-start' },
  measure: { opacity: 0 },
  display: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  alignRight: { justifyContent: 'flex-end' },
  rightText: { width: '100%', textAlign: 'right' },
  dots: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  dotSlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
