import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import type { DiaryEntrySummary } from '@/services/diaryService';
import { parseLocalDateKey } from '@/utils/localDate';

type Props = {
  entries: DiaryEntrySummary[] | null;
  error: string | null;
  onPressEntry: (id: string) => void;
  onRetry: () => void;
};

export default function RecentEntries({ entries, error, onPressEntry, onRetry }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.header} accessibilityRole="header">Últimas entradas</Text>

      {error && (
        <Pressable onPress={onRetry} accessibilityRole="button" style={styles.message}>
          <Text style={styles.error}>{error} Toque para tentar de novo.</Text>
        </Pressable>
      )}
      {!entries && !error && <Text style={[styles.message, styles.muted]}>Carregando…</Text>}
      {entries?.length === 0 && (
        <Text style={[styles.message, styles.muted]}>
          Suas páginas ainda estão em branco. A primeira entrada aparece aqui.
        </Text>
      )}

      {entries?.map((entry) => {
        const date = parseLocalDateKey(entry.date);
        const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
        const excerpt = entry.content.replace(/\s+/g, ' ').trim();

        return (
          <TouchableOpacity
            key={entry.id}
            style={styles.row}
            activeOpacity={0.6}
            onPress={() => onPressEntry(entry.id)}
            accessibilityRole="button"
          >
            <View style={styles.date}>
              <Text style={styles.day}>{date.getDate()}</Text>
              <Text style={styles.month}>{month}</Text>
            </View>
            <View style={styles.copy}>
              <Text style={styles.title} numberOfLines={1}>{entry.title.trim() || 'Sem título'}</Text>
              {excerpt !== '' && <Text style={styles.excerpt} numberOfLines={2}>{excerpt}</Text>}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.white,
  },
  message: { paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.surface.border },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[500] },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.red[400] },
  row: {
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surface.border,
  },
  date: { width: 32, alignItems: 'center' },
  day: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 24, color: colors.diary.light },
  month: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray[500] },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.medium, fontSize: 14, color: colors.white },
  excerpt: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: colors.gray[400] },
});
