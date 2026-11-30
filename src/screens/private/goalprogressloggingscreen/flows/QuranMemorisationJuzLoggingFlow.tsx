import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { useLogQuranMemorisationJuzGoal } from "@/src/api/mutations/useLogQuranMemorisationJuzGoal";
import { GoalData } from "../../home/components/goalsData";
import {
  DurationStep,
  StartTimeStep,
  getCurrentStartTimeParts,
} from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import { MemorisationJuzAyahCountStep } from "../components/MemorisationJuzAyahCountStep";
import { getDefaultEndAyat } from "../components/QuranAyatRangeSlider";
import { MemorisationJuzSelectionStep } from "../components/MemorisationJuzSelectionStep";
import { styles } from "../components/DailyProgressLogging.styles";
import { QuranIconForSlider } from "@/assets/icons/QuranIconForSlider";
import { WhiteClockIcon, WhiteTimerIcon } from "@/assets/icons";
import { getQuranMemorisationJuzFlowDefinition } from "../loggingFlowRegistry";
import {
  getMemorizedJuzAyahCount,
  getJuzMemorisationProgressPercent,
  isJuzFullyMemorized,
} from "../quranMemorisationJuzData";
import {
  buildJuzMemorisationSteps,
  getJuzAyahsMemorizedFromRange,
  getMemorisationTargetConfigForJuz,
  getNextJuzMemorisationAyah,
  isValidJuzMemorisationAyahRange,
  toMemorisationTargetConfigFromJuzGoal,
  type QuranMemorisationJuzStepId,
} from "../quranMemorisationJuzTarget";
import {
  getJuzMemorisationGoals,
  type JuzMemorisationGoal,
  type MemorisationJuzFilterId,
} from "../quranMemorisationJuzGoals";
import { useOptionalMemorisationJuzContext } from "../memorisationJuzContext";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import { isValidStartTime, isValidTimeSpent } from "../quranRecitationTarget";
import type { QuranMemorisationJuzLogEntry } from "../types";
import { DateStep } from "../components/DateStep";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";

type FlowMode = "collapsed" | "active";

type Props = {
  goalData: GoalData;
  preselectedJuzId?: MemorisationJuzFilterId;
  /** Prefer this when carousel/frame provides the active juz (API itemNumber ids). */
  activeJuzGoal?: JuzMemorisationGoal | null;
  hideCollapsedSummary?: boolean;
  embedded?: boolean;
  suppressOverlay?: boolean;
  flowMode?: FlowMode;
  onFlowModeChange?: (mode: FlowMode) => void;
  onLogComplete?: (entry: QuranMemorisationJuzLogEntry) => void;
};

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

