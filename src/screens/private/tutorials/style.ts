import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";

/** Figma: every card is 343×190 with a 10pt radius. */
const CARD_ASPECT_RATIO = 343 / 190;
const CARD_RADIUS = 10;

export const tutorialsStyles = StyleSheet.create({
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: -5,
    paddingBottom: 48,
    gap: 16,
  },
  welcome: {
    gap: 12,
  },
  welcomeTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 18,
  },
  welcomeMessage: {
    color: Colors.light.white,
    opacity: 0.8,
    fontFamily: fonts.primary.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    width: "100%",
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: CARD_RADIUS,
    overflow: "hidden",
    backgroundColor: Colors.light.greybuttonBackground,
  },
  cardImage: {
    position: "absolute",
  },
  cardImageCover: {
    ...StyleSheet.absoluteFill,
  },
  /** Figma stacks three 20% black fills: 1 - 0.8³ ≈ 49% black. */
  cardDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.488)",
  },
  cardTitle: {
    position: "absolute",
    left: 15,
    right: 15,
    bottom: 14,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 14,
  },
  videoInfo: {
    position: "absolute",
    left: 15,
    bottom: 14,
    width: 205,
    gap: 6,
  },
  videoTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 14,
  },
  videoDuration: {
    color: Colors.light.graylightshade,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 10,
    textTransform: "uppercase",
  },
  progress: {
    gap: 8,
  },
  progressLabel: {
    color: Colors.light.graylightshade,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 16,
    textTransform: "uppercase",
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.graylightshade,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: Colors.light.green,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
  emptyText: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.regular,
    fontSize: 14,
    textAlign: "center",
    marginTop: 40,
  },
  videoModal: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
    justifyContent: "center",
  },
});
