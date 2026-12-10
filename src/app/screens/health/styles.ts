import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'
import { fonts } from '@/theme/fonts';


export const styles = StyleSheet.create({
  label: {
    color: colors.gray[100]
  },
  cards: {
    flexDirection: 'row',
    gap: 6
  },
  headerCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    paddingTop: 4
  },
  titleCard: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 16
  },
  Cardlabel: {
    color: colors.white,
    alignSelf: 'flex-start'
  },
  percentage: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 32
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 6
  }
});