import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  section: { gap: 10 },
  label: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  segmented: { flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: colors.surface.card },
  segment: { flex: 1, height: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 11 },
  segmentSelected: { backgroundColor: colors.surface.raised },
  accent: { color: colors.finances.light },
  segmentText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  segmentTextSelected: { color: colors.white, fontFamily: fonts.semibold },
  locked: { opacity: 0.55 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border },
  prefix: { color: colors.gray[400], fontFamily: fonts.bold, fontSize: 16 },
  input: { flex: 1, color: colors.white, fontFamily: fonts.bold, fontSize: 18, paddingVertical: 0 },
  helper: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  errorText: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  preview: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  notice: { gap: 4 },
  link: { alignSelf: 'flex-start', paddingVertical: 4 },
  linkText: { fontFamily: fonts.semibold, fontSize: 13 },
  pressed: { opacity: 0.6 },
});
