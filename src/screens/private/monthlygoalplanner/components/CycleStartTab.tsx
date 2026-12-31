import { fonts } from "@/assets/fonts";
import { CalendarGrid } from "@/components/molecules/CalendarGrid";
import PrimaryButton from "@/components/atoms/Primary-button";
import WarningModal from "@/components/atoms/WarningModal";
import { TopSpace } from "@/components/atoms/TopSpace";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import moment from "moment-hijri";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { localizeNumber } from "@/src/utils/localizeNumbers";
import { useStartEditCycleMutation } from "@/src/api/mutations/useStartEditCycle";
import { normalizeGoalCycleResponse } from "@/src/api/queries/useGetGoalCycleById";
import { ms } from "@/src/utils/responsive";

// ── Types ─────────────────────────────────────────────────────────────────────

type Props = {
  /** Called after init succeeds, with the id of the cycle init returned. */
  onCommit?: (
    startDate: string,
    endDate: string,
    cycleId: string | null,
  ) => void;
  onDateSelect?: (startDate: string, endDate: string) => void;
  /** Source-of-truth start date from API or parent (YYYY-MM-DD). */
  selectedStartDate?: string | null;
  /** Source-of-truth end date from API or parent (YYYY-MM-DD). */
  selectedEndDate?: string | null;
  /** Original cycle start date from the backend (YYYY-MM-DD). */
  backendStartDate?: string | null;
  /**
   * Earliest day a cycle may start (YYYY-MM-DD). Defaults to tomorrow; while a
   * running cycle is locked it is the day after that cycle ends.
   */
  minStartDate?: string | null;
};

// ── Component ─────────────────────────────────────────────────────────────────

