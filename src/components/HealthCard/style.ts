import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  title: { flexShrink: 1 },
  visual: { flex: 1, justifyContent: 'center', paddingHorizontal: 6 },
  footer: { padding: 6 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  unit: { fontFamily: fonts.black, fontSize: 18, color: colors.white },
});
