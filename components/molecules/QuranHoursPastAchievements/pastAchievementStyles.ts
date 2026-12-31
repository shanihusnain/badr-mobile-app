import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";

export const INCOMPLETE_BAR_COLOR = Colors.light.goldenBright;

export const pastAchievementStyles = StyleSheet.create({
  chartSection: {
    marginTop: ms(2),
  },
  chartWrapper: {
    position: "relative",
    width: "100%",
    height: ms(240),
  },
  chartContainer: {
    width: "100%",
    height: ms(240),
    position: "relative",
  },
  chartHintOverlay: {
    position: "absolute",
    left: ms(80),
    bottom: ms(200),
    width: "45%",
    maxWidth: ms(140),
    // Must sit above barHitArea (zIndex 4) or tapping "OK, got it" selects
    // the bar underneath it.
    zIndex: 10,
    elevation: 10,
  },
  chartHintBubble: {
    borderRadius: ms(4),
    paddingVertical: ms(8),
    paddingHorizontal: ms(8),
    alignItems: "center",
    gap: ms(4),
    backgroundColor: Colors.light.calendarBg,
  },
  chartHintText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(11),
    fontWeight: "500",
    lineHeight: ms(15),
    textAlign: "center",
  },
  chartHintAction: {
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(11),
    fontWeight: "600",
    textAlign: "center",
  },
  chartHintPointerRow: {
    position: "absolute",
    right: ms(-7),
    top: "42%",
    marginTop: ms(-7),
  },
  chartHintPointer: {
    width: 0,
    height: 0,
    marginTop: ms(-1),
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    alignSelf: "center",
    borderTopColor: Colors.light.calendarBg,
  },
  barHitArea: {
    position: "absolute",
    top: ms(12),
    bottom: ms(8),
    zIndex: 4,
  },
  xAxisContainer: {
    height: ms(28),
    position: "relative",
    marginTop: ms(4),
    overflow: "hidden",
  },
  xAxisLabelPosition: {
    position: "absolute",
    alignItems: "center",
  },
  xAxisLabelDimmed: {
    opacity: 0.3,
  },
  xAxisDateLabel: {
    color: Colors.light.grey,
    fontFamily: fonts.primary.medium,
    fontSize: ms(9),
    lineHeight: ms(11),
    textAlign: "center",
  },
  xAxisDateLabelSelected: {
    color: Colors.light.green,
    fontWeight: "600",
  },
  barValueLabel: {
    position: "absolute",
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(11),
    fontWeight: "600",
    textAlign: "center",
    width: ms(52),
    marginLeft: ms(-26),
    zIndex: 5,
  },
  barValueLabelDimmed: {
    opacity: 0.25,
  },
  barValueLabelSelected: {
    fontWeight: "700",
  },
  paginationRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: ms(8),
    gap: ms(4),
  },
  paginationDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: Colors.light.paginationInactiveDot,
  },
  paginationDotActive: {
    backgroundColor: Colors.light.green,
  },
});
