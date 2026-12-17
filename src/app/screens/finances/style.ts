import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'
import { fonts } from '@/theme/fonts';


export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingTop: 0,
  },
  summaryCard: {
    marginHorizontal: 0,
    borderRadius: 0,
    borderWidth: 0,
    backgroundColor: colors.black,
    overflow: 'hidden',
    flexShrink: 0,
    position: 'relative',
    paddingTop: 90,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    color: colors.gray[400],
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  visibilityButton: {
    padding: 4,
  },
  balanceValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  balanceValue: {
    color: colors.white,
    fontFamily: fonts.medium,
    fontSize: 36,
  },
  financialValueAlignment: {
    alignSelf: 'center',
  },
  transactionValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 8,
  },
  transactionValue: {
    color: colors.dolar,
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  expenseValue: {
    color: colors.red[700],
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  subHeader: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.onyx,
    borderBottomRightRadius: 24,
    borderBottomLeftRadius: 24,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    justifyContent: 'space-between',
    flexDirection: 'row'
  },
  subHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subValue: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.dolar
  },
  dollarRate: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.gray[300],
  },
  dollarError: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.red[700],
  },
  subText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.white,
    textTransform: 'uppercase'
  }
});
