import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import LargeCard from '@/components/LargeCard';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export default function NewEntryCard({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} accessibilityRole="button" accessibilityLabel="Nova entrada">
      <LargeCard style={styles.card}>
        <MaterialCommunityIcons name="feather" size={34} color={colors.diary.light} />
        <View style={styles.copy}>
          <Text style={styles.title}>Como foi o seu dia?</Text>
          <Text style={styles.subtitle}>Escreva antes que os detalhes escapem.</Text>
        </View>
        <View style={styles.action}>
          <MaterialCommunityIcons name="plus" size={22} color={colors.white} />
        </View>
      </LargeCard>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  subtitle: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.gray[400] },
  action: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.diary.dark,
    borderWidth: 1,
    borderColor: colors.diary.medium,
  },
});
