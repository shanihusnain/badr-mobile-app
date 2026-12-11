import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";
import { ms } from "@/src/utils/responsive";

export const myAccountStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  container: {
    flex: 1,
    //paddingHorizontal: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 48,
    marginBottom: 36,
  },
  headerTitleContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: -1,
  },
  headerTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: 16,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.greybuttonversion,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: 14,
    letterSpacing: 0.2,
    textTransform: "uppercase",
    marginBottom: 16,
    marginTop: 8,
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    backgroundColor: Colors.light.ibadahProgressCardBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 14,
  },
  listIconContainer: {
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    width: 24,
    opacity: 0.6,
  },
  listItemInfo: {
    flex: 1,
  },
  listItemTitle: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(14),
    }),
    color: Colors.light.white,
  },
  listItemSubtitle: {
    color: Colors.light.grey,
    fontFamily: fonts.primary.regular,
    fontSize: 12,
    marginTop: 2,
  },
});
