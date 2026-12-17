import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import AnimatedFinancialValue from '@/components/AnimatedFinancialValue';

type Bill = {
  id: string;
  category: keyof typeof colors.finances.categories;
  name: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  due: string;
  amount: string;
  soon?: boolean; // destaque visual de vencimento próximo
};

// Dados fictícios, já em ordem de vencimento
const BILLS: Bill[] = [
  { id: 'internet', category: 'internet', name: 'Internet', icon: 'wifi', due: '15/12', amount: 'R$ 119,90', soon: true },
  { id: 'spotify', category: 'streaming', name: 'Spotify', icon: 'music-note-outline', due: '16/12', amount: 'R$ 21,90', soon: true },
  { id: 'gym', category: 'fitness', name: 'Academia', icon: 'dumbbell', due: '17/12', amount: 'R$ 89,90', soon: true },
  { id: 'energy', category: 'energy', name: 'Energia elétrica', icon: 'lightning-bolt-outline', due: '18/12', amount: 'R$ 164,50' },
  { id: 'netflix', category: 'streaming', name: 'Netflix', icon: 'television-play', due: '20/12', amount: 'R$ 44,90' },
];

type Props = {
  valuesVisible: boolean;
  onSeeAll?: () => void; // conectar quando a página de despesas recorrentes existir
  onPressBill?: (billId: string) => void;
};

export default function UpcomingBills({ valuesVisible, onSeeAll, onPressBill }: Props) {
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

      {BILLS.map((bill) => {
        const color = colors.finances.categories[bill.category];

        return (
          <TouchableOpacity
            key={bill.id}
            style={styles.row}
            activeOpacity={0.6}
            onPress={() => onPressBill?.(bill.id)}
            accessibilityRole="button"
          >
            <View style={[styles.nameColumn, styles.nameCell]}>
              {/* "26" = 15% de opacidade no fundo do ícone */}
              <View style={[styles.icon, { backgroundColor: `${color}26` }]}>
                <MaterialCommunityIcons name={bill.icon} size={20} color={color} />
              </View>
              <Text style={styles.name} numberOfLines={2}>{bill.name}</Text>
            </View>
            <Text style={[styles.due, styles.dueColumn, bill.soon && styles.dueSoon]}>
              {bill.due}
            </Text>
            <AnimatedFinancialValue
              value={bill.amount}
              visible={valuesVisible}
              style={styles.amount}
              containerStyle={[styles.amountColumn, styles.amountValue]}
              align="right"
              maskIconSize={5}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    paddingBottom: 10,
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, minHeight: 60 },
  columns: { minHeight: 40 },
  columnLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray[600] },
  nameColumn: { flex: 1 },
  dueColumn: { width: 66, textAlign: 'right' },
  amountColumn: { width: 78, textAlign: 'right' },
  amountValue: { alignSelf: 'center' },
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.white },
  due: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400] },
  dueSoon: { fontFamily: fonts.medium, color: colors.finances.light },
  amount: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
});
