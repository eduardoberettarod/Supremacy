import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'

export const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 44,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong
  },
  blur: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  }
});