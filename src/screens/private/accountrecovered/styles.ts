import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";

/**
 * Account Recovered (Figma 5116:1928, 375×812): the welcome artwork with the text and
 * button at the bottom, 50pt in from each side, 10pt above the home indicator.
 */
export const accountRecoveredStyles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: ms(50),
    paddingBottom: ms(10),
  },
  /** One line, Figma forced small caps. */
  titleText: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(26),
      lineHeight: ms(31),
      letterSpacing: ms(1.5),
      color: Colors.light.goldenBright,
      textAlign: "center",
    }),
  },
  messageText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(15),
    lineHeight: ms(20),
    letterSpacing: ms(0.3),
    textAlign: "center",
    marginTop: ms(4),
  },
  button: {
    marginTop: ms(20),
  },
});
