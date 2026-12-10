import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: colors.gray[800] },
  name: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400] },
  data: { fontFamily: fonts.semibold, fontSize: 14, color: colors.health.light },
});