export const CycleStartTab = ({
  onCommit,
  onDateSelect,
  selectedStartDate = null,
  selectedEndDate = null,
  backendStartDate = null,
  minStartDate = null,
}: Props) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const earliestStartDateString = useMemo(
    () => minStartDate ?? moment().add(1, "day").format("YYYY-MM-DD"),
    [minStartDate],
  );
  const [localCycleStartDate, setLocalCycleStartDate] = useState<string | null>(
    selectedStartDate,
  );
  const cycleStartDate =
    selectedStartDate ?? localCycleStartDate ?? earliestStartDateString;
  const [windowStartDate, setWindowStartDate] = useState<string>(
    selectedStartDate ?? earliestStartDateString,
  );
  const [changeCycleModalVisible, setChangeCycleModalVisible] = useState(false);
  // Figma: the auto-picked tomorrow for a new user has no box; it appears once
  // the user taps a day, or when a start date is already saved.
  const [hasPickedDate, setHasPickedDate] = useState(false);
  const showSelectedMarker = hasPickedDate || !!backendStartDate;
  const didApplyDefaultTomorrowRef = useRef(false);

  const { mutateAsync: startEditCycle, isPending: isStartEditCyclePending } =
    useStartEditCycleMutation();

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

  // ── Handlers ────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!selectedStartDate) return;
    setLocalCycleStartDate(selectedStartDate);
    setWindowStartDate(selectedStartDate);
  }, [selectedStartDate]);

  // No cycle to plan yet: pre-select the earliest day and show the footer range.
  useEffect(() => {
    if (didApplyDefaultTomorrowRef.current) return;
    if (selectedStartDate || backendStartDate) return;
    didApplyDefaultTomorrowRef.current = true;
    const start = earliestStartDateString;
    const end = moment(start, "YYYY-MM-DD")
      .add(27, "days")
      .format("YYYY-MM-DD");
    setLocalCycleStartDate(start);
    setWindowStartDate(start);
    onDateSelect?.(start, end);
  }, [
    backendStartDate,
    earliestStartDateString,
    onDateSelect,
    selectedStartDate,
  ]);

  const handleDayPress = useCallback(
    (dateString: string) => {
      // Before the earliest start (tomorrow, or after the running cycle) is not valid.
      if (
        moment(dateString, "YYYY-MM-DD").isBefore(
          earliestStartDateString,
          "day",
        )
      ) {
        return;
      }

      const endDate = moment(dateString, "YYYY-MM-DD")
        .add(27, "days")
        .format("YYYY-MM-DD");
      setHasPickedDate(true);
      setLocalCycleStartDate(dateString);
      setWindowStartDate(dateString);
      onDateSelect?.(dateString, endDate);
    },
    [earliestStartDateString, onDateSelect],
  );

  const goToPrevMonth = useCallback(() => {
    setWindowStartDate((prev) => {
      const earliest = earliestStartDateString;
      // Already at/before the earliest start — nowhere earlier is allowed.
      if (!moment(prev, "YYYY-MM-DD").isAfter(earliest, "day")) {
        return earliest;
      }
      const next = moment(prev, "YYYY-MM-DD")
        .subtract(1, "month")
        .format("YYYY-MM-DD");
      // Month step may jump before earliest — clamp so it stays reachable.
      if (moment(next, "YYYY-MM-DD").isBefore(earliest, "day")) {
        return earliest;
      }
      return next;
    });
  }, [earliestStartDateString]);

  const goToNextMonth = useCallback(() => {
    setWindowStartDate((prev) =>
      moment(prev, "YYYY-MM-DD").add(1, "month").format("YYYY-MM-DD"),
    );
  }, []);

  const canGoPrevMonth = useMemo(() => {
    // Disable when the window already starts on the earliest start day.
    return moment(windowStartDate, "YYYY-MM-DD").isAfter(
      earliestStartDateString,
      "day",
    );
  }, [earliestStartDateString, windowStartDate]);

  const commitCycle = useCallback(
    async (startDate: string) => {
      const endDate = moment(startDate, "YYYY-MM-DD")
        .add(27, "days")
        .format("YYYY-MM-DD");
      try {
        // Navigate only after the cycle init API succeeds.
        const response = await startEditCycle({ startDate });
        const cycle = normalizeGoalCycleResponse(response);
        onCommit?.(startDate, endDate, cycle?.id ?? null);
      } catch {
        // Error toast is handled by the mutation.
      }
    },
    [onCommit, startEditCycle],
  );

  const handleCommitPress = useCallback(() => {
    if (!cycleStartDate) return;

    const selectedDay = moment(cycleStartDate).format("YYYY-MM-DD");
    const backendDay = backendStartDate
      ? moment(backendStartDate).format("YYYY-MM-DD")
      : null;

    // Same as backend (or no backend date yet) → commit with no confirmation.
    if (!backendDay || backendDay === selectedDay) {
      void commitCycle(cycleStartDate);
      return;
    }

    setChangeCycleModalVisible(true);
  }, [backendStartDate, cycleStartDate, commitCycle]);

  const confirmChangeCycle = useCallback(() => {
    if (!cycleStartDate) return;
    setChangeCycleModalVisible(false);
    void commitCycle(cycleStartDate);
  }, [cycleStartDate, commitCycle]);

  const cancelChangeCycle = useCallback(() => {
    setChangeCycleModalVisible(false);
  }, []);

  // ── Derived values ──────────────────────────────────────────────────────────

  const windowStartMoment = moment(windowStartDate, "YYYY-MM-DD");
  const windowEndMoment = windowStartMoment.clone().add(27, "days");

  const cycleEndDateString =
    selectedEndDate ??
    (cycleStartDate
      ? moment(cycleStartDate, "YYYY-MM-DD")
          .add(27, "days")
          .format("YYYY-MM-DD")
      : null);

  // Figma: "starts tomorrow" when the chosen start is tomorrow; otherwise the
  // "upcoming … from X to Y" text. Year only when the cycle crosses into a new year.
  const tomorrowDateString = moment().add(1, "day").format("YYYY-MM-DD");
  const startsTomorrow = cycleStartDate === tomorrowDateString;
  const [descriptionStartLabel, descriptionEndLabel] = (() => {
    if (!cycleStartDate || !cycleEndDateString) return [null, null];
    const start = moment(cycleStartDate, "YYYY-MM-DD");
    const end = moment(cycleEndDateString, "YYYY-MM-DD");
    const dayFmt = i18n.language === "ar" ? "D MMMM" : "MMM D";
    const fmt = start.year() === end.year() ? dayFmt : `${dayFmt}, YYYY`;
    return [start, end].map((m) =>
      localizeNumber(
        m.clone().locale(i18n.language).format(fmt),
        i18n.language,
      ),
    );
  })();

  // Gregorian range for the currently displayed 28-day window.
  const monthRangeLabel = (() => {
    const dayFmt = i18n.language === "ar" ? "D MMMM" : "MMM D";
    // Year only when the window crosses into a new year.
    const rangeFmt =
      windowStartMoment.year() === windowEndMoment.year()
        ? dayFmt
        : `${dayFmt}, YYYY`;
    const startFmt = windowStartMoment
      .clone()
      .locale(i18n.language)
      .format(rangeFmt)
      .toUpperCase();
    const endLabel = windowEndMoment
      .clone()
      .locale(i18n.language)
      .format(rangeFmt)
      .toUpperCase();
    return localizeNumber(`${startFmt}  –  ${endLabel}`, i18n.language);
  })();

  const hijriRangeLabel = (() => {
    const startMonthNum = windowStartMoment.iMonth();
    const endMonthNum = windowEndMoment.iMonth();
    if (!Number.isFinite(startMonthNum) || !Number.isFinite(endMonthNum)) {
      return null;
    }
    const endYear = localizeNumber(windowEndMoment.iYear(), i18n.language);
    // Figma: "Jum. I - Jum. II 1445" (year once at end when months differ)
    if (
      startMonthNum === endMonthNum &&
      windowStartMoment.iYear() === windowEndMoment.iYear()
    ) {
      return `${localizedHijriMonths[startMonthNum]} ${endYear}`;
    }
    return `${localizedHijriMonths[startMonthNum]} - ${localizedHijriMonths[endMonthNum]} ${endYear}`;
  })();

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <Text
        style={[
          styles.description,
          i18n.language === "ar" && { textAlign: "right" },
        ]}
      >
        {startsTomorrow || !descriptionStartLabel ? (
          t("monthlyGoalPlanner.cycleStartTomorrowDescription")
        ) : (
          <>
            {t("monthlyGoalPlanner.cycleStartUpcomingDescriptionStart")}
            <Text style={styles.descriptionHighlight}>
              {descriptionStartLabel}
            </Text>
            {t("monthlyGoalPlanner.cycleStartUpcomingDescriptionEnd")}
            <Text style={styles.descriptionHighlight}>
              {descriptionEndLabel}
            </Text>
            .
          </>
        )}
      </Text>
      {/* Figma: 20 between the cycle text and the calendar. */}
      <TopSpace top={ms(20)} />

      {/* ── Month nav top bar ── */}
      <View style={styles.topBar}>
        <View style={styles.monthNav}>
          <TouchableOpacity
            onPress={goToPrevMonth}
            style={styles.navBtn}
            activeOpacity={0.7}
            disabled={!canGoPrevMonth}
          >
            <Ionicons
              name={i18n.language === "ar" ? "chevron-forward" : "chevron-back"}
              size={ms(15)}
              color={canGoPrevMonth ? Colors.light.white : Colors.light.grey}
            />
          </TouchableOpacity>

          <View style={styles.monthNavCenter}>
            <Text style={styles.rangeLabel}>{monthRangeLabel}</Text>
          </View>

          <TouchableOpacity
            onPress={goToNextMonth}
            style={styles.navBtn}
            activeOpacity={0.7}
          >
            <Ionicons
              name={i18n.language === "ar" ? "chevron-back" : "chevron-forward"}
              size={ms(15)}
              color={Colors.light.white}
            />
          </TouchableOpacity>
        </View>
        {hijriRangeLabel ? (
          <Text style={styles.hijriLabel}>{hijriRangeLabel}</Text>
        ) : null}
      </View>

      {/* ── Calendar grid ── */}
      <CalendarGrid
        mode="cycle_start"
        borderBottomLeftRadius={ms(12)}
        borderBottomRightRadius={ms(12)}
        currentDate={windowStartDate}
        windowStartDate={windowStartDate}
        windowEndDate={windowEndMoment.format("YYYY-MM-DD")}
        selectedDate={
          showSelectedMarker ? (cycleStartDate ?? undefined) : undefined
        }
        // Planner design: selected start day has the fill only, no outline.
        showSelectedBorder={false}
        endDate={cycleEndDateString ?? undefined}
        minDate={earliestStartDateString}
        onDayPress={handleDayPress}
        // Figma: no text under the calendar, 20 under the last row.
      />

      <TopSpace top={ms(32)} />
      <PrimaryButton
        size="compact"
        text={t("monthlyGoalPlanner.commit")}
        isLoading={isStartEditCyclePending}
        disabled={isStartEditCyclePending || !cycleStartDate}
        style={[
          styles.commitButton,
          // Figma: 40 from the screen bottom, never inside the home indicator.
          { marginBottom: Math.max(insets.bottom, ms(40)) },
        ]}
        onPress={handleCommitPress}
      />

      <WarningModal
        visible={changeCycleModalVisible}
        title={t("monthlyGoalPlanner.changeCycleStartModalTitle")}
        message={t("monthlyGoalPlanner.changeCycleStartModalMessage")}
        primaryButtonText={t("monthlyGoalPlanner.changeCycleStartYes")}
        secondaryButtonText={t("monthlyGoalPlanner.changeCycleStartNo")}
        primaryButtonVariant="green"
        primaryButtonSize="modal"
        onPrimaryPress={confirmChangeCycle}
        onSecondaryPress={cancelChangeCycle}
        onBackdropPress={cancelChangeCycle}
        primaryButtonStyle={styles.modalPrimaryButton}
      />
    </>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  description: {
    fontSize: ms(14),
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    letterSpacing: 0,
    lineHeight: ms(20),
  },
  descriptionHighlight: {
    fontFamily: fonts.primary.bold,
    fontWeight: "600",
  },
  topBar: {
    backgroundColor: Colors.light.calendarBg,
    borderTopLeftRadius: ms(12),
    borderTopRightRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingTop: ms(16),
    paddingBottom: ms(4),
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: ms(8),
    gap: ms(12),
    alignSelf: "center",
  },
  monthNavCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  rangeLabel: {
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  hijriLabel: {
    color: Colors.light.grey,
    fontSize: ms(12),
    fontFamily: fonts.primary.medium,
    textAlign: "center",
    marginTop: ms(8),
    fontWeight: "500",
  },
  navBtn: {
    padding: ms(4),
  },
  commitButton: {
    // Pushes COMMIT to the bottom; the TopSpace above keeps a 32 minimum gap.
    marginTop: "auto",
    width: "90%",
    alignSelf: "center",
    minHeight: ms(40),
    paddingVertical: ms(8),
  },
  modalPrimaryButton: {
    alignSelf: "center",
  },
});
