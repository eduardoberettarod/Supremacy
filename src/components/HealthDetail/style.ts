import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  page: {
    flex: 1
  },
  content: {
    marginTop: 20
  },
  card: {
    overflow: 'hidden',
    padding: 20,
  },
  section: {
    marginTop: 28,
    gap: 12
  },
  sectionTitle: {
    marginTop: 12,
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 16,
    textAlign: 'center'
  },
  row: {
    flexDirection: 'row',
    gap: 6
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: colors.onyx,
    borderWidth: 1,
    borderColor: colors.gray[800],
  },
  chipSelected: {
    borderColor: colors.health.medium,
    backgroundColor: colors.health.dark
  },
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
    backgroundColor: colors.onyx,
    borderWidth: 1,
    borderColor: colors.gray[700],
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
    backgroundColor: colors.onyx,
    borderWidth: 1,
    borderColor: colors.gray[800],
  },
  primary: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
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
  link: {
    alignSelf: 'center',
    marginTop: 28,
    padding: 8
  },
});
