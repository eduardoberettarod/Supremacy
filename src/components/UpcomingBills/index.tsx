import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import AnimatedFinancialValue from '@/components/AnimatedFinancialValue';

export type Bill = {
  id: string;
  color: string; // cor da categoria
  name: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  due: string;
  amount: string;
  soon?: boolean; // destaque visual de vencimento próximo
};

type Props = {
  bills: readonly Bill[]; // já em ordem de vencimento
  emptyMessage: string; // mostrado quando não há nenhuma conta para listar
  valuesVisible: boolean;
  onSeeAll?: () => void;
  onPressBill?: (billId: string) => void;
};

export default function UpcomingBills({ bills, emptyMessage, valuesVisible, onSeeAll, onPressBill }: Props) {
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

      {bills.length === 0 && <Text style={styles.empty}>{emptyMessage}</Text>}

      {bills.map((bill) => {
        const color = bill.color;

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
  empty: { paddingHorizontal: 16, paddingVertical: 12, fontFamily: fonts.regular, fontSize: 13, color: colors.gray[500] },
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
