import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'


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
    justifyContent: 'space-between'
  }
});