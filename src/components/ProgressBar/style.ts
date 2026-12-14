import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';

export const styles = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: colors.gray[800], overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2, backgroundColor: colors.health.light },
});
