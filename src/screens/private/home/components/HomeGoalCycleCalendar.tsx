import { fonts } from "@/assets/fonts";
import { CalendarGrid } from "@/components/molecules/CalendarGrid";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import moment from "moment-hijri";
import { useMemo } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { localizeNumber } from "@/src/utils/localizeNumbers";
import { ms, s } from "@/src/utils/responsive";

type Props = {
  visible: boolean;
  /** Currently open home day (YYYY-MM-DD). */
  selectedDate: string;
  /** First day of the goal cycle. The calendar always shows the 28 days from this date. */
  cycleStartDate?: string | null;
  /** Latest day the user can open. */
  maxDate: string;
  onSelectDate: (date: string) => void;
  onClose: () => void;
};

export function HomeGoalCycleCalendar({
  visible,
  selectedDate,
  cycleStartDate,
  maxDate,
  onSelectDate,
  onClose,
}: Props) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  const windowStart = useMemo(() => {
    if (cycleStartDate) return cycleStartDate.slice(0, 10);
    return moment(maxDate, "YYYY-MM-DD")
      .subtract(27, "days")
      .format("YYYY-MM-DD");
  }, [cycleStartDate, maxDate]);

  const windowEnd = useMemo(
    () =>
      moment(windowStart, "YYYY-MM-DD").add(27, "days").format("YYYY-MM-DD"),
    [windowStart],
  );

  const localizedHijriMonths = useMemo(
    () => [
      t("monthlyGoalPlanner.hijriMonthsShort.muh"),
      t("monthlyGoalPlanner.hijriMonthsShort.saf"),
      t("monthlyGoalPlanner.hijriMonthsShort.rabI"),
      t("monthlyGoalPlanner.hijriMonthsShort.rabII"),
      t("monthlyGoalPlanner.hijriMonthsShort.jumI"),
      t("monthlyGoalPlanner.hijriMonthsShort.jumII"),
      t("monthlyGoalPlanner.hijriMonthsShort.raj"),
      t("monthlyGoalPlanner.hijriMonthsShort.sha"),
      t("monthlyGoalPlanner.hijriMonthsShort.ram"),
      t("monthlyGoalPlanner.hijriMonthsShort.shaw"),
      t("monthlyGoalPlanner.hijriMonthsShort.dhulQ"),
      t("monthlyGoalPlanner.hijriMonthsShort.dhulH"),
    ],
    [t],
  );

  const rangeLabel = useMemo(() => {
    const start = moment(windowStart, "YYYY-MM-DD");
    const end = moment(windowEnd, "YYYY-MM-DD");
    const dayFmt = start.year() === end.year() ? "MMM D" : "MMM D, YYYY";
    const startFmt = start.clone().locale("en").format(dayFmt).toUpperCase();
    const endFmt = end.clone().locale("en").format(dayFmt).toUpperCase();
    return localizeNumber(`${startFmt} - ${endFmt}`, i18n.language);
  }, [i18n.language, windowEnd, windowStart]);

  const hijriRangeLabel = useMemo(() => {
    const start = moment(windowStart, "YYYY-MM-DD");
    const end = moment(windowEnd, "YYYY-MM-DD");
    const startMonth = start.iMonth();
    const endMonth = end.iMonth();
    if (!Number.isFinite(startMonth) || !Number.isFinite(endMonth)) return null;
    const endYear = localizeNumber(end.iYear(), i18n.language);
    if (startMonth === endMonth && start.iYear() === end.iYear()) {
      return `${localizedHijriMonths[startMonth]} ${endYear}`;
    }
    return `${localizedHijriMonths[startMonth]} - ${localizedHijriMonths[endMonth]} ${endYear}`;
  }, [i18n.language, localizedHijriMonths, windowEnd, windowStart]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { marginTop: insets.top }]}
          onPress={() => {}}
        >
          <View style={styles.topBar}>
            <View style={styles.monthNav}>
              <View style={styles.navBtn}>
                <Ionicons
                  name={
                    i18n.language === "ar" ? "chevron-forward" : "chevron-back"
                  }
                  size={ms(18)}
                  color={Colors.light.white}
                />
              </View>
              <Text style={styles.rangeLabel}>{rangeLabel}</Text>
              <View style={styles.navBtn}>
                <Ionicons
                  name={
                    i18n.language === "ar" ? "chevron-back" : "chevron-forward"
                  }
                  size={ms(18)}
                  color={Colors.light.white}
                />
              </View>
            </View>
            {hijriRangeLabel ? (
              <Text style={styles.hijriLabel}>{hijriRangeLabel}</Text>
            ) : null}
          </View>
          <CalendarGrid
            mode="cycle_start"
            borderBottomLeftRadius={ms(12)}
            borderBottomRightRadius={ms(12)}
            currentDate={windowStart}
            windowStartDate={windowStart}
            windowEndDate={windowEnd}
            selectedDate={selectedDate}
            minDate={windowStart}
            maxDate={maxDate}
            showSelectedBorder={false}
            selectedCycleStartMarkerStyle={{ width: ms(34), height: s(48) }}
            selectedCycleStartHijriStyle={{ color: Colors.light.white }}
            cycleStartTopPadding={ms(22)}
            cycleStartRowGap={ms(3)}
            onDayPress={(date) => {
              if (date < windowStart || date > maxDate || date > windowEnd) {
                return;
              }
              onSelectDate(date);
              onClose();
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  card: {
    width: "100%",
    alignSelf: "stretch",
    borderBottomLeftRadius: ms(12),
    borderBottomRightRadius: ms(12),
    overflow: "hidden",
    backgroundColor: Colors.light.calendarBg,
  },
  topBar: {
    backgroundColor: Colors.light.calendarBg,
    paddingHorizontal: ms(8),
    paddingTop: ms(14),
    paddingBottom: ms(2),
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rangeLabel: {
    flex: 1,
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.bold,
    fontWeight: "600",
    textAlign: "center",
   
  },
  hijriLabel: {
    color: Colors.light.grey,
    fontSize: ms(14),
    lineHeight: ms(18),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    textAlign: "center",
    marginTop: ms(3),
  },
  navBtn: {
    width: ms(32),
    height: ms(32),
    alignItems: "center",
    justifyContent: "center",
  },
});
