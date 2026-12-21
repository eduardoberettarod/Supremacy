import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { MOODS, useMood } from '@/hooks/useMood';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export default function MoodCard() {
  const { mood, ready, select } = useMood();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Humor de agora</Text>
        <Text style={styles.current}>{MOODS.find((item) => item.id === mood)?.label}</Text>
      </View>
      <View style={styles.options}>
        {MOODS.map((item) => {
          const selected = item.id === mood;
          return (
            <Pressable
              key={item.id}
              onPress={() => select(item.id)}
              disabled={!ready}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected, disabled: !ready }}
              style={[styles.option, selected && styles.selected]}
            >
              <MaterialCommunityIcons name={item.icon} size={26} color={selected ? colors.diary.light : colors.gray[500]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    gap: 8,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  title: { fontFamily: fonts.medium, fontSize: 13, color: colors.gray[400] },
  current: { fontFamily: fonts.medium, fontSize: 13, color: colors.diary.light },
  options: { flexDirection: 'row', justifyContent: 'space-between' },
  option: {
    width: 46,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  // "26" = 15% de opacidade, como nos ícones de Finanças
  selected: { borderColor: colors.diary.medium, backgroundColor: `${colors.diary.medium}26` },
});
