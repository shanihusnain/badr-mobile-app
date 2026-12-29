import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { GoalData } from "../../home/components/goalsData";
import { DateStep } from "../components/DateStep";
import {
  formatProgressLoggingDateLabel,
  getQuranLoggingSelectableDateBounds,
} from "../progressLoggingConfig";
import { CounterStep } from "../components/CounterStep";
import {
  StartTimeStep,
  DurationStep,
  getCurrentStartTimeParts,
} from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import {
  styles as commonStyles,
  FLOW_CARD_HEIGHT,
} from "../components/DailyProgressLogging.styles";
import { fonts } from "@/assets/fonts";
import { KaffarahTransparentHandIcon } from "@/assets/icons/KaffarahTransparentHandIcon";
import {
  AddLoggingFlowIcon,
  CalendarFlippingIcon,
  FlowCardFoodReliefIcon,
  FlowCardHandHeartIcon,
  FlowCardShirtIcon,
  WhiteClockIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import type { ProgressLogEntry } from "../types";
import { useOptionalSadaqahGoalFrameContext } from "../sadaqahGoalFrameContext";
import { useLogSadaqahGoal } from "@/src/api/mutations/useLogSadaqahGoal";
import {
  getKaffarahFrameFlowCardTitle,
  getSadaqahFrameAchievementLabel,
  getSadaqahFrameAchievementPct,
  sadaqahFrameShowsInsights,
} from "@/src/utils/sadaqahGoalFrameMap";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";
import { useSyncBrowseWeekToDate } from "../weeklyBrowseFrameContext";

type KaffarahReason = "broken-fast" | "broken-oath";
type SadaqahType = "meals" | "clothes";
type KaffarahStepId =
  | "date"
  | "reason"
  | "sadaqah-type"
  | "count"
  | "start-time"
  | "time-spent";

type Props = {
  goalData: GoalData;
  onLogComplete?: (entry: ProgressLogEntry) => void;
};

type FlowMode = "collapsed" | "active";

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

function formatStartTimeForApi(
  hour: string,
  minute: string,
  period: "am" | "pm",
): string {
  const hourNum = parseInt(hour || "0", 10) || 0;
  const minuteNum = parseInt(minute || "0", 10) || 0;
  let hour24 = hourNum % 12;
  if (period === "pm") hour24 += 12;
  return `${String(Math.max(0, hour24)).padStart(2, "0")}:${String(
    Math.max(0, minuteNum),
  ).padStart(2, "0")}`;
}

function mapKaffarahReasonToApi(
  reason: KaffarahReason,
): "BROKEN_FAST" | "BROKEN_OATH" {
  return reason === "broken-oath" ? "BROKEN_OATH" : "BROKEN_FAST";
}

function mapKaffarahSubtypeToApi(
  reason: KaffarahReason,
  sadaqahType: SadaqahType,
): "MEALS" | "CLOTHING_ITEMS" {
  if (reason === "broken-oath" && sadaqahType === "clothes") {
    return "CLOTHING_ITEMS";
  }
  return "MEALS";
}

function buildKaffarahSteps(reason: KaffarahReason): KaffarahStepId[] {
  // Broken fast → meals only. Broken oath → type (meals | clothing) then count.
  return [
    "date",
    "reason",
    ...(reason === "broken-oath" ? (["sadaqah-type"] as KaffarahStepId[]) : []),
    "count",
    "start-time",
    "time-spent",
  ];
}

function ReasonStep({
  reason,
  setReason,
}: {
  reason: KaffarahReason;
  setReason: (r: KaffarahReason) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={reasonStyles.container}>
      <TouchableOpacity
        style={reasonStyles.option}
        onPress={() => setReason("broken-fast")}
        activeOpacity={0.7}
      >
        <View
          style={[
            reasonStyles.radio,
            reason === "broken-fast" && reasonStyles.radioSelected,
          ]}
        >
          {reason === "broken-fast" && <View style={reasonStyles.radioDot} />}
        </View>
        <Text style={reasonStyles.optionLabel} numberOfLines={1}>
          {t("progressLogging.kaffarahBrokenFast")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={reasonStyles.option}
        onPress={() => setReason("broken-oath")}
        activeOpacity={0.7}
      >
        <View
          style={[
            reasonStyles.radio,
            reason === "broken-oath" && reasonStyles.radioSelected,
          ]}
        >
          {reason === "broken-oath" && <View style={reasonStyles.radioDot} />}
        </View>
        <Text style={reasonStyles.optionLabel} numberOfLines={1}>
          {t("progressLogging.kaffarahBrokenOath")}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function SadaqahTypeStep({
  type,
  setType,
}: {
  type: SadaqahType;
  setType: (t: SadaqahType) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={reasonStyles.container}>
      <TouchableOpacity
        style={reasonStyles.option}
        onPress={() => setType("meals")}
        activeOpacity={0.7}
      >
        <View
          style={[
            reasonStyles.radio,
            type === "meals" && reasonStyles.radioSelected,
          ]}
        >
          {type === "meals" && <View style={reasonStyles.radioDot} />}
        </View>
        <Text style={reasonStyles.optionLabel} numberOfLines={1}>
          {t("progressLogging.kaffarahMeals")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={reasonStyles.option}
        onPress={() => setType("clothes")}
        activeOpacity={0.7}
      >
        <View
          style={[
            reasonStyles.radio,
            type === "clothes" && reasonStyles.radioSelected,
          ]}
        >
          {type === "clothes" && <View style={reasonStyles.radioDot} />}
        </View>
        <Text style={reasonStyles.optionLabel} numberOfLines={1}>
          {t("progressLogging.kaffarahClothingItems")}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const reasonStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
    justifyContent: "center",
    gap: ms(16),
    marginTop: ms(8),
    width: "100%",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
    flexShrink: 1,
  },
  radio: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.6)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  radioSelected: {
    borderColor: Colors.light.white,
  },
  radioDot: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: Colors.light.white,
  },
  optionLabel: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(13),
    lineHeight: ms(19),
    fontWeight: "500",
  },
});

export default function KaffarahLoggingFlow({
  goalData,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const sadaqahFrame = useOptionalSadaqahGoalFrameContext();
  const frame = sadaqahFrame?.frame;
  const { mutateAsync: logSadaqah, isPending: isLogging } = useLogSadaqahGoal();

  const [flowMode, setFlowMode] = useState<FlowMode>("collapsed");
  const [stepIndex, setStepIndex] = useState(0);

  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  useSyncBrowseWeekToDate(selectedDate);
  const [reason, setReason] = useState<KaffarahReason>("broken-fast");
  const [sadaqahType, setSadaqahType] = useState<SadaqahType>("meals");
  const [count, setCount] = useState("0");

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

  const badgeStatus = useMemo(() => {
    if (!frame) {
      return {
        text: t("progressLogging.notStarted"),
        type: "not-started" as const,
      };
    }
    return getSadaqahFrameAchievementLabel(frame, t);
  }, [frame, t]);

  const summaryTitle = frame
    ? getKaffarahFrameFlowCardTitle(frame)
    : "Kaffarah for Fasts & Oaths";
  const achievementPct = getSadaqahFrameAchievementPct(frame);
  const showInsights = sadaqahFrameShowsInsights(frame);
  const canLog = frame ? Boolean(frame.items?.[0]?.canLog ?? true) : true;
  const goalCompleted =
    achievementPct >= 100 ||
    String(frame?.goal?.status ?? "").toUpperCase() === "COMPLETED";

  const currentSteps = useMemo(() => buildKaffarahSteps(reason), [reason]);

  useEffect(() => {
    setStepIndex((index) =>
      Math.min(index, Math.max(currentSteps.length - 1, 0)),
    );
  }, [currentSteps.length]);

  // Switching to broken-fast drops the type step — reset type to meals.
  useEffect(() => {
    if (reason === "broken-fast") {
      setSadaqahType("meals");
    }
  }, [reason]);

  const todayString = toDateString(new Date());
  const cycleStart = frame?.cycle?.startDate?.slice(0, 10) || undefined;
  const cycleEnd = frame?.cycle?.endDate?.slice(0, 10) || undefined;
  const { minSelectableDate, maxSelectableDate } =
    getQuranLoggingSelectableDateBounds(cycleStart, cycleEnd, todayString);

  useEffect(() => {
    setSelectedDate((prev) => {
      if (minSelectableDate && prev < minSelectableDate)
        return minSelectableDate;
      if (prev > maxSelectableDate) return maxSelectableDate;
      return prev;
    });
  }, [minSelectableDate, maxSelectableDate]);

  const currentStep = currentSteps[stepIndex] ?? "date";
  const isLastStep = stepIndex === currentSteps.length - 1;
  const isClothesCount = reason === "broken-oath" && sadaqahType === "clothes";

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
  );

  const shiftDate = (direction: -1 | 1) => {
    const next = moment(selectedDate, "YYYY-MM-DD")
      .add(direction, "days")
      .format("YYYY-MM-DD");
    if (minSelectableDate && direction === -1 && next < minSelectableDate)
      return;
    if (direction === 1 && next > maxSelectableDate) return;
    setSelectedDate(next);
  };

  const resetFlow = useCallback(() => {
    const now = getCurrentStartTimeParts();
    setFlowMode("collapsed");
    setStepIndex(0);
    setSelectedDate(maxSelectableDate);
    setReason("broken-fast");
    setSadaqahType("meals");
    setCount("0");
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setDurationHours("0");
    setDurationMinutes("0");
    setIsPeriodDropdownOpen(false);
  }, [maxSelectableDate]);

  const handleConfirm = useCallback(() => {
    if (!selectedDate || isLogging) return;
    const numericCount = Number.parseInt(count || "0", 10) || 0;
    if (numericCount <= 0) return;

    const hours = parseInt(durationHours || "0", 10) || 0;
    const minutes = parseInt(durationMinutes || "0", 10) || 0;
    const durationTotalMinutes = hours * 60 + minutes;
    if (durationTotalMinutes < 1) return;

    const startTime = formatStartTimeForApi(
      startHour,
      startMinute,
      startPeriod,
    );

    const run = async () => {
      try {
        const result = await logSadaqah({
          sadaqahType: "KAFFARAH",
          logDate: selectedDate,
          amount: numericCount,
          startTime,
          durationMinutes: durationTotalMinutes,
          kaffarahReason: mapKaffarahReasonToApi(reason),
          kaffarahSubtype: mapKaffarahSubtypeToApi(reason, sadaqahType),
        });
        await sadaqahFrame?.refetch();
        onLogComplete?.({
          type: "kaffarah-fasts-oaths" as any,
          goalId: goalData.id,
          date: result.logDate ?? result.date ?? selectedDate,
          reason,
          count: String(result.amount ?? numericCount),
          startTime: result.startTime ?? startTime,
          durationMinutes: result.durationMinutes ?? durationTotalMinutes,
        } as any);
        resetFlow();
      } catch {
        // Toast handled in mutation onError
      }
    };

    void run();
  }, [
    count,
    durationHours,
    durationMinutes,
    goalData.id,
    isLogging,
    logSadaqah,
    onLogComplete,
    reason,
    resetFlow,
    sadaqahFrame,
    sadaqahType,
    selectedDate,
    startHour,
    startMinute,
    startPeriod,
  ]);

  const handleBack = () => {
    if (stepIndex === 0) {
      resetFlow();
      return;
    }
    setIsPeriodDropdownOpen(false);
    setStepIndex((i) => i - 1);
  };

  const isStepValid = (step: KaffarahStepId) => {
    switch (step) {
      case "date":
      case "reason":
      case "sadaqah-type":
      case "start-time":
        return true;
      case "count":
        return (Number.parseInt(count || "0", 10) || 0) > 0;
      case "time-spent": {
        const hours = parseInt(durationHours || "0", 10) || 0;
        const minutes = parseInt(durationMinutes || "0", 10) || 0;
        return hours * 60 + minutes >= 1;
      }
      default:
        return true;
    }
  };

  const canGoForward = !isLogging && !isLastStep && isStepValid(currentStep);

  const handleForward = () => {
    if (!canGoForward) return;
    setIsPeriodDropdownOpen(false);
    setStepIndex((i) => i + 1);
  };

  const handleOpenFlow = useCallback(() => {
    if (!canLog || goalCompleted) return;
    setFlowMode("active");
  }, [canLog, goalCompleted]);

  const getStepHeader = (step: KaffarahStepId) => {
    switch (step) {
      case "date":
        return {
          icon: <CalendarFlippingIcon size={ms(24)} />,
          label: t("progressLogging.whichDay"),
        };
      case "reason":
        return {
          icon: <KaffarahTransparentHandIcon size={ms(20)} />,
          label: t("progressLogging.kaffarahSelectReason"),
        };
      case "sadaqah-type":
        return {
          icon: <FlowCardHandHeartIcon size={ms(19)} color={Colors.light.white} />,
          label: t("progressLogging.kaffarahSelectSadaqahType"),
        };
      case "count":
        return {
          icon: isClothesCount ? (
            <FlowCardShirtIcon size={ms(19)} color={Colors.light.white} />
          ) : (
            <FlowCardFoodReliefIcon size={ms(19)} color={Colors.light.white} />
          ),
          label: isClothesCount
            ? t("progressLogging.kaffarahHowManyClothes")
            : t("progressLogging.kaffarahHowManyMeals"),
        };
      case "start-time":
        return {
          icon: <WhiteClockIcon size={ms(26)} />,
          label: t("progressLogging.enterStartTime"),
        };
      case "time-spent":
        return {
          icon: <WhiteTimerIcon size={ms(24)} />,
          label: t("progressLogging.enterTimeSpent"),
        };
    }
  };

  const renderStepContent = (step: KaffarahStepId) => {
    switch (step) {
      case "date":
        return (
          <DateStep
            dateLabel={dateLabel}
            selectedDate={selectedDate}
            todayString={todayString}
            minSelectableDate={minSelectableDate}
            maxSelectableDate={maxSelectableDate}
            onShiftDate={shiftDate}
            styles={commonStyles}
          />
        );
      case "reason":
        return <ReasonStep reason={reason} setReason={setReason} />;
      case "sadaqah-type":
        return <SadaqahTypeStep type={sadaqahType} setType={setSadaqahType} />;
      case "count":
        return (
          <CounterStep
            label={
              isClothesCount
                ? t("progressLogging.kaffarahClothesLabel")
                : t("progressLogging.kaffarahMealsLabel")
            }
            unit={
              isClothesCount
                ? t("progressLogging.kaffarahPiecesUnit")
                : t("progressLogging.kaffarahMealsUnit")
            }
            value={count}
            onChangeText={setCount}
            inputColor={isClothesCount ? undefined : Colors.light.white}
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
  const durationTotalMinutes =
    (parseInt(durationHours || "0", 10) || 0) * 60 +
    (parseInt(durationMinutes || "0", 10) || 0);
  const canConfirm =
    isLastStep &&
    !isLogging &&
    (Number.parseInt(count || "0", 10) || 0) > 0 &&
    durationTotalMinutes >= 1;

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
                <View style={localStyles.summaryIconCircle}>
                  <FlowCardHandHeartIcon size={ms(19)} color={Colors.light.white} />
                </View>
                <View style={localStyles.summaryTextBlock}>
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
                  {/* Figma: full meals/clothing title — no 2-line ellipsis. */}
                  <Text style={localStyles.summaryTitle} numberOfLines={3}>
                    {summaryTitle}
                  </Text>
                </View>
              </View>

              <View style={localStyles.footerRow}>
                {showInsights ? (
                  <TouchableOpacity
                    style={localStyles.insightsBtn}
                    onPress={sadaqahFrame?.openInsights}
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

              {canLog && !goalCompleted ? (
                <TouchableOpacity
                  style={localStyles.addButton}
                  onPress={handleOpenFlow}
                  activeOpacity={0.8}
                >
                  <AddLoggingFlowIcon size={ms(31)} />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <View
              style={[
                commonStyles.flowCardLayer,
                isPeriodDropdownOpen && commonStyles.flowCardLayerDropdownOpen,
              ]}
            >
              <FlowCard
                headerIcon={stepHeader.icon}
                headerLabel={stepHeader.label}
                onBack={handleBack}
                onForward={handleForward}
                onConfirm={handleConfirm}
                canGoForward={canGoForward}
                canGoBack={stepIndex > 0}
                canConfirm={canConfirm}
                isConfirmLoading={isLogging}
                showConfirmButton={isLastStep}
                styles={commonStyles}
                style={[
                  commonStyles.inPlaceFlowCard,
                  isPeriodDropdownOpen && commonStyles.flowCardDropdownOpen,
                ]}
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
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ms(6),
  },
  summaryTextBlock: {
    flex: 1,
    gap: ms(9),
  },
  summaryIconCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: Colors.light.selectcategory,
    alignItems: "center",
    justifyContent: "center",
    // Align with title (below badge) — same offset as prayer summary cards.
    marginTop: ms(33),
  },
  summaryTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(14),
    fontWeight: "600",
    lineHeight: ms(18),
    letterSpacing: 0,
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
});
