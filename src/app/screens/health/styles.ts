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
  banner: {
    height: 240,
    marginTop: 10,
    overflow: 'hidden',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
  },
  bannerContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 16,
  },
  bannerTitle: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 20,
  },
  bannerSubtitle: {
    color: colors.gray[200],
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 4,
  },
  bannerCard: {
    width: '78%',
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    overflow: 'hidden',
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  bannerCardText: {
    flex: 1,
    color: colors.white,
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  bannerButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.health.medium,
  },
  bannerButtonPressed: {
    opacity: 0.75,
  },
  bannerButtonText: {
    color: colors.black,
    fontFamily: fonts.semibold,
    fontSize: 11,
  },
});
