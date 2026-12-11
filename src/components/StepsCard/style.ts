import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const BAR_HEIGHT = 56;

export const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  column: { alignItems: 'center', gap: 4 },
  bar: { width: 8, borderRadius: 4, backgroundColor: colors.health.dark },
  barNoRecord: { backgroundColor: colors.gray[800] },
  barToday: { backgroundColor: colors.health.light },
  day: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray[500] },
  dayToday: { color: colors.white },
  emptyState: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 12 },
});
