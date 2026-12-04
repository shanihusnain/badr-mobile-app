import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { StyleSheet } from "react-native";

export const createTeamStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  heroPressArea: {
    ...StyleSheet.absoluteFill,
    height: "42%",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  bottomShade: {
    ...StyleSheet.absoluteFill,
    top: "15%",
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
  teamNameInput: {
    alignSelf: "center",
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 28,
    lineHeight: 34,
    textAlign: "left",
    letterSpacing: 0.5,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  nextButtonDisabled: {
    opacity: 0.45,
  },
});
