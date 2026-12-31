import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { StyleSheet } from "react-native";
import { ms } from "@/src/utils/responsive";

export const journalConsistencySectionStyles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ms(32),
    width: "100%",
  },
  /** Figma: 86 wide (vs 225 for the period column), pt 5, gap 6. */
  achievementBlock: {
    flex: 86,
    alignItems: "flex-start",
    gap: ms(6),
    paddingTop: ms(5),
  },
  consistencyCaptionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
  },
  consistencyInfoBadge: {
    backgroundColor: Colors.light.darkgrey,
    height: ms(12),
    width: ms(12),
    borderRadius: ms(6),
    alignItems: "center",
    justifyContent: "center",
  },
  achievementPercent: {
    color: Colors.light.white,
    fontSize: ms(28),
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    lineHeight: ms(33),
  },
  achievementPercentSymbol: {
    fontSize: ms(16),
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    lineHeight: ms(16),
  },
  achievementCaption: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontFamily: fonts.primary.heavy,
    fontWeight: "800",
  },
  /** Figma: 18 tall, 3 padding, radius 2, gap 4. */
  deltaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    backgroundColor: Colors.light.dullWhiteOpacity,
    borderRadius: ms(2),
    height: ms(18),
    paddingHorizontal: ms(3),
    alignSelf: "flex-start",
    minWidth: ms(96),
  },
  deltaNeutralDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: Colors.light.graylightshade,
  },
  deltaText: {
    color: Colors.light.green,
    fontSize: ms(10),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  deltaTextNegative: {
    color: Colors.light.subtext,
  },
  /** Figma: 225 wide, toggle → date range 20. */
  periodNavRow: {
    flex: 225,
    minWidth: 0,
    alignItems: "stretch",
    gap: ms(20),
  },
  periodToggle: {
    flexDirection: "row",
    alignItems: "center",
    padding: 0,
    backgroundColor: Colors.light.timeLineChip,
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: "#000000",
    overflow: "hidden",
    width: "100%",
  },
  periodButton: {
    flex: 1,
    borderRadius: 0,
    paddingHorizontal: ms(2),
    height: ms(36),
    alignItems: "center",
    justifyContent: "center",
    minWidth: 0,
  },
  periodButtonActive: {
    backgroundColor: Colors.light.greybuttonBackground,
  },
  /** Figma: the active chip is a full radius-8 pill. */
  periodButtonActiveFirst: {
    borderRadius: ms(8),
  },
  periodButtonActiveLast: {
    borderRadius: ms(8),
  },
  periodButtonActiveMiddle: {
    borderRadius: ms(8),
  },
  periodButtonInactive: {
    backgroundColor: Colors.light.timeLineChip,
  },
  periodButtonText: {
    color: Colors.light.grey,
    fontSize: ms(13),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    textAlign: "center",
  },
  periodButtonTextActive: {
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  dateNavRow: {
    width: "80%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ms(10),
    minHeight: ms(24),
    alignSelf: "center",
  },
  navBtn: {
    width: ms(24),
    height: ms(24),
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  dateRange: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    lineHeight: ms(20),
    textAlign: "center",
    flex: 1,
    minWidth: 0,
  },
});
