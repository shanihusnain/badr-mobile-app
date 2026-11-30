import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { FLOW_CARD_HEIGHT } from "./DailyProgressLogging.styles";
import { ms } from "@/src/utils/responsive";

export const CARD_WIDTH_RATIO = 0.8;
/** Matches `cardAnchor` width used by Tahiyat Ul Wudhu / prayer flow cards. */
export const FLOW_CARD_WIDTH_RATIO = 0.63;
export const CARD_ANCHOR_PADDING_LEFT = ms(16);
export const CARD_GAP = ms(12);

export const surahGoalStyles = StyleSheet.create({
  listContent: {
    paddingLeft: CARD_ANCHOR_PADDING_LEFT,
    paddingRight: ms(16),
  },
  cardAnchor: {
    width: "100%",
    height: FLOW_CARD_HEIGHT,
    position: "relative",
    zIndex: 101,
    elevation: 12,
    overflow: "visible",
  },
  frequencyText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: ms(13),
    lineHeight: ms(18),
  },
  // Matches TahiyatUlWudhuLoggingFlow `summaryCard`
  card: {
    backgroundColor: Colors.light.green,
    borderRadius: ms(8),
    padding: ms(16),
    gap: ms(12),
    height: FLOW_CARD_HEIGHT,
    width: "100%",
    justifyContent: "space-between",
    position: "relative",
    overflow: "hidden",
  },
  cardActive: {
    backgroundColor: Colors.light.green,
  },
  cardInactive: {
    backgroundColor: Colors.light.greybuttonBackground,
  },
  cardContent: {
    paddingRight: ms(8),
  },
  bodyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ms(6),
  },
  iconCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: Colors.light.selectcategory,
    alignItems: "center",
    justifyContent: "center",
    marginTop: ms(33),
  },
  textColumn: {
    flex: 1,
    gap: ms(9),
  },
  statusChip: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.lightpurple,
    borderRadius: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
    marginTop: ms(3),
  },
  statusChipAchieved: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.lightgreenbadgecolor,
    borderRadius: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
    marginTop: ms(3),
  },
  statusChipNotStarted: {
    backgroundColor: Colors.light.paginationInactiveDot,
  },
  statusChipText: {
    color: Colors.light.darkblue,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: ms(12),
    lineHeight: ms(12.5),
  },
  statusChipTextAchieved: {
    color: Colors.light.green,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: ms(12),
    lineHeight: ms(12.5),
  },
  statusChipTextNotStarted: {
    color: Colors.light.notStartedTextColor,
  },
  textLines: {
    gap: ms(2),
  },
  /** Matches Istikhara `footerRow` — keeps space-between layout consistent. */
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: ms(4),
    minHeight: ms(1),
  },
  // Matches Tahiyat `summaryTitle`
  surahName: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(14),
    fontWeight: "600",
    lineHeight: ms(18),
    letterSpacing: 0,
  },
  metaText: {
    color: Colors.light.white,
    fontSize: ms(13),
    lineHeight: ms(18),
  },
  metaRegular: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: ms(13),
    lineHeight: ms(18),
    opacity: 0.95,
  },
  metaBold: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: ms(13),
    lineHeight: ms(18),
  },
  // Matches Tahiyat `addButton`
  addButton: {
    position: "absolute",
    right: ms(16),
    bottom: ms(15),
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    borderWidth: 1.5,
    borderColor: Colors.light.white,
    alignItems: "center",
    justifyContent: "center",
  },
  /** For `AddLoggingFlowIcon` which already draws its own ring — matches Istikhara addButton. */
  addButtonIconOnly: {
    position: "absolute",
    right: ms(16),
    bottom: ms(15),
    alignItems: "center",
    justifyContent: "center",
  },
  insightsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(2),
    paddingBottom: ms(2),
    zIndex: 2,
  },
  insightsText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(14),
    fontWeight: "700",
  },
  addButtonDisabled: {
    opacity: 0.35,
  },
});

export const flowCardCarouselDotsStyles = StyleSheet.create({
  dotsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: ms(6),
    marginTop: ms(18),
    paddingHorizontal: ms(16),
  },
  dot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
  },
  dotActive: {
    backgroundColor: Colors.light.green,
  },
  dotInactive: {
    backgroundColor: Colors.light.paginationInactiveDot,
  },
});

export const weeklySurahProgressStyles = StyleSheet.create({
  card: {
    borderRadius: ms(12),
    paddingVertical: ms(4),
  },
  cardActive: {},
  cardInactive: {},
  daysRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  dayColumn: {
    flex: 1,
    alignItems: "center",
    minWidth: 0,
    paddingVertical: ms(4),
    borderRadius: ms(10),
  },
  dayLabel: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    marginTop: ms(3),
    textAlign: "center",
  },
});
