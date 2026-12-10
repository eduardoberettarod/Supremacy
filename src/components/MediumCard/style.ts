import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'

export const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.onyx,
    borderWidth: 1,
    borderColor: colors.gray[700],
    borderRadius: 36,
    overflow: 'hidden',
    padding: 14,
    paddingHorizontal: 16,
    flex: 1,
    minHeight: 200
  }
});