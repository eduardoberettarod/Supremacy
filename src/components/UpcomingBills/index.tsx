import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type Bill = {
  name: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  due: string;
  amount: string;
  soon?: boolean; // destaque visual de vencimento próximo
};

// Dados fictícios, já em ordem de vencimento
const BILLS: Bill[] = [
  { name: 'Internet', icon: 'wifi', due: '15/12', amount: 'R$ 119,90', soon: true },
  { name: 'Spotify', icon: 'music-note-outline', due: '16/12', amount: 'R$ 21,90', soon: true },
  { name: 'Academia', icon: 'dumbbell', due: '17/12', amount: 'R$ 89,90', soon: true },
  { name: 'Energia elétrica', icon: 'lightning-bolt-outline', due: '18/12', amount: 'R$ 164,50' },
  { name: 'Netflix', icon: 'television-play', due: '20/12', amount: 'R$ 44,90' },
];

type Props = {
  valuesVisible: boolean;
  onSeeAll?: () => void; // conectar quando a página de despesas recorrentes existir
};

export default function UpcomingBills({ valuesVisible, onSeeAll }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Próximos vencimentos</Text>
        <Pressable
          onPress={onSeeAll}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Ver todos os vencimentos"
        >
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
        </Pressable>
      </View>

      <View style={[styles.row, styles.columns]}>
        <Text style={[styles.columnLabel, styles.nameColumn]}>Conta</Text>
        <Text style={[styles.columnLabel, styles.dueColumn]}>Vencimento</Text>
        <Text style={[styles.columnLabel, styles.amountColumn]}>Valor</Text>
      </View>

      {BILLS.map((bill) => (
        <View key={bill.name} style={styles.row} accessible>
          <View style={[styles.nameColumn, styles.nameCell]}>
            <View style={styles.icon}>
              <MaterialCommunityIcons name={bill.icon} size={12} color={colors.finances.light} />
            </View>
            <Text style={styles.name} numberOfLines={1}>{bill.name}</Text>
          </View>
          <Text style={[styles.due, styles.dueColumn, bill.soon && styles.dueSoon]}>
            {bill.due}
          </Text>
          <Text style={[styles.amount, styles.amountColumn]} numberOfLines={1} adjustsFontSizeToFit>
            {valuesVisible ? bill.amount : '****'}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    paddingBottom: 6,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.surface.border,
    borderRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface.border,
  },
  title: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 42 },
  columns: { minHeight: 34 },
  columnLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray[600] },
  nameColumn: { flex: 1 },
  dueColumn: { width: 70, textAlign: 'right' },
  amountColumn: { width: 82, textAlign: 'right' },
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.raised,
  },
  name: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.white },
  due: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400] },
  dueSoon: { fontFamily: fonts.medium, color: colors.finances.light },
  amount: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
});
