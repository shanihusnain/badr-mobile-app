import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";
import { ms } from "@/src/utils/responsive";

export const redeemGiftStyles = StyleSheet.create({
  container: {
    flex: 1,
    
    justifyContent: "flex-start",
    //paddingHorizontal: 24,
    //paddingHorizontal: 24,
  },
  iconContainer: {
    marginBottom: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  moonimage: {
    width: 80,
    height: 80,
    marginBottom: ms(16),
  },
  content: {
    // flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(24),
      letterSpacing: ms(1),
    }),
    color: Colors.light.white,
    marginBottom: ms(19),
    textAlign: "center",
  },
  subtitle: {
    color: Colors.light.white,
    opacity: 0.8,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    textAlign: "center",
    marginBottom: ms(50),
  },
  inputWrapper: {
    width: "100%",
    marginBottom: 32,
  },
  inputLabel: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    marginBottom: 8,
  },
  inputBox: {
    backgroundColor: Colors.light.calendarBg,
    borderRadius: 8,
    height: 48,
    paddingHorizontal: 16,
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
  },
  customInputStyle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
  },
  customLabelStyle: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    marginBottom: 8,
  },
  inactiveButton: {
    backgroundColor: Colors.light.redeemgiftbuttoncolor,
  },
  inactiveButtonText: {
    color: Colors.light.white,
  },
  applyButton: {
    backgroundColor: "#8c94a1", // As shown in mockup (greyish blue)
    width: "100%",
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  applyButtonActive: {
    backgroundColor: Colors.light.green,
  },
  applyButtonText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(14),
    letterSpacing: 0.5,
  },
});
