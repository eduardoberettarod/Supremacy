import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { NOTE_COLORS, NOTE_SIZES, type NoteStyle } from '@/services/diaryNoteStyle';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type Props = {
  value: NoteStyle;
  onChange: (value: NoteStyle) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  disabled?: boolean;
};

export default function NoteToolbar({ value, onChange, canUndo, canRedo, onUndo, onRedo, disabled }: Props) {
  const [panel, setPanel] = useState<'size' | 'color' | null>(null);
  const toggle = (next: 'size' | 'color') => setPanel((current) => (current === next ? null : next));

  return (
    <View style={styles.box}>
      {panel === 'size' && (
        <View style={styles.options}>
          {NOTE_SIZES.map((size) => (
            <Pressable
              key={size}
              onPress={() => onChange({ ...value, size })}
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
              onPress={() => onChange({ ...value, color: item.value })}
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
          onPress={() => toggle('color')}
          accessibilityRole="button"
          accessibilityLabel="Cor do texto"
          accessibilityState={{ expanded: panel === 'color' }}
          style={[styles.button, panel === 'color' && styles.active]}
        >
          <View style={[styles.swatch, { backgroundColor: value.color }]} />
        </Pressable>

        <Pressable
          onPress={() => onChange({ ...value, bold: !value.bold })}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Negrito"
          accessibilityState={{ selected: value.bold }}
          style={[styles.button, value.bold && styles.active]}
        >
          <MaterialCommunityIcons name="format-bold" size={22} color={value.bold ? colors.diary.light : colors.white} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          onPress={onUndo}
          disabled={disabled || !canUndo}
          accessibilityRole="button"
          accessibilityLabel="Desfazer"
          style={[styles.button, !canUndo && styles.off]}
        >
          <MaterialCommunityIcons name="undo" size={22} color={colors.white} />
        </Pressable>

        <Pressable
          onPress={onRedo}
          disabled={disabled || !canRedo}
          accessibilityRole="button"
          accessibilityLabel="Refazer"
          style={[styles.button, !canRedo && styles.off]}
        >
          <MaterialCommunityIcons name="redo" size={22} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: 12,
    marginTop: 8,
    padding: 6,
    gap: 6,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.raised,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  button: { minWidth: 44, height: 44, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sizeButton: { flexDirection: 'row', gap: 2, paddingHorizontal: 10 },
  sizeOption: { minWidth: 48, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  swatchRing: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  divider: { width: 1, height: 22, backgroundColor: colors.surface.borderStrong },
  active: { backgroundColor: 'rgba(236, 72, 153, 0.14)' },
  activeText: { color: colors.diary.light },
  off: { opacity: 0.3 },
});
