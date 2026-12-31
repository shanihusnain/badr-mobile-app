import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { AllahNameIcon } from "@/assets/icons/AllahNameIcon";
import { GoalData } from "../../home/components/goalsData";
import { FlowCard } from "../components/FlowCard";
import { DateStep } from "../components/DateStep";
import {
  formatProgressLoggingDateLabel,
  getQuranLoggingSelectableDateBounds,
} from "../progressLoggingConfig";
import { LillahCategoryStep } from "../components/LillahCategoryStep";
import { FinancialInputStep } from "../components/FinancialInputStep";
import {
  StartTimeStep,
  DurationStep,
  getCurrentStartTimeParts,
} from "../components/TimePickerSteps";
import {
  styles as commonStyles,
  FLOW_CARD_HEIGHT,
} from "../components/DailyProgressLogging.styles";
import type { ProgressLogEntry } from "../types";
import { LillahCategoryId } from "../lillahCategories";
import {
  AddLoggingFlowIcon,
  CalendarFlippingIcon,
  WhiteClockIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import { HeartOnHandIcon } from "@/assets/icons/HeartOnHandIcon";
import { FlowCardWalletIcon } from "@/assets/icons/FlowCardWalletIcon";
import { useOptionalSadaqahGoalFrameContext } from "../sadaqahGoalFrameContext";
import { useLogSadaqahGoal } from "@/src/api/mutations/useLogSadaqahGoal";
import {
  getSadaqahFrameAchievementLabel,
  getSadaqahFrameAchievementPct,
  getSadaqahFrameCurrencyCode,
  getSadaqahFrameFlowCardTitle,
  sadaqahFrameShowsInsights,
  sadaqahUiCategoryToCauseCategory,
} from "@/src/utils/sadaqahGoalFrameMap";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";
import { useSyncBrowseWeekToDate } from "../weeklyBrowseFrameContext";

type LillahStepId =
  | "date"
  | "category"
  | "amount"
  | "start-time"
  | "time-spent";

const STEPS: LillahStepId[] = [
  "date",
  "category",
  "amount",
  "start-time",
  "time-spent",
];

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

export default function LillahLoggingFlow({ goalData, onLogComplete }: Props) {
  const { t } = useTranslation();
  const sadaqahFrame = useOptionalSadaqahGoalFrameContext();
  const frame = sadaqahFrame?.frame;
  const { mutateAsync: logSadaqah, isPending: isLogging } = useLogSadaqahGoal();

  const [flowMode, setFlowMode] = useState<FlowMode>("collapsed");
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  useSyncBrowseWeekToDate(selectedDate);
  const [selectedCategory, setSelectedCategory] =
    useState<LillahCategoryId>("food-relief");
  const [amount, setAmount] = useState("0");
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
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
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

  const currencyCode = getSadaqahFrameCurrencyCode(frame);
  const goalTarget = goalData?.target ? Number(goalData.target) : 0;
  const targetAmount =
    (typeof frame?.goal?.targetAmount === "number"
      ? frame.goal.targetAmount
      : null) ??
    (typeof frame?.goal?.target === "number" ? frame.goal.target : null) ??
    goalTarget;
  const summaryTitle = frame
    ? getSadaqahFrameFlowCardTitle(frame)
    : `${currencyCode} Toward Lillah Donations`;
  const achievementPct = getSadaqahFrameAchievementPct(frame);
  const showInsights = sadaqahFrameShowsInsights(frame);
  const canLog = frame ? Boolean(frame.items?.[0]?.canLog ?? true) : true;
  const goalCompleted =
    achievementPct >= 100 ||
    String(frame?.goal?.status ?? "").toUpperCase() === "COMPLETED";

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

  const currentStep = STEPS[stepIndex] ?? "date";
  const isLastStep = stepIndex === STEPS.length - 1;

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
    setSelectedCategory("food-relief");
    setAmount("0");
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setDurationHours("0");
    setDurationMinutes("0");
    setIsPeriodDropdownOpen(false);
    setIsCategoryDropdownOpen(false);
  }, [maxSelectableDate]);

  const handleConfirm = useCallback(() => {
    if (!selectedDate || isLogging) return;
    const numericAmount = Number.parseFloat(amount) || 0;
    if (numericAmount <= 0) return;

    const hours = parseInt(durationHours || "0", 10) || 0;
    const minutes = parseInt(durationMinutes || "0", 10) || 0;
    const durationTotalMinutes = hours * 60 + minutes;
    if (durationTotalMinutes < 1) return;

    const startTime = formatStartTimeForApi(
      startHour,
      startMinute,
      startPeriod,
    );
    const causeCategory = sadaqahUiCategoryToCauseCategory(selectedCategory);

    const run = async () => {
      try {
        const result = await logSadaqah({
          sadaqahType: "LILLAH",
          logDate: selectedDate,
          amount: numericAmount,
          startTime,
          durationMinutes: durationTotalMinutes,
          causeCategory,
        });
        await sadaqahFrame?.refetch();
        onLogComplete?.({
          type: "lillah" as any,
          goalId: goalData.id,
          date: result.logDate ?? result.date ?? selectedDate,
          amount: String(result.amount ?? numericAmount),
          startTime: result.startTime ?? startTime,
          durationMinutes: result.durationMinutes ?? durationTotalMinutes,
          lillahCategory: selectedCategory,
        } as any);
        resetFlow();
      } catch {
        // Toast handled in mutation onError
      }
    };

    void run();
  }, [
    amount,
    durationHours,
    durationMinutes,
    goalData.id,
    isLogging,
    logSadaqah,
    onLogComplete,
    resetFlow,
    sadaqahFrame,
    selectedCategory,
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
    setIsCategoryDropdownOpen(false);
    setStepIndex((i) => i - 1);
  };

  const isStepValid = (step: LillahStepId) => {
    switch (step) {
      case "date":
      case "category":
      case "start-time":
        return true;
      case "amount":
        return (Number.parseFloat(amount) || 0) > 0;
      case "time-spent": {
        const hours = parseInt(durationHours || "0", 10) || 0;
        const minutes = parseInt(durationMinutes || "0", 10) || 0;
        return hours * 60 + minutes >= 1;
      }
      default:
        return true;
    }
  };

  const canGoForward =
    !isLogging && !isLastStep && isStepValid(currentStep);

  const handleForward = () => {
    if (!canGoForward) return;
    setIsPeriodDropdownOpen(false);
    setIsCategoryDropdownOpen(false);
    setStepIndex((i) => i + 1);
  };

  const handleOpenFlow = useCallback(() => {
    if (!canLog || goalCompleted) return;
    setFlowMode("active");
  }, [canLog, goalCompleted]);

  const getStepHeader = (step: LillahStepId) => {
    switch (step) {
      case "date":
        return {
          label: t("progressLogging.whichDay"),
          icon: <CalendarFlippingIcon size={ms(24)} />,
        };
      case "category":
        return {
          label: "Select Your Lillah Contribution.",
          icon: <HeartOnHandIcon size={ms(20)} Color={Colors.light.white} />,
        };
      case "amount":
        return {
          label: "How much did you spend?",
          icon: <FlowCardWalletIcon size={ms(20)} color={Colors.light.white} />,
        };
      case "start-time":
        return {
          label: t("progressLogging.enterStartTime"),
          icon: <WhiteClockIcon size={ms(26)} />,
        };
      case "time-spent":
        return {
          label: t("progressLogging.enterTimeSpent"),
          icon: <WhiteTimerIcon size={ms(24)} />,
        };
    }
  };

  const renderStepContent = (step: LillahStepId) => {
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
      case "category":
        return (
          <LillahCategoryStep
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            isOpen={isCategoryDropdownOpen}
            setIsOpen={setIsCategoryDropdownOpen}
          />
        );
      case "amount":
        return (
          <FinancialInputStep
            amount={amount}
            setAmount={setAmount}
            currencySymbol={currencyCode}
            targetAmount={targetAmount}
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
  const durationTotalMinutes =
    (parseInt(durationHours || "0", 10) || 0) * 60 +
    (parseInt(durationMinutes || "0", 10) || 0);
  const canConfirm =
    isLastStep &&
    !isLogging &&
    (Number.parseFloat(amount) || 0) > 0 &&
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
                  <AllahNameIcon size={ms(24)} color={Colors.light.white} />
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
                (isPeriodDropdownOpen || isCategoryDropdownOpen) &&
                  commonStyles.flowCardLayerDropdownOpen,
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
                  (isPeriodDropdownOpen || isCategoryDropdownOpen) &&
                    commonStyles.flowCardDropdownOpen,
                ]}
                contentStyle={
                  currentStep === "category"
                    ? {
                        justifyContent: "flex-start",
                        overflow: "visible",
                        zIndex: 30,
                      }
                    : isPeriodDropdownOpen
                      ? commonStyles.flowContentDropdownOpen
                      : undefined
                }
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
