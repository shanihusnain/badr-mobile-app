import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";
import { ms } from "@/src/utils/responsive";
import { StyleSheet } from "react-native";

export const teamProfileStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  flex: {
    flex: 1,
  },
  centeredState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  stateText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: 14,
    textAlign: "center",
  },
  /** Figma Info/Chat: content (logo row) starts at y=286 over the banner. */
  fullBannerBlock: {
    height: 286,
  },
  fullBannerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 355,
  },
  // Keep the banner readable without obscuring the artwork.
  fullBannerDim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 355,
    backgroundColor: "rgba(0, 0, 0, 0.0.01)",
  },
  fullBannerShade: {
    position: "absolute",
    top: 160,
    left: 0,
    right: 0,
    height: 273,
  },
  bannerCompact: {
    width: "100%",
    height: 290,
  },
  bannerGradient: {
    ...StyleSheet.absoluteFill,
  },
  tabsRow: {
    position: "absolute",
    top: 108,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: ms(12),
    zIndex: 2,
  },
  tab: {
    paddingBottom: 8,
    flexShrink: 0,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.light.green,
  },
  tabRankActiveColor: {
    borderBottomColor: Colors.light.green,
  },
  tabRankActive: {
    flexShrink: 1,
  },
  tabText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: ms(14),
    textTransform: "uppercase",
  },
  tabTextRank: {
    flexShrink: 1,
  },
  tabRankText: {
    flexShrink: 1,
  },
  tabTextInactive: {
    opacity: 0.40,
  },
  tabTextInactiveGrey: {
    color: Colors.light.grey,
  },
  tabWithChevron: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    marginBottom: 22,
  },
  rankContentOffset: {
    flex: 1,
    marginTop: -48,
  },
  rankScrollContent: {
    flexGrow: 1,
  },
  dropdownLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
  },
  dropdownBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "transparent",
  },
  // `top` is set at open time (tabs top + Figma 46pt offset, minus scroll).
  dropdownAnchor: {
    position: "absolute",
    left: 16,
    right: 16,
  },
  logo: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.light.darkgrey,
    borderWidth: 2,
    borderColor: Colors.light.blackBackground,
  },
  teamName: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    fontSize: 20,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  sectionLabel: {
    ...getFigmaForcedSmallCapsTextStyle({
      color: Colors.light.white,
      fontSize: 14,
    }),
    marginBottom: 10,
  },
  sectionSpacing: {
    marginTop: 24,
  },
  addDescriptionButton: {
    alignSelf: "flex-start",
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: Colors.light.green,
    borderRadius: 6,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  addDescriptionText: {
    color: Colors.light.green,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 13,
    textTransform: "uppercase",
  },
  descriptionText: {
    color: Colors.light.dullWhite,
    fontFamily: fonts.primary.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  addMembersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  addMembersIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.light.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addMembersText: {
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 13,
    textTransform: "uppercase",
  },
  sheetContent: {
    width: "100%",
    gap: 4,
    paddingTop: 65,
    paddingBottom: 8,
  },
  sheetActionCard: {
    borderRadius: 11,
  },
  inviteContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  inviteSection: {
    marginBottom: 20,
  },
  inviteTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 16,
    lineHeight: 16,
    textTransform: "uppercase",
    marginBottom: 8,
    textAlign: "center",
  },
  inviteDescription: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: 12,
    lineHeight: 15,
    textAlign: "center",
    marginBottom: 14,
    fontWeight: "500",
  },
  inviteDescriptionBold: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
  referralShareButton: {
    width: "96%",
    alignSelf: "center",
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  codeBox: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: Colors.light.greybuttonBackground,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  codeText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "500",
    fontSize: 14,
  },
  copyButton: {
    minHeight: 48,
    minWidth: 86,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.light.green,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  copyButtonText: {
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "500",
    fontSize: 14,
    textTransform: "uppercase",
  },
  inviteDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.grey,
    marginBottom: 60,
  },
});
