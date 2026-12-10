import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { StyleSheet } from "react-native";

export const createTeamStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  // Figma "Create Team - Choose Team Name" (375×812): image block is 406 tall
  // = top 50% of the screen, drawn at 50% opacity with a dark overlay.
  heroPressArea: {
    ...StyleSheet.absoluteFill,
    height: "50%",
  },
  heroImage: {
    width: "100%",
    height: "100%",
    opacity: 0.5,
  },
  heroDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  // Figma shade: top 204 (25%), 273 tall (≈33.6%), solid from 2/3 down.
  bottomShade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "25%",
    height: "33.6%",
  },
  keyboardView: {
    flex: 1,
  },
  nameContent: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  inputWrap: {
    flex: 1,
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 8,
  },
  teamNamePlaceholder: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  teamNameCaret: {
    width: 2,
    height: 34,
    backgroundColor: Colors.light.green,
    marginRight: 2,
  },
  teamNamePlaceholderText: {
    color: "rgba(255, 255, 255, 0.35)",
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 0.5,
  },
  teamNameInput: {
    alignSelf: "center",
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 28,
    lineHeight: 34,
    textAlign: "center",
    letterSpacing: 0.5,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  nextButtonDisabled: {
    opacity: 0.45,
  },
  bannerContent: {
    flex: 1,
    paddingHorizontal: 16,
    top: -48,
  },
  bannerBody: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: 12,
  },
  carouselWrap: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  bannerCircle: {
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: Colors.light.darkgrey,
  },
  bannerImage: {
    width: "100%",
    height: "100%",
  },
  bannerBrightnessOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.light.white,
  },
  bannerDimOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(8, 26, 47, 0.55)",
  },
  swipeHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
    gap: 28,
  },
  swipeChevrons: {
    flexDirection: "row",
    alignItems: "center",
    gap: -2,
  },
  swipeCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  swipeArrows: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: -2,
  },
  swipeHintText: {
    marginTop: 12,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 13,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 16,
    gap: 12,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.calendarBg,
  },
  orText: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.regular,
    fontSize: 13,
  },
  bannerFooter: {
    paddingBottom: 8,
    gap: 12,
  },
});
