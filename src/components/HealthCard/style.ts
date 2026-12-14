import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.gray[400] },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 20 },
  value: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, color: colors.white },
  unit: { fontFamily: fonts.medium, fontSize: 15, color: colors.gray[400] },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400], marginTop: 2 },
  progress: { marginTop: 12 },
});
