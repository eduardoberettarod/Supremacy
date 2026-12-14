import { StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'

export const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 16,
    flex: 1,
    minHeight: 140,
  }
});
