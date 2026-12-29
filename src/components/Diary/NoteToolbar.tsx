import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { NOTE_COLORS, NOTE_SIZES, type NoteStyle } from '@/services/diaryNoteStyle';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type Props = {
  value: NoteStyle;
  onChange: (patch: Partial<NoteStyle>) => void;
  disabled?: boolean;
};

// só é montada enquanto há texto selecionado
export default function NoteToolbar({ value, onChange, disabled }: Props) {
  const [panel, setPanel] = useState<'size' | 'color' | null>(null);
  const toggle = (next: 'size' | 'color') => setPanel((current) => (current === next ? null : next));

  return (
    <View style={styles.box}>
      {panel === 'size' && (
        <View style={styles.options}>
          {NOTE_SIZES.map((size) => (
            <Pressable
              key={size}
              onPress={() => onChange({ size })}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: size === value.size }}
              style={[styles.sizeOption, size === value.size && styles.active]}
            >
              <Text style={[styles.label, size === value.size && styles.activeText]}>{size}px</Text>
            </Pressable>
          ))}
        </View>
      )}

      {panel === 'color' && (
        <View style={styles.options}>
          {NOTE_COLORS.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => onChange({ color: item.value })}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`Cor ${item.name}`}
              accessibilityState={{ selected: item.value === value.color }}
              style={[styles.swatchRing, item.value === value.color && { borderColor: item.value }]}
            >
              <View style={[styles.swatch, { backgroundColor: item.value }]} />
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.row}>
        <Pressable
          onPress={() => toggle('size')}
          accessibilityRole="button"
          accessibilityLabel={`Tamanho do texto: ${value.size} pixels`}
          accessibilityState={{ expanded: panel === 'size' }}
          style={[styles.button, styles.sizeButton, panel === 'size' && styles.active]}
        >
          <Text style={styles.label}>{value.size}px</Text>
          <MaterialCommunityIcons name="chevron-up" size={16} color={colors.gray[500]} />
        </Pressable>

        <Pressable
          onPress={() => onChange({ bold: !value.bold })}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Negrito"
          accessibilityState={{ selected: value.bold }}
          style={[styles.button, value.bold && styles.active]}
        >
          <MaterialCommunityIcons name="format-bold" size={22} color={colors.white} />
        </Pressable>

        <Pressable
          onPress={() => toggle('color')}
          accessibilityRole="button"
          accessibilityLabel="Cor do texto"
          accessibilityState={{ expanded: panel === 'color' }}
          style={[styles.button, styles.colorButton, panel === 'color' && styles.active]}
        >
          <View style={[styles.swatch, { backgroundColor: value.color }]} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.black,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  colorButton: { marginLeft: 'auto' },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  button: { minWidth: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sizeButton: { flexDirection: 'row', gap: 4, paddingHorizontal: 10 },
  sizeOption: { minWidth: 44, height: 40, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.gray[400] },
  swatchRing: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  active: { backgroundColor: colors.surface.raised },
  activeText: { color: colors.white },
});