export default function QuranMemorisationJuzLoggingFlow({
  goalData,
  preselectedJuzId = "all",
  activeJuzGoal = null,
  hideCollapsedSummary = false,
  embedded = false,
  suppressOverlay = false,
  flowMode: controlledFlowMode,
  onFlowModeChange,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const memorisationContext = useOptionalMemorisationJuzContext();
  const quranFrame = useOptionalQuranGoalFrameContext();
  const { mutateAsync: logMemorisationJuz, isPending: isLogging } =
    useLogQuranMemorisationJuzGoal();
  const flowDefinition = useMemo(
    () => getQuranMemorisationJuzFlowDefinition(goalData.id),
    [goalData.id],
  );

  const includeJuzSelection = preselectedJuzId === "all";
  const goals = useMemo(
    () => memorisationContext?.goals ?? getJuzMemorisationGoals(),
    [memorisationContext?.goals],
  );
  const incompleteGoals = useMemo(
    () => goals.filter((goal) => !goal.completed),
    [goals],
  );

  const initialJuzId =
    preselectedJuzId !== "all"
      ? preselectedJuzId
      : (incompleteGoals[0]?.id ?? "");

  const [selectedJuzId, setSelectedJuzId] = useState(initialJuzId);
  const config = useMemo(() => {
    const fromActive =
      activeJuzGoal && activeJuzGoal.id === selectedJuzId
        ? toMemorisationTargetConfigFromJuzGoal(activeJuzGoal)
        : null;
    if (fromActive) return fromActive;

    const fromList = goals.find((goal) => goal.id === selectedJuzId);
    if (fromList) return toMemorisationTargetConfigFromJuzGoal(fromList);

    return getMemorisationTargetConfigForJuz(selectedJuzId, activeJuzGoal);
  }, [activeJuzGoal, goals, selectedJuzId]);

  const juzId = config?.juzId ?? "";
  const juzName = config?.juzName ?? "";
  const juzNumber =
    config?.juzNumber ?? (Number(String(juzId).replace(/^juz-/i, "")) || 1);
  const totalAyahs = config?.totalAyahs ?? 0;
  const memorizedAyahs = Math.max(
    config?.memorizedAyahs ?? 0,
    juzId ? getMemorizedJuzAyahCount(juzId) : 0,
  );
  const remainingAyahs = Math.max(0, totalAyahs - memorizedAyahs);
  const minStartAyah = getNextJuzMemorisationAyah(juzId, memorizedAyahs);
  const itemNumber = useMemo(() => {
    const fromActive =
      activeJuzGoal?.id === selectedJuzId
        ? (activeJuzGoal.itemNumber ?? activeJuzGoal.juzNumber)
        : undefined;
    const fromList = goals.find((goal) => goal.id === selectedJuzId);
    const fromListNumber = fromList?.itemNumber ?? fromList?.juzNumber;
    const fromConfig = juzNumber;
    const fromId = Number(String(juzId).replace(/^juz-/i, ""));
    return (
      fromActive ??
      fromListNumber ??
      fromConfig ??
      (Number.isFinite(fromId) && fromId > 0 ? fromId : NaN)
    );
  }, [activeJuzGoal, goals, juzId, juzNumber, selectedJuzId]);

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
  const initialStartTime = getCurrentStartTimeParts();
  const [startHour, setStartHour] = useState(initialStartTime.hour);
  const [startMinute, setStartMinute] = useState(initialStartTime.minute);
  const [startPeriod, setStartPeriod] = useState<"am" | "pm">(
    initialStartTime.period,
  );
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [startAyah, setStartAyah] = useState(minStartAyah);
  const [endAyah, setEndAyah] = useState(() =>
    getDefaultEndAyat(minStartAyah, totalAyahs || minStartAyah),
  );
  const [durationHours, setDurationHours] = useState("0");
  const [durationMinutes, setDurationMinutes] = useState("0");

  const todayString = toDateString(new Date());
  const steps = useMemo(
    () => buildJuzMemorisationSteps(includeJuzSelection),
    [includeJuzSelection],
  );
  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  useEffect(() => {
    if (preselectedJuzId !== "all") {
      setSelectedJuzId(preselectedJuzId);
      return;
    }
    if (!incompleteGoals.some((goal) => goal.id === selectedJuzId)) {
      setSelectedJuzId(incompleteGoals[0]?.id ?? "");
    }
  }, [incompleteGoals, preselectedJuzId, selectedJuzId]);

  useEffect(() => {
    const nextStartAyah = getNextJuzMemorisationAyah(juzId, memorizedAyahs);
    setStartAyah(nextStartAyah);
    setEndAyah(
      getDefaultEndAyat(nextStartAyah, totalAyahs || nextStartAyah),
    );
  }, [juzId, memorizedAyahs, totalAyahs]);

  const resetFlow = useCallback(() => {
    setFlowMode("collapsed");
    setStepIndex(0);
    setSelectedDate(toDateString(new Date()));
    const nextStartAyah = getNextJuzMemorisationAyah(
      preselectedJuzId !== "all" ? preselectedJuzId : selectedJuzId,
      memorizedAyahs,
    );
    const nextEndAyah = getDefaultEndAyat(
      nextStartAyah,
      totalAyahs || nextStartAyah,
    );
    setStartAyah(nextStartAyah);
    setEndAyah(nextEndAyah);
    const now = getCurrentStartTimeParts();
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setIsPeriodDropdownOpen(false);
    setDurationHours("0");
    setDurationMinutes("0");
    if (preselectedJuzId !== "all") {
      setSelectedJuzId(preselectedJuzId);
    } else {
      setSelectedJuzId(incompleteGoals[0]?.id ?? "");
    }
  }, [
    incompleteGoals,
    memorizedAyahs,
    preselectedJuzId,
    selectedJuzId,
    setFlowMode,
    totalAyahs,
  ]);

  const isStepValid = useCallback(
    (step: QuranMemorisationJuzStepId) => {
      switch (step) {
        case "juz":
          return Boolean(selectedJuzId) && remainingAyahs > 0;
        case "date":
          return Boolean(selectedDate);
        case "startTime":
          return isValidStartTime(startHour, startMinute, startPeriod);
        case "ayahCount":
          return isValidJuzMemorisationAyahRange(juzId, startAyah, endAyah, {
            totalAyahs,
            memorizedAyahs,
          });
        case "timeSpent":
          return isValidTimeSpent(durationHours, durationMinutes);
        default:
          return false;
      }
    },
    [
      durationHours,
      durationMinutes,
      endAyah,
      juzId,
      memorizedAyahs,
      remainingAyahs,
      selectedDate,
      selectedJuzId,
      startAyah,
      startHour,
      startMinute,
      startPeriod,
      totalAyahs,
    ],
  );

  const canGoForward = !isLastStep && isStepValid(currentStep) && !isLogging;

  if (!flowDefinition || !config) return null;
  if (embedded && flowMode !== "active") return null;
  if (hideCollapsedSummary && !embedded && flowMode === "collapsed")
    return null;

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
  );

  const shiftDate = (direction: -1 | 1) => {
    const next = moment(selectedDate, "YYYY-MM-DD")
      .add(direction, "days")
      .format("YYYY-MM-DD");
    if (direction === 1 && next > todayString) return;
    setSelectedDate(next);
  };

  const handleBack = () => {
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
    if (!isLastStep) return;

    if (!steps.every((step) => isStepValid(step))) return;
    if (!Number.isFinite(itemNumber) || itemNumber < 1) return;

    const run = async () => {
      const ayahsMemorizedToday = getJuzAyahsMemorizedFromRange(
        startAyah,
        endAyah,
      );
      const hours = Number.parseInt(durationHours || "0", 10) || 0;
      const minutes = Number.parseInt(durationMinutes || "0", 10) || 0;
      const durationTotalMinutes = hours * 60 + minutes;
      if (durationTotalMinutes < 1) return;

      const startTime = `${startHour}:${startMinute} ${startPeriod}`;
      const sessionStartTime = formatSessionStartTimeForApi();

      try {
        await logMemorisationJuz({
          quranGoalType: "MEMORIZATION_JUZ",
          date: selectedDate,
          sessionStartTime,
          durationMinutes: durationTotalMinutes,
          itemType: "JUZ",
          itemNumber,
          fromAyah: startAyah,
          toAyah: endAyah,
        });
        await quranFrame?.refetch();
        memorisationContext?.bumpRefresh();

        onLogComplete?.({
          type: "quran-memorisation",
          goalType: "memorization",
          trackingType: "juz",
          goalId: flowDefinition.goalId,
          juzId,
          juzName: config.juzName,
          juzNumber,
          totalAyahs,
          date: selectedDate,
          startTime,
          startAyah,
          endAyah,
          ayahsMemorizedToday,
          timeSpentMinutes: durationTotalMinutes,
          hours,
          minutes,
          durationLabel: `${hours}h ${minutes}m`,
          memorizedAyahs: memorizedAyahs + ayahsMemorizedToday,
          progressPercentage: getJuzMemorisationProgressPercent(juzId),
          completed: isJuzFullyMemorized(juzId),
        });
        resetFlow();
      } catch {
        // Mutation onError already shows toast.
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
          icon: <QuranIconForSlider size={ms(24)} Color={Colors.light.white} />,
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
            goals={goals}
            selectedJuzId={selectedJuzId}
            onSelectJuz={setSelectedJuzId}
            styles={styles}
          />
        );
      case "date":
        return (
          <DateStep
            dateLabel={dateLabel}
            selectedDate={selectedDate}
            todayString={todayString}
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
      case "ayahCount": {
        const activeGoal =
          activeJuzGoal?.id === selectedJuzId
            ? activeJuzGoal
            : goals.find((goal) => goal.id === selectedJuzId);
        return (
          <MemorisationJuzAyahCountStep
            juzId={juzId}
            juzNumber={juzNumber}
            totalAyahs={totalAyahs}
            title={activeGoal?.displayName ?? activeGoal?.juzName}
            subtitle={activeGoal?.subtitle}
            rangeLabel={activeGoal?.rangeLabel}
            minStartAyah={minStartAyah}
            startAyah={startAyah}
            endAyah={endAyah}
            onChangeStartAyah={setStartAyah}
            onChangeEndAyah={setEndAyah}
            styles={styles}
          />
        );
      }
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
        canConfirm={isLastStep && steps.every((step) => isStepValid(step))}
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
