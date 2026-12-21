import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { StyleSheet } from "react-native";
import { ms } from "@/src/utils/responsive";

/**
 * Shared vertical rhythm for EVERY logging goal screen
 * (10 prayer + Quran + fasting + sadaqah) — tuned on Missed Ramadan.
 */
export const LOGGING_SCREEN_SPACING = {
  /** Gap under the progress ring, above My Progress.
   * Nudges My Progress + green card + 7-day dashboard down; hero grows with it
   * because height is measured to Past Achievements. */
  afterRing: 28,
  /** Gap under My Progress, above the 7-day dashboard. */
  afterMyProgress: 24,
  /** Gap under the dashboard, above Past Goal Achievements. */
  afterDashboard: 4,
} as const;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  scrollView: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
    zIndex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: ms(40),
  },
  emptyStateText: {
    color: Colors.light.subtext,
    fontSize: ms(14),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    paddingBottom: ms(32),
    marginTop: ms(20),
  },
  scrollContentWithHero: {
    marginTop: 0,
    paddingTop: 0,
  },
  /** Positions the scrollable hero image relative to header + body. */
  heroScrollScope: {
    position: "relative",
  },
  /**
   * No Past Achievements (opened from the home speed dial): content is at
   * least screen height and the bottom padding lives inside the hero scope,
   * so the background image reaches the bottom edge (Figma).
   */
  scrollContentFillScreen: {
    flexGrow: 1,
    paddingBottom: 0,
  },
  heroScrollScopeFillScreen: {
    flexGrow: 1,
  },
  /** Scrolls with content; height ends at weekly dashboard bottom. */
  heroBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    overflow: "hidden",
  },
  /** Hero pinned to the full scroll scope instead of a measured height. */
  heroBackgroundFill: {
    bottom: 0,
  },
  scrollHeader: {
    zIndex: 2,
    elevation: 0,
    position: "relative",
  },
  heroBackgroundImage: {
    width: "100%",
    height: "100%",
  },
  /**
   * Istikhara dome: lift the asset so the center “Allah” medallion sits in the
   * open hero above the green logging card (not cropped behind it).
   */
  heroBackgroundImageIstikhara: {
    width: "100%",
    height: "145%",
    position: "absolute",
    left: 0,
    right: 0,
    top: "-28%",
  },
  heroBackgroundScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  /** Softer dim for bright hero art (Istikhara / Tawbah) so the title stays readable. */
  heroBackgroundScrimSoft: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.38)",
    zIndex: 1,
    elevation: 1,
  },
  scrollForeground: {
    position: "relative",
    zIndex: 1,
    elevation: 0,
  },
  goalInfoContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: ms(16),
    paddingTop: ms(40),
    paddingBottom: ms(4),
    position: "relative",
  },
  loadingPlaceholderText: {
    opacity: 0.35,
  },
  loadingDashText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(16),
    fontWeight: "400",
    opacity: 0.4,
  },
  ringCheckmark: {
    position: "absolute",
    top: 0,
    zIndex: 3,
  },
  largeCircleInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: ms(2),
    width: "100%",
    height: "100%",
  },
  circleGoalText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    opacity: 0.95,
    letterSpacing: -0.2,
    marginBottom: 0,
    fontWeight: "500",
    textAlign: "center",
    paddingHorizontal: ms(8),
  },
  circlePercentRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
  },
  circlePercentNumber: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(28),
    fontWeight: "700",
    lineHeight: ms(32),
  },
  circlePercentSymbol: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(11),
    fontWeight: "500",
    marginLeft: ms(1),
    marginBottom: ms(3),
    lineHeight: ms(15),
  },
  weeklyDashboardWrapper: {
    width: "92%",
    alignSelf: "center",
    paddingTop: ms(4),
    paddingBottom: ms(8),
    // Keep below logging-flow overlays, but avoid Android elevation —
    // elevated siblings steal vertical pans on some OEMs (e.g. MIUI).
    zIndex: 1,
    elevation: 0,
  },
  pastAchievementsWrapper: {
    width: "92%",
    alignSelf: "center",
    paddingTop: ms(28),
    paddingBottom: ms(16),
    zIndex: 0,
    elevation: 0,
  },
  transparentBackground: {
    backgroundColor: "transparent",
  },
});
