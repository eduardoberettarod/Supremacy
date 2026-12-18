import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  root: { gap: 22, marginTop: 8 },
  section: { gap: 0 },
  sectionTitle: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  name: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  meta: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  remove: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  pressed: { opacity: 0.5 },
  state: { alignItems: 'center', gap: 12, paddingVertical: 32 },
  stateText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14, textAlign: 'center' },
  stateError: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  link: { padding: 8 },
  linkText: { color: colors.finances.light, fontFamily: fonts.medium },
});
