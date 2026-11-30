import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import type {
  ProphetDawoodFastDayProgress,
  ProphetDawoodFastDayState,
} from "@/src/screens/private/goalprogressloggingscreen/prophetDawoodFastsWeeklyData";
import { ms } from "@/src/utils/responsive";

export function shouldShowTodayBackground(
  day: ProphetDawoodFastDayProgress,
): boolean {
  return day.isToday;
}

export function getDayLabelTextStyle(
  day: ProphetDawoodFastDayProgress,
  isSelected: boolean,
) {
  const { state, isToday } = day;

  if (state === "goalAchieved") {
    return prophetDawoodFastDayLabelStyles.dayLabelBlurred;
  }

  if (isToday) {
    // Design: Today / Today Disable / Planned Today / Fasted Today → bold white.
    return prophetDawoodFastDayLabelStyles.dayLabelToday;
  }

  if (isSelected) {
    return prophetDawoodFastDayLabelStyles.dayLabelActive;
  }

  switch (state as ProphetDawoodFastDayState) {
    case "completed":
    case "planned":
    case "plannedToday":
    case "missed":
      return prophetDawoodFastDayLabelStyles.dayLabelMuted;
    case "disabledPast":
      return prophetDawoodFastDayLabelStyles.dayLabelPastNeutral;
    case "pastNeutral":
    case "future":
    case "today":
    case "todayDisabled":
      return prophetDawoodFastDayLabelStyles.dayLabelInactive;
    default:
      return prophetDawoodFastDayLabelStyles.dayLabelMuted;
  }
}

export const prophetDawoodFastDayLabelStyles = StyleSheet.create({
  dayItemTodayBackground: {
    backgroundColor: Colors.light.dayProgressCardBg,
    borderRadius: ms(8),
    paddingVertical: ms(4),
    paddingHorizontal: ms(3),
  },
  dayLabelWrapper: {
    marginTop: ms(4),
    paddingHorizontal: ms(5),
    paddingVertical: ms(2),
    borderRadius: ms(4),
    minWidth: ms(28),
    alignItems: "center",
  },
  dayLabelToday: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
  },
  dayLabelActive: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
  },
  dayLabelMuted: {
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    textAlign: "center",
  },
  dayLabelInactive: {
    color: Colors.light.graylightshade,
    fontSize: ms(10),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    textAlign: "center",
  },
  dayLabelPastNeutral: {
    color: Colors.light.calendarBg,
    fontSize: ms(10),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    textAlign: "center",
  },
  dayLabelBlurred: {
    color: Colors.light.graylightshade,
    fontSize: ms(10),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    textAlign: "center",
    opacity: 0.35,
  },
});
