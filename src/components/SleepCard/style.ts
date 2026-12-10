import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const styles = StyleSheet.create({
  track: { height: 18, borderRadius: 9, backgroundColor: colors.gray[900], overflow: 'hidden' },
  sleep: { position: 'absolute', top: 0, bottom: 0, borderRadius: 9, backgroundColor: colors.health.medium },
  times: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  time: { fontFamily: fonts.medium, fontSize: 12, color: colors.gray[400] },
});
