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
    justifyContent: 'flex-end',
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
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
    marginTop: 2,
  },
  bannerCard: {
    width: '76%',
    alignSelf: 'flex-start',
    height: '100%'
  },
  bannerCardContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 14,
  },
  bannerCopy: {
    gap: 8,
  },
  bannerButton: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 5,
    borderRadius: 28,
    backgroundColor: colors.black,
    alignSelf: 'flex-end'
  },
  bannerButtonPressed: {
    opacity: 0.8,
  },
  bannerButtonText: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  bannerButtonIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: colors.surface.raised,
  },
});
