import type { TextStyle } from "react-native";
import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { ms } from "@/src/utils/responsive";

/**
 * Shared heading for My Progress, the week fraction, Past Goal Achievements,
 * and Learn More. Change size, weight, or color here.
 */
export const progressSectionHeadingText: TextStyle = {
  color: Colors.light.white,
  fontFamily: fonts.primary.medium,
  fontWeight: "500",
  fontSize: ms(17),
  lineHeight: ms(20),
};

/** Date-range chevron on the weekly dashboard and past achievements. */
export const PROGRESS_DATE_NAV_ARROW_SIZE = ms(20);

/** Date range between the arrows on the weekly dashboard and past achievements. */
export const progressDateRangeText: TextStyle = {
  color: Colors.light.white,
  fontFamily: fonts.primary.medium,
  fontWeight: "500",
  fontSize: ms(14),
  lineHeight: ms(20),
  textAlign: "center",
};
