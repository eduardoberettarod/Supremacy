import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'
import { fonts } from '@/theme/fonts';


export const styles = StyleSheet.create({
  content: {
    marginTop: 100
  },
  subtitle: {
    color: colors.gray[300],
    fontFamily: fonts.regular,
    fontSize: 14
  },
  grid: {
    marginTop: 20,
    gap: 10
  },
  cards: {
    flexDirection: 'row',
    gap: 10
  } ,
  label: {
    color: colors.gray[100],
    fontFamily: fonts.regular,
    fontSize: 12.5
  },
});
