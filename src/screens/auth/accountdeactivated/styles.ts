import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";

/**
 * Account Deactivated. Spacing is the Figma frame 5112:2686 (375×812, measured below the 44pt status bar); the
 * screen wrapper already pads 16 at the sides.
 */
export const accountStatusStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
  titleText: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(24),
      lineHeight: ms(29),
      color: Colors.light.white,
      textAlign: "center",
    }),
    marginTop: ms(91),
    marginHorizontal: ms(18),
  },
  icon: {
    marginTop: ms(48),
  },
  messageText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    lineHeight: ms(21),
    textAlign: "center",
    marginTop: ms(74),
    marginHorizontal: ms(4),
  },
  bottomSection: {
    paddingHorizontal: ms(12),
    paddingBottom: ms(83),
  },
  redirectText: {
    color: Colors.light.dullWhite,
    fontFamily: fonts.primary.regular,
    fontSize: ms(12),
    lineHeight: ms(14),
    textAlign: "center",
    marginTop: ms(13),
  },
});
