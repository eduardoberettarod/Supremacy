import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.black },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.gray[400] },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 18 },
  value: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, color: colors.white },
  featuredValue: { fontSize: 44, lineHeight: 50 },
  unit: { fontFamily: fonts.medium, fontSize: 15, color: colors.gray[400] },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400], marginTop: 2 },
  // empurra o gráfico para a base, alinhando cards de mesma linha
  footer: { marginTop: 'auto', paddingTop: 12 },
});
