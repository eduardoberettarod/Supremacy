import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  overline: { color: colors.health.medium, fontFamily: fonts.medium, fontSize: 12 },
  title: { color: colors.white, fontFamily: fonts.semibold, fontSize: 22 },
  value: { color: colors.white, fontFamily: fonts.black, fontSize: 44, fontVariant: ['tabular-nums'] },
  muted: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13 },
  badge: { color: colors.health.light, backgroundColor: colors.health.dark, fontFamily: fonts.medium, fontSize: 12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, overflow: 'hidden' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  page: {
    flex: 1
  },
  content: { marginTop: 16, gap: 12 },
  card: { padding: 18, gap: 12, borderRadius: 20, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border },
  section: { marginTop: 12, gap: 10 },
  sectionTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  row: {
    flexDirection: 'row',
    gap: 6
  },
  chip: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 14, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border },
  chipSelected: { backgroundColor: colors.health.dark, borderColor: colors.health.medium },
  chipText: {
    color: colors.gray[300],
    fontFamily: fonts.medium,
    fontSize: 14
  },
  chipTextSelected: {
    color: colors.white
  },
  pressed: {
    opacity: 0.4
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  stepperStacked: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 12
  },
  stepperButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
  },
  goal: {
    color: colors.white,
    fontFamily: fonts.black,
    fontSize: 28
  },
  goalUnit: {
    color: colors.gray[400],
    fontFamily: fonts.medium,
    fontSize: 14
  },
  field: {
    flex: 1,
    gap: 6
  },
  fieldLabel: {
    color: colors.gray[300],
    fontFamily: fonts.medium,
    fontSize: 13
  },
  input: {
    height: 48,
    paddingHorizontal: 16,
    color: colors.white,
    fontFamily: fonts.regular,
    borderRadius: 18,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
  },
  primary: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.health.light,
  },
  primaryText: {
    color: colors.black,
    fontFamily: fonts.semibold
  },
  error: {
    color: colors.red[300],
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center'
  },
  caption: {
    color: colors.gray[300],
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center'
  },
  retry: {
    color: colors.health.light,
    fontFamily: fonts.medium
  },
  link: { alignSelf: 'center', marginTop: 8, padding: 8 },
});
