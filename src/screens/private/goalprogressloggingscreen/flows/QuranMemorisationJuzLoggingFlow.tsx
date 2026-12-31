import React, { useCallback, useEffect, useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import { useLogQuranMemorisationJuzGoal } from "@/src/api/mutations/useLogQuranMemorisationJuzGoal";
import { GoalData } from "../../home/components/goalsData";
import { DateStep } from "../components/DateStep";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import {
  DurationStep,
  StartTimeStep,
  getCurrentStartTimeParts,
} from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import { QuranAyatRangeSlider } from "../components/QuranAyatRangeSlider";
import { MemorisationJuzSelectionStep } from "../components/MemorisationJuzSelectionStep";
import { styles } from "../components/DailyProgressLogging.styles";
import { QuranIconForSlider } from "@/assets/icons/QuranIconForSlider";
import {
  CalendarFlippingIcon,
  WhiteClockIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import { getQuranMemorisationJuzFlowDefinition } from "../loggingFlowRegistry";
import {
  buildJuzMemorisationSteps,
  type QuranMemorisationJuzStepId,
} from "../quranMemorisationJuzTarget";
import type { MemorisationJuzFilterId } from "../quranMemorisationJuzGoals";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import {
  clampToLoggingWindow,
  formatSegmentVerseLabel,
  getLoggingStateDateWindow,
  useQuranLogIdempotencyKey,
} from "../quranLoggingState";
import {
  itemFromLogResponse,
  useMemorisationLoggingState,
} from "../useMemorisationLoggingState";
import { QuranFlowLoadingCard } from "../components/QuranFlowLoadingCard";
import { isValidStartTime, isValidTimeSpent } from "../quranRecitationTarget";
import type { QuranMemorisationJuzLogEntry } from "../types";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";
import { useSyncBrowseWeekToDate } from "../weeklyBrowseFrameContext";

type FlowMode = "collapsed" | "active";

type Props = {
  goalData: GoalData;
  /** Item opened from its goal card (its id is the API itemNumber). */
  preselectedJuzId?: MemorisationJuzFilterId;
  hideCollapsedSummary?: boolean;
  embedded?: boolean;
  suppressOverlay?: boolean;
  flowMode?: FlowMode;
  onFlowModeChange?: (mode: FlowMode) => void;
  onLogComplete?: (entry: QuranMemorisationJuzLogEntry) => void;
};

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

function toItemNumber(id: string): number | null {
  const value = Number(id);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Memorisation by Juz wizard. Items, progress and the ayah slider come
 * only from `GET …/MEMORIZATION_JUZ/logging-state`.
 */
export default function QuranMemorisationJuzLoggingFlow({
  goalData,
  preselectedJuzId = "all",
  hideCollapsedSummary = false,
  embedded = false,
  suppressOverlay = false,
  flowMode: controlledFlowMode,
  onFlowModeChange,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const quranFrame = useOptionalQuranGoalFrameContext();
  const { mutateAsync: logMemorisation, isPending: isLogging } =
    useLogQuranMemorisationJuzGoal();
  const idempotency = useQuranLogIdempotencyKey();
  const flowDefinition = useMemo(
    () => getQuranMemorisationJuzFlowDefinition(goalData.id),
    [goalData.id],
  );

  const includeItemSelection = preselectedJuzId === "all";
  const memorisation = useMemorisationLoggingState(
    "MEMORIZATION_JUZ",
    includeItemSelection ? null : toItemNumber(preselectedJuzId),
  );
  const { loggingState, item, slider, startAyah, endAyah } = memorisation;

  const [internalFlowMode, setInternalFlowMode] =
    useState<FlowMode>("collapsed");
  const flowMode = controlledFlowMode ?? internalFlowMode;

  const setFlowMode = useCallback(
    (mode: FlowMode) => {
      onFlowModeChange?.(mode);
      if (controlledFlowMode === undefined) {
        setInternalFlowMode(mode);
      }
    },
    [controlledFlowMode, onFlowModeChange],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  useSyncBrowseWeekToDate(selectedDate);
  const initialStartTime = getCurrentStartTimeParts();
  const [startHour, setStartHour] = useState(initialStartTime.hour);
  const [startMinute, setStartMinute] = useState(initialStartTime.minute);
  const [startPeriod, setStartPeriod] = useState<"am" | "pm">(
    initialStartTime.period,
  );
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [durationHours, setDurationHours] = useState("0");
  const [durationMinutes, setDurationMinutes] = useState("0");

  const todayString = toDateString(new Date());
  const { minSelectableDate, maxSelectableDate } =
    getLoggingStateDateWindow(loggingState);

  useEffect(() => {
    setSelectedDate((prev) =>
      clampToLoggingWindow(prev, { minSelectableDate, maxSelectableDate }),
    );
  }, [minSelectableDate, maxSelectableDate]);

  const steps = useMemo(
    () => buildJuzMemorisationSteps(includeItemSelection),
    [includeItemSelection],
  );
  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  const resetFlow = useCallback(() => {
    setFlowMode("collapsed");
    setStepIndex(0);
    setSelectedDate(
      clampToLoggingWindow(toDateString(new Date()), {
        minSelectableDate,
        maxSelectableDate,
      }),
    );
    const now = getCurrentStartTimeParts();
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setIsPeriodDropdownOpen(false);
    setDurationHours("0");
    setDurationMinutes("0");
    memorisation.resetSelection();
    memorisation.resetAyahs();
    idempotency.clear();
  }, [
    idempotency,
    maxSelectableDate,
    memorisation,
    minSelectableDate,
    setFlowMode,
  ]);

  const isStepValid = useCallback(
    (step: QuranMemorisationJuzStepId) => {
      switch (step) {
        case "juz":
          return item != null && !item.isComplete;
        case "date":
          return Boolean(selectedDate);
        case "startTime":
          return isValidStartTime(startHour, startMinute, startPeriod);
        case "ayahCount":
          return memorisation.isAyahRangeValid;
        case "timeSpent":
          return isValidTimeSpent(durationHours, durationMinutes);
        default:
          return false;
      }
    },
    [
      durationHours,
      durationMinutes,
      item,
      memorisation.isAyahRangeValid,
      selectedDate,
      startHour,
      startMinute,
      startPeriod,
    ],
  );

  const canGoForward = !isLastStep && isStepValid(currentStep) && !isLogging;

  if (!flowDefinition) return null;
  if (embedded && flowMode !== "active") return null;
  if (hideCollapsedSummary && !embedded && flowMode === "collapsed")
    return null;
  // First response still on its way: keep the card's box with a loader.
  if (memorisation.isLoggingStatePending) return <QuranFlowLoadingCard />;
  // Nothing to log: every item memorised, cycle over or goal off.
  if (!memorisation.canLog) return null;

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
    t("progressLogging.tomorrow"),
  );

  const shiftDate = (direction: -1 | 1) => {
    const next = moment(selectedDate, "YYYY-MM-DD")
      .add(direction, "days")
      .format("YYYY-MM-DD");
    if (minSelectableDate && direction === -1 && next < minSelectableDate)
      return;
    if (maxSelectableDate && direction === 1 && next > maxSelectableDate)
      return;
    setSelectedDate(next);
  };

  const handleBack = () => {
    if (isLogging) return;
    if (stepIndex === 0) {
      resetFlow();
      return;
    }
    setStepIndex((index) => index - 1);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    setStepIndex((index) => index + 1);
  };

  const formatSessionStartTimeForApi = () => {
    const hourNum = Number.parseInt(startHour || "0", 10) || 0;
    const minuteNum = Number.parseInt(startMinute || "0", 10) || 0;

    let hour24 = hourNum % 12;
    if (startPeriod === "pm") hour24 += 12;

    const hh = String(Math.max(0, hour24)).padStart(2, "0");
    const mm = String(Math.max(0, minuteNum)).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const handleConfirm = () => {
    if (isLogging) return;
    if (!isLastStep) return;
    if (!steps.every((step) => isStepValid(step))) return;
    if (!item) return;

    const run = async () => {
      const hours = Number.parseInt(durationHours || "0", 10) || 0;
      const minutes = Number.parseInt(durationMinutes || "0", 10) || 0;
      const durationTotalMinutes = hours * 60 + minutes;
      if (durationTotalMinutes < 1) return;

      const startTime = `${startHour}:${startMinute} ${startPeriod}`;
      const payload = {
        quranGoalType: "MEMORIZATION_JUZ",
        date: selectedDate,
        sessionStartTime: formatSessionStartTimeForApi(),
        durationMinutes: durationTotalMinutes,
        itemType: "JUZ" as const,
        itemNumber: item.itemNumber,
        fromAyah: startAyah,
        toAyah: endAyah,
      };

      try {
        const response = await logMemorisation({
          ...payload,
          idempotencyKey: idempotency.keyFor(payload),
        });
        await quranFrame?.refetch();

        // Progress after this log, as the backend returned it.
        const fresh = itemFromLogResponse(response, item.itemNumber) ?? item;
        onLogComplete?.({
          type: "quran-memorisation",
          goalType: "memorization",
          trackingType: "juz",
          goalId: flowDefinition.goalId,
          juzId: String(item.itemNumber),
          juzName: item.name,
          juzNumber: item.itemNumber,
          totalAyahs: fresh.totalAyahs,
          date: selectedDate,
          startTime,
          startAyah,
          endAyah,
          ayahsMemorizedToday: endAyah - startAyah + 1,
          timeSpentMinutes: durationTotalMinutes,
          hours,
          minutes,
          durationLabel: `${hours}h ${minutes}m`,
          memorizedAyahs: fresh.memorizedAyahs,
          progressPercentage:
            fresh.totalAyahs > 0
              ? Math.round((fresh.memorizedAyahs / fresh.totalAyahs) * 100)
              : 0,
          completed: fresh.isComplete,
        });
        resetFlow();
      } catch {
        // Mutation onError shows the backend message and re-reads the state.
      }
    };

    void run();
  };

  const getStepHeader = (step: QuranMemorisationJuzStepId) => {
    switch (step) {
      case "juz":
        return {
          icon: (
            <MaterialCommunityIcons
              name="book-open-page-variant"
              size={ms(24)}
              color={Colors.light.white}
            />
          ),
          label: t("progressLogging.memorisationSelectJuz"),
        };
      case "date":
        return {
          icon: <CalendarFlippingIcon size={ms(24)} />,
          label: t("progressLogging.whichDay"),
        };
      case "startTime":
        return {
          icon: <WhiteClockIcon size={ms(26)} />,
          label: t("progressLogging.enterStartTime"),
        };
      case "ayahCount":
        return {
          icon: (
            <QuranIconForSlider size={ms(24)} Color={Colors.light.white} />
          ),
          label: t("progressLogging.selectAyatRange"),
        };
      case "timeSpent":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label: t("progressLogging.enterTimeSpent"),
        };
    }
  };

  const renderStepContent = (step: QuranMemorisationJuzStepId) => {
    switch (step) {
      case "juz":
        return (
          <MemorisationJuzSelectionStep
            items={memorisation.items}
            selectedItemNumber={memorisation.selectedItemNumber}
            onSelectItem={memorisation.setSelectedItemNumber}
            styles={styles}
          />
        );
      case "date":
        return (
          <DateStep
            dateLabel={dateLabel}
            selectedDate={selectedDate}
            todayString={todayString}
            minSelectableDate={minSelectableDate}
            maxSelectableDate={maxSelectableDate}
            onShiftDate={shiftDate}
            styles={styles}
          />
        );
      case "startTime":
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
            styles={styles}
          />
        );
      case "ayahCount":
        return (
          <QuranAyatRangeSlider
            startAyat={startAyah}
            endAyat={endAyah}
            minStartAyat={slider?.startAyah ?? 1}
            freezeStartHandle
            verseCount={slider?.totalAyahs ?? 1}
            formatVerseLabel={(position) =>
              formatSegmentVerseLabel(item?.segments, position, formatNumber)
            }
            onChangeStartAyat={memorisation.setStartAyah}
            onChangeEndAyat={memorisation.setEndAyah}
            styles={styles}
          />
        );
      case "timeSpent":
        return (
          <DurationStep
            durationHours={durationHours}
            setDurationHours={setDurationHours}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            styles={styles}
          />
        );
    }
  };

  const stepHeader = getStepHeader(currentStep);
  const showOverlay = flowMode === "active" && !suppressOverlay;
  const isAyahRangeStep = currentStep === "ayahCount";

  const flowCard = (
    <View style={styles.flowCardLayer}>
      <FlowCard
        headerIcon={stepHeader.icon}
        headerLabel={stepHeader.label}
        onBack={handleBack}
        onForward={handleForward}
        onConfirm={handleConfirm}
        canGoForward={canGoForward}
        canGoBack={stepIndex > 0}
        canConfirm={
          isLastStep &&
          !isLogging &&
          steps.every((step) => isStepValid(step))
        }
        isConfirmLoading={isLogging}
        styles={styles}
        style={styles.inPlaceFlowCard}
        contentStyle={isAyahRangeStep ? styles.flowContentAyahRange : undefined}
        headerStyle={isAyahRangeStep ? styles.flowHeaderAyahRange : undefined}
      >
        {renderStepContent(currentStep)}
      </FlowCard>
    </View>
  );

  if (embedded) {
    return flowCard;
  }

  return (
    <View
      style={[styles.section, flowMode === "active" && styles.activeSection]}
    >
      <View style={styles.cardAnchor}>
        {showOverlay && <LoggingBackdrop />}
        {showOverlay && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={resetFlow}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={ms(20)} color={Colors.light.white} />
          </TouchableOpacity>
        )}
        {flowMode === "collapsed" && !hideCollapsedSummary ? null : flowCard}
      </View>
    </View>
  );
}
