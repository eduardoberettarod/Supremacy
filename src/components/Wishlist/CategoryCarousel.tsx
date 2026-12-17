import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { WISH_CATEGORIES } from '@/constants/wishCategories';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const ALL_CATEGORIES = 'Todos';

type Props = { value: string; onChange: (category: string) => void };

// Filtro por categoria: o fundo da opção selecionada é onyx, como nas abas do Mercado.
export default function CategoryCarousel({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      accessibilityRole="tablist"
    >
      {[ALL_CATEGORIES, ...WISH_CATEGORIES].map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.tab, selected && styles.selected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{option}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // ocupa até as bordas da tela, compensando o paddingHorizontal do Scroll
  // flexGrow: 0 evita que o ScrollView horizontal ocupe a altura restante da tela
  scroll: { flexGrow: 0, marginHorizontal: -16, marginTop: 20 },
  content: { gap: 6, paddingHorizontal: 16 },
  tab: { height: 36, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.black },
  selected: { backgroundColor: colors.onyx },
  text: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  textSelected: { color: colors.white, fontFamily: fonts.semibold },
});
