import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
   
    marginTop: 4
  },
  title: {
    color: colors.gray[100],
    marginLeft: 80,
    fontSize: 36,
    fontFamily: fonts.bold
  }
});