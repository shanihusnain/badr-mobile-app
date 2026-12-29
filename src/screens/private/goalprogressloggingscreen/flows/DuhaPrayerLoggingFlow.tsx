import React, { useCallback, useMemo, useState } from "react";
import { Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { GoalData } from "../../home/components/goalsData";
import { DateStep } from "../components/DateStep";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import { PrayerQuantityInputStep } from "../components/PrayerQuantityInputStep";
import {
  StartTimeStep,
  DurationStep,
  getCurrentStartTimeParts,
  isDurationEntered,
  minutesToStartTimeParts,
  parseFlexibleTimeToStartTimeParts,
  startTimePartsToMinutes,
} from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import {
  styles as commonStyles,
  FLOW_CARD_HEIGHT,
} from "../components/DailyProgressLogging.styles";
import { fonts } from "@/assets/fonts";
import type { ProgressLogEntry } from "../types";
import { useOptionalPrayerGoalFrameContext } from "../prayerGoalFrameContext";
import {
  formatPrayerGoalFlowCardLabel,
  getPrayerFrameAchievementLabel,
  prayerFrameShowsInsights,
} from "@/src/utils/prayerGoalFrameMap";
import { resolvePrayerTypeFromGoalId } from "@/src/utils/prayerGoalMap";
import { useLogDuhaPrayerGoal } from "@/src/api/mutations/useLogDuhaPrayerGoal";
import { useSinglePrayerDayDetailPrefill } from "../hooks/useSinglePrayerDayDetailPrefill";
import type { SinglePrayerDayDetailPrefill } from "@/src/utils/prayerDayDetailPrefill";
import {
  AddLoggingFlowIcon,
  CalendarFlippingIcon,
  FlowCardDuhaPrayerIcon,
  WhiteClockIcon,
  WhitePrayerMatIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";
import { useGetDashboardDataForDate } from "@/src/api/queries/useGetDashboardDataForDate";
import { useSyncBrowseWeekToDate } from "../weeklyBrowseFrameContext";

type DuhaPrayerStepId =
  | "date"
  | "prayers-quantity"
  | "start-time"
  | "time-spent";
const STEPS: DuhaPrayerStepId[] = [
  "date",
  "prayers-quantity",
  "start-time",
  "time-spent",
];

type Props = {
  goalData: GoalData;
  onLogComplete?: (entry: ProgressLogEntry) => void;
};

type FlowMode = "collapsed" | "active";

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");
const toCalendarDate = (value: string) => {
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : moment(value).format("YYYY-MM-DD");
};

export default function DuhaPrayerLoggingFlow({
  goalData,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const { mutateAsync: logDuha, isPending: isLogging } = useLogDuhaPrayerGoal();

  const [flowMode, setFlowMode] = useState<FlowMode>("collapsed");
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  useSyncBrowseWeekToDate(selectedDate);
  const [prayersCount, setPrayersCount] = useState("1");
  const [startHour, setStartHour] = useState(
    () => getCurrentStartTimeParts().hour,
  );
  const [startMinute, setStartMinute] = useState(
    () => getCurrentStartTimeParts().minute,
  );
  const [startPeriod, setStartPeriod] = useState<"am" | "pm">(
    () => getCurrentStartTimeParts().period,
  );
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [durationHours, setDurationHours] = useState("0");
  const [durationMinutes, setDurationMinutes] = useState("0");

  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const frame = prayerFrame?.frame;
  const frameLoading =
    prayerFrame?.isLoading || (!frame && !prayerFrame?.isError);
  const prayerType = resolvePrayerTypeFromGoalId(goalData.id) ?? "DUHA";
  const { data: dashboardForDate } = useGetDashboardDataForDate(
    flowMode === "active" ? selectedDate : "",
  );
  const duhaStartTime = useMemo(() => {
    const timeline = dashboardForDate?.prayerTimesCard?.timeline;
    if (!Array.isArray(timeline)) return null;

    const duhaItem = timeline.find(({ key, label }) => {
      const normalizedKey = String(key ?? "")
        .trim()
        .toLowerCase();
      const normalizedLabel = String(label ?? "")
        .trim()
        .toLowerCase();
      return (
        normalizedKey === "duha" || normalizedLabel.includes("duha")
      );
    });
    const explicitStart = parseFlexibleTimeToStartTimeParts(duhaItem?.time);
    if (explicitStart) return explicitStart;

    const sunriseItem = timeline.find(({ key, label }) => {
      const normalizedKey = String(key ?? "")
        .trim()
        .toLowerCase();
      const normalizedLabel = String(label ?? "")
        .trim()
        .toLowerCase();
      return (
        normalizedKey === "sunrise" ||
        normalizedKey === "shurooq" ||
        normalizedLabel.includes("sunrise")
      );
    });
    const sunriseTime = parseFlexibleTimeToStartTimeParts(sunriseItem?.time);
    return sunriseTime
      ? minutesToStartTimeParts(startTimePartsToMinutes(sunriseTime) + 15)
      : null;
  }, [dashboardForDate?.prayerTimesCard?.timeline]);

  const applyDayDetailPrefill = useCallback(
    (prefill: SinglePrayerDayDetailPrefill) => {
      setPrayersCount(prefill.count);
      const startParts = prefill.hasExistingLog ? prefill : duhaStartTime;
      if (startParts) {
        setStartHour(startParts.startHour ?? startParts.hour);
        setStartMinute(startParts.startMinute ?? startParts.minute);
        setStartPeriod(startParts.startPeriod ?? startParts.period);
      } else {
        setStartHour(prefill.startHour);
        setStartMinute(prefill.startMinute);
        setStartPeriod(prefill.startPeriod);
      }
      setDurationHours(prefill.durationHours);
      setDurationMinutes(prefill.durationMinutes);
    },
    [duhaStartTime],
  );

  const { dayDetailLoadingState } = useSinglePrayerDayDetailPrefill({
    prayerType,
    selectedDate,
    enabled: flowMode === "active",
    onPrefill: applyDayDetailPrefill,
  });

  const cycleStartHijri = frame?.cycle?.cycleStart
    ? toCalendarDate(frame.cycle.cycleStart)
    : undefined;
  const cycleEndHijri = frame?.cycle?.cycleEnd
    ? toCalendarDate(frame.cycle.cycleEnd)
    : undefined;

  const goalLabel = formatPrayerGoalFlowCardLabel(frame?.goal.label ?? "---");

  const badgeStatus = useMemo(() => {
    if (!frame) {
      return {
        text: "---",
        type: "in-progress" as const,
      };
    }
    return getPrayerFrameAchievementLabel(frame, t);
  }, [frame, t]);

  const showInsights = frame ? prayerFrameShowsInsights(frame) : false;
  const isFullyAchieved = (frame?.goal.achievementPct ?? 0) >= 100;
  const quantityValue = parseInt(prayersCount || "0", 10) || 0;

  const todayString = toDateString(new Date());
  const maxSelectableDate = cycleEndHijri
    ? cycleEndHijri < todayString
      ? cycleEndHijri
      : todayString
    : todayString;

  React.useEffect(() => {
    if (!cycleStartHijri) return;
    const minDate =
      cycleStartHijri <= maxSelectableDate
        ? cycleStartHijri
        : maxSelectableDate;
    setSelectedDate((prev) => {
      if (prev < minDate) return minDate;
      if (prev > maxSelectableDate) return maxSelectableDate;
      return prev;
    });
  }, [cycleStartHijri, maxSelectableDate]);

  const currentStep = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
  );

  const formatStartTimeForApi = () => {
    const hourNum = parseInt(startHour || "0", 10) || 0;
    const minuteNum = parseInt(startMinute || "0", 10) || 0;

    let hour24 = hourNum % 12;
    if (startPeriod === "pm") hour24 += 12;

    const hh = String(Math.max(0, hour24)).padStart(2, "0");
    const mm = String(Math.max(0, minuteNum)).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const buildDurationMinutesForApi = () => {
    const h = parseInt(durationHours || "0", 10) || 0;
    const m = parseInt(durationMinutes || "0", 10) || 0;
    return h * 60 + m;
  };

  const shiftDate = (direction: -1 | 1) => {
    const next = moment(selectedDate, "YYYY-MM-DD")
      .add(direction, "days")
      .format("YYYY-MM-DD");

    if (cycleStartHijri && direction === -1 && next < cycleStartHijri) return;
    if (direction === 1 && next > maxSelectableDate) return;

    setSelectedDate(next);
  };

  const resetFlow = useCallback(() => {
    const now = duhaStartTime ?? getCurrentStartTimeParts();
    setFlowMode("collapsed");
    setStepIndex(0);
    setSelectedDate(toDateString(new Date()));
    setPrayersCount("1");
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setDurationHours("0");
    setDurationMinutes("0");
    setIsPeriodDropdownOpen(false);
  }, [duhaStartTime]);

  const handleConfirm = () => {
    if (isLogging || dayDetailLoadingState || quantityValue < 1) return;

    const run = async () => {
      const payload = {
        date: selectedDate,
        count: quantityValue,
        startTime: formatStartTimeForApi(),
        durationMinutes: buildDurationMinutesForApi(),
      };

      try {
        await logDuha(payload);
        await prayerFrame?.refetch();

        onLogComplete?.({
          type: "duha-prayer",
          goalId: goalData.id,
          date: selectedDate,
          prayersCount,
          startTime: payload.startTime,
          durationMinutes: payload.durationMinutes,
        } as any);
        resetFlow();
      } catch {
        // onError handler already shows toast.
      }
    };

    void run();
  };

  const handleBack = () => {
    if (stepIndex === 0) {
      resetFlow();
      return;
    }
    setStepIndex((index) => index - 1);
  };

  const handleForward = () => {
    if (dayDetailLoadingState) return;
    if (currentStep === "prayers-quantity" && quantityValue < 1) return;
    if (!isLastStep) setStepIndex((index) => index + 1);
  };

  const handleOpenFlow = useCallback(() => {
    if (frameLoading || isFullyAchieved) return;
    setFlowMode("active");
  }, [frameLoading, isFullyAchieved]);

  const getStepHeader = (step: DuhaPrayerStepId) => {
    switch (step) {
      case "date":
        return {
          icon: <CalendarFlippingIcon size={ms(24)} />,
          label: "Which day are you logging for?",
        };
      case "prayers-quantity":
        return {
          icon: <WhitePrayerMatIcon size={ms(26)} />,
          label: "How many 2-rak'ah prayers did you pray?",
        };
      case "start-time":
        return {
          icon: <WhiteClockIcon size={ms(26)} />,
          label: "Enter start time.",
        };
      case "time-spent":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label: "Enter time spent.",
        };
    }
  };

  const renderStepContent = (step: DuhaPrayerStepId) => {
    switch (step) {
      case "date":
        return (
          <DateStep
            dateLabel={dateLabel}
            selectedDate={selectedDate}
            todayString={todayString}
            minSelectableDate={cycleStartHijri}
            maxSelectableDate={maxSelectableDate}
            onShiftDate={shiftDate}
            styles={commonStyles}
          />
        );
      case "prayers-quantity":
        return (
          <PrayerQuantityInputStep
            quantity={prayersCount}
            setQuantity={setPrayersCount}
            styles={commonStyles}
          />
        );
      case "start-time":
        return (
          <StartTimeStep
            startHour={startHour}
            setStartHour={setStartHour}
            startMinute={startMinute}
            setStartMinute={setStartMinute}
            startPeriod={startPeriod}
            setStartPeriod={setStartPeriod}
            isPeriodDropdownOpen={isPeriodDropdownOpen}
            setIsPeriodDropdownOpen={setIsPeriodDropdownOpen}
            styles={commonStyles}
          />
        );
      case "time-spent":
        return (
          <DurationStep
            durationHours={durationHours}
            setDurationHours={setDurationHours}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            styles={commonStyles}
          />
        );
    }
  };

  const stepHeader = getStepHeader(currentStep);

  return (
    <>
      {flowMode === "active" && <LoggingBackdrop />}
      {flowMode === "active" && (
        <TouchableOpacity
          style={commonStyles.cancelButton}
          onPress={resetFlow}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={ms(20)} color={Colors.light.white} />
        </TouchableOpacity>
      )}

      <View style={commonStyles.section}>
        <Text
          style={[
            commonStyles.sectionTitle,
            flowMode === "active" && commonStyles.sectionTitleAboveOverlay,
          ]}
        >
          {t("progressLogging.myProgress")}
        </Text>

        <View style={commonStyles.cardAnchor}>
          {flowMode === "collapsed" ? (
            <View style={localStyles.summaryCard}>
              <View style={localStyles.summaryBody}>
                <View
                  style={[
                    localStyles.badge,
                    badgeStatus.type === "completed"
                      ? localStyles.badgeCompleted
                      : badgeStatus.type === "not-started"
                        ? localStyles.badgeNotStarted
                        : localStyles.badgeInProgress,
                    { alignSelf: "flex-start" },
                  ]}
                >
                  <Text
                    style={[
                      localStyles.badgeText,
                      badgeStatus.type === "completed"
                        ? localStyles.badgeTextCompleted
                        : badgeStatus.type === "not-started"
                          ? localStyles.badgeTextNotStarted
                          : localStyles.badgeTextInProgress,
                    ]}
                  >
                    {badgeStatus.text}
                  </Text>
                </View>
                <View style={localStyles.summaryTitleRow}>
                  <View style={localStyles.summaryIconCircle}>
                    <FlowCardDuhaPrayerIcon
                      color={Colors.light.white}
                      size={ms(22)}
                    />
                  </View>
                  <Text
                    style={[
                      localStyles.summaryTitle,
                      frameLoading && localStyles.loadingPlaceholderText,
                    ]}
                    numberOfLines={2}
                  >
                    {goalLabel}
                  </Text>
                </View>
              </View>

              <View style={localStyles.footerRow}>
                {showInsights ? (
                  <TouchableOpacity
                    style={localStyles.insightsBtn}
                    onPress={prayerFrame?.openInsights}
                    activeOpacity={0.8}
                  >
                    <Text style={localStyles.insightsText}>VIEW INSIGHTS</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={ms(22)}
                      color={Colors.light.white}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  localStyles.addButton,
                  (frameLoading || isFullyAchieved) &&
                    localStyles.addButtonDisabled,
                ]}
                onPress={handleOpenFlow}
                activeOpacity={0.8}
                disabled={frameLoading || isFullyAchieved}
              >
                <AddLoggingFlowIcon size={ms(31)} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={commonStyles.flowCardLayer}>
              <FlowCard
                headerIcon={stepHeader.icon}
                headerLabel={stepHeader.label}
                onBack={handleBack}
                onForward={handleForward}
                onConfirm={handleConfirm}
                canGoForward={
                  !dayDetailLoadingState &&
                  !isLastStep &&
                  !(currentStep === "prayers-quantity" && quantityValue < 1)
                }
                canGoBack={stepIndex > 0}
                canConfirm={
                  isLastStep &&
                  !dayDetailLoadingState &&
                  !isLogging &&
                  quantityValue >= 1 &&
                  isDurationEntered(durationHours, durationMinutes)
                }
                isConfirmLoading={isLogging}
                styles={commonStyles}
                style={commonStyles.inPlaceFlowCard}
              >
                {renderStepContent(currentStep)}
              </FlowCard>
            </View>
          )}
        </View>
      </View>
    </>
  );
}

const localStyles = StyleSheet.create({
  summaryCard: {
    backgroundColor: Colors.light.green,
    borderRadius: ms(8),
    padding: ms(16),
    gap: ms(12),
    height: FLOW_CARD_HEIGHT,
    width: "100%",
    justifyContent: "space-between",
    position: "relative",
  },
  badge: {
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
    borderRadius: ms(4),
    marginTop: ms(3),
    // Align with title text (icon 38 + row gap 6).
    marginLeft: ms(44),
  },
  badgeInProgress: {
    backgroundColor: Colors.light.lightpurple,
  },
  badgeCompleted: {
    backgroundColor: Colors.light.lightgreenbadgecolor,
  },
  badgeNotStarted: {
    backgroundColor: Colors.light.paginationInactiveDot,
  },
  badgeText: {
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    fontWeight: "500",
    lineHeight: ms(12.5),
  },
  badgeTextInProgress: {
    color: Colors.light.darkblue,
  },
  badgeTextCompleted: {
    color: Colors.light.green,
  },
  badgeTextNotStarted: {
    color: Colors.light.notStartedTextColor,
  },
  summaryBody: {
    gap: ms(9),
  },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  summaryIconCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: Colors.light.selectcategory,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(14),
    fontWeight: "600",
    lineHeight: ms(18),
    letterSpacing: 0,
  },
  loadingPlaceholderText: {
    opacity: 0.35,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: ms(4),
  },
  insightsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(2),
    paddingBottom: ms(2),
  },
  insightsText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(14),
    fontWeight: "700",
  },
  addButton: {
    position: "absolute",
    right: ms(16),
    bottom: ms(15),
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonDisabled: {
    opacity: 0.35,
  },
  spacer: {
    flex: 1,
  },
});
