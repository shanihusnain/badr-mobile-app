import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { GoalData } from "../../home/components/goalsData";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import { DateStep } from "../components/DateStep";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import {
  DurationStep,
  StartTimeStep,
  getCurrentStartTimeParts,
} from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import { JuzLoggingTypeStep } from "../components/JuzLoggingTypeStep";
import { JuzRangeStep } from "../components/JuzRangeStep";
import { JuzStepper } from "../components/JuzStepper";
import { QuranAyatRangeSlider } from "../components/QuranAyatRangeSlider";
import { styles } from "../components/DailyProgressLogging.styles";
import { surahGoalStyles } from "../components/SurahRecitationGoals.styles";
import {
  AddLoggingFlowIcon,
  CalendarFlippingIcon,
  QuranImageIcon,
  QuranRecitationBySurahFlowCardImage,
  WhiteClockIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import {
  useLogQuranRecitationJuzGoal,
  type LogQuranRecitationJuzPayload,
} from "@/src/api/mutations/useLogQuranRecitationJuzGoal";
import {
  useGetQuranLoggingState,
  type QuranJuzRecitationLoggingState,
} from "@/src/api/queries/useGetQuranLoggingState";
import { getQuranJuzFlowDefinition } from "../loggingFlowRegistry";
import { QuranFlowLoadingCard } from "../components/QuranFlowLoadingCard";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import {
  clampToLoggingWindow,
  formatSegmentVerseLabel,
  getLoggingStateDateWindow,
  isAyahRangeAllowed,
  isJuzRangeOffered,
  juzNotOffered,
  allowedJuzLoggingTypes,
  initialEndAyah,
  useQuranLogIdempotencyKey,
  useSyncBrowseWeekToLoggingDate,
} from "../quranLoggingState";
import {
  buildJuzRecitationSteps,
  createDefaultDuration,
  isValidCompletionType,
  isValidStartTime,
  isValidTimeSpent,
  MAX_JUZ,
  MIN_JUZ,
  type CompletionDurationValue,
  type JuzCompletionType,
  type QuranJuzStepId,
} from "../quranRecitationJuzTarget";
import type { QuranJuzLogEntry } from "../types";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";

function splitDurationMinutes(total: number, parts: number): number[] {
  if (parts <= 0) return [];
  if (parts === 1) return [Math.max(0, total)];
  const base = Math.floor(total / parts);
  const remainder = total - base * parts;
  return Array.from({ length: parts }, (_, index) =>
    index === parts - 1 ? base + remainder : base,
  );
}

/**
 * Split `total` minutes by weight (ayahs read per juz), whole minutes that
 * add up exactly to `total` (largest remainders get the leftover minutes).
 */
function splitDurationByWeights(total: number, weights: number[]): number[] {
  const safeTotal = Math.max(0, total);
  const weightSum = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (weights.length === 0) return [];
  if (weightSum <= 0) return splitDurationMinutes(safeTotal, weights.length);
  const exact = weights.map((w) => (Math.max(0, w) / weightSum) * safeTotal);
  const result = exact.map(Math.floor);
  let leftover = safeTotal - result.reduce((sum, m) => sum + m, 0);
  const order = exact
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; leftover > 0; i = (i + 1) % order.length, leftover -= 1) {
    result[order[i].index] += 1;
  }
  return result;
}

type FlowMode = "collapsed" | "active";

type Props = {
  goalData: GoalData;
  hideCollapsedSummary?: boolean;
  embedded?: boolean;
  suppressOverlay?: boolean;
  flowMode?: FlowMode;
  onFlowModeChange?: (mode: FlowMode) => void;
  onLogComplete?: (entry: QuranJuzLogEntry) => void;
};

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

/**
 * Recitation by Juz wizard. The goal's juz, which are done or half-read, and
 * where a half-read juz continues come only from
 * `GET …/RECITATION_JUZ/logging-state`.
 */
export default function QuranJuzLoggingFlow({
  goalData,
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
  const { mutateAsync: logRecitationJuz, isPending: isLogging } =
    useLogQuranRecitationJuzGoal();
  const { data: loggingState, isPending: isLoggingStatePending } =
    useGetQuranLoggingState<QuranJuzRecitationLoggingState>("RECITATION_JUZ");
  const state = loggingState?.state ?? null;
  const idempotency = useQuranLogIdempotencyKey();
  const flowDefinition = useMemo(
    () => getQuranJuzFlowDefinition(goalData.id),
    [goalData.id],
  );

  /** The goal's juz (not always continuous), from the backend. */
  const goalJuz = useMemo(() => state?.goalJuz ?? [], [state?.goalJuz]);
  const goalMinJuz = goalJuz.length > 0 ? Math.min(...goalJuz) : MIN_JUZ;
  const goalMaxJuz = goalJuz.length > 0 ? Math.max(...goalJuz) : MAX_JUZ;
  const availableFullJuz = useMemo(
    () => state?.availableFullJuz ?? [],
    [state?.availableFullJuz],
  );
  const availablePartialJuz = useMemo(
    () => state?.availablePartialJuz ?? [],
    [state?.availablePartialJuz],
  );
  const fullExcludedJuz = useMemo(
    () => juzNotOffered(availableFullJuz, goalMinJuz, goalMaxJuz),
    [availableFullJuz, goalMaxJuz, goalMinJuz],
  );
  const partialExcludedJuz = useMemo(
    () => juzNotOffered(availablePartialJuz, goalMinJuz, goalMaxJuz),
    [availablePartialJuz, goalMaxJuz, goalMinJuz],
  );
  /** Full / Partial / Both, only where the backend lists leave something to pick. */
  const allowedTypes = useMemo(
    () => allowedJuzLoggingTypes(availableFullJuz, availablePartialJuz),
    [availableFullJuz, availablePartialJuz],
  );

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

  const suggested = state?.suggested;
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  const initialStartTime = getCurrentStartTimeParts();
  const [startHour, setStartHour] = useState(initialStartTime.hour);
  const [startMinute, setStartMinute] = useState(initialStartTime.minute);
  const [startPeriod, setStartPeriod] = useState<"am" | "pm">(
    initialStartTime.period,
  );
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [loggingType, setLoggingType] = useState<JuzCompletionType>("full");
  const [committedLoggingType, setCommittedLoggingType] =
    useState<JuzCompletionType>("full");
  // The trailing value is only a placeholder before logging-state loads (the flow
  // renders nothing until then); an option with nothing offered is hidden.
  const [fullStartJuz, setFullStartJuz] = useState(
    suggested?.fullStartJuz ?? availableFullJuz[0] ?? goalMinJuz,
  );
  const [fullEndJuz, setFullEndJuz] = useState(
    suggested?.fullStartJuz ?? availableFullJuz[0] ?? goalMinJuz,
  );
  const [partialJuz, setPartialJuz] = useState(
    suggested?.partialJuz ?? availablePartialJuz[0] ?? goalMinJuz,
  );
  const [startAyat, setStartAyat] = useState(1);
  const [endAyat, setEndAyat] = useState(1);
  const [fullDuration, setFullDuration] = useState<CompletionDurationValue>(
    createDefaultDuration(),
  );
  const [partialDuration, setPartialDuration] =
    useState<CompletionDurationValue>(createDefaultDuration());

  const todayString = toDateString(new Date());
  const { minSelectableDate, maxSelectableDate } =
    getLoggingStateDateWindow(loggingState);

  useEffect(() => {
    setSelectedDate((prev) =>
      clampToLoggingWindow(prev, { minSelectableDate, maxSelectableDate }),
    );
  }, [minSelectableDate, maxSelectableDate]);

  useSyncBrowseWeekToLoggingDate(loggingState, selectedDate);

  const steps = useMemo(
    () => buildJuzRecitationSteps(committedLoggingType),
    [committedLoggingType],
  );

  const partialEntry = useMemo(
    () => state?.juz.find((entry) => entry.juz === partialJuz) ?? null,
    [partialJuz, state?.juz],
  );
  const partialSlider = partialEntry?.slider ?? null;

  /** "Both": the partial juz comes after the full range. */
  const minPartialJuz =
    committedLoggingType === "both"
      ? Math.min(fullEndJuz + 1, goalMaxJuz)
      : goalMinJuz;

  // When the backend state changes (a log, a delete, another device), move any
  // pick that is no longer offered to the backend's suggestion.
  useEffect(() => {
    if (!state) return;
    const offeredFull = new Set(state.availableFullJuz);
    const offeredPartial = new Set(state.availablePartialJuz);
    // No fallback juz of our own: with nothing offered the option is hidden.
    const fullSeed =
      state.suggested.fullStartJuz ?? state.availableFullJuz[0] ?? null;
    const partialSeed =
      state.suggested.partialJuz ?? state.availablePartialJuz[0] ?? null;
    if (fullSeed != null) {
      setFullStartJuz((prev) => (offeredFull.has(prev) ? prev : fullSeed));
      setFullEndJuz((prev) => (offeredFull.has(prev) ? prev : fullSeed));
    }
    if (partialSeed != null) {
      setPartialJuz((prev) => (offeredPartial.has(prev) ? prev : partialSeed));
    }
  }, [state]);

  // Keep the chosen logging type to one the backend lists allow.
  useEffect(() => {
    if (allowedTypes.length === 0 || allowedTypes.includes(loggingType)) {
      return;
    }
    setLoggingType(allowedTypes[0]);
  }, [allowedTypes, loggingType]);

  useEffect(() => {
    setStepIndex((index) => Math.min(index, Math.max(steps.length - 1, 0)));
  }, [steps.length]);

  // The ayah handles open where the backend says: start locked at the next
  // ayah, end one ayah after it (smallest range); the user drags it from there.
  useEffect(() => {
    if (!partialSlider || partialSlider.startAyah == null) return;
    setStartAyat(partialSlider.startAyah);
    setEndAyat(initialEndAyah(partialSlider));
  }, [partialSlider]);

  useEffect(() => {
    if (committedLoggingType !== "both") return;
    if (partialJuz >= minPartialJuz && availablePartialJuz.includes(partialJuz)) {
      return;
    }
    const next = availablePartialJuz.find((juz) => juz >= minPartialJuz);
    if (next != null) setPartialJuz(next);
  }, [availablePartialJuz, committedLoggingType, minPartialJuz, partialJuz]);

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
    setLoggingType("full");
    setCommittedLoggingType("full");
    const fullSeed = suggested?.fullStartJuz ?? availableFullJuz[0];
    if (fullSeed != null) {
      setFullStartJuz(fullSeed);
      setFullEndJuz(fullSeed);
    }
    const partialSeed = suggested?.partialJuz ?? availablePartialJuz[0];
    if (partialSeed != null) setPartialJuz(partialSeed);
    setFullDuration(createDefaultDuration());
    setPartialDuration(createDefaultDuration());
    idempotency.clear();
  }, [
    availableFullJuz,
    availablePartialJuz,
    idempotency,
    maxSelectableDate,
    minSelectableDate,
    setFlowMode,
    suggested?.fullStartJuz,
    suggested?.partialJuz,
  ]);
  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  const isStepValid = useCallback(
    (step: QuranJuzStepId) => {
      switch (step) {
        case "date":
          return Boolean(selectedDate);
        case "startTime":
          return isValidStartTime(startHour, startMinute, startPeriod);
        case "completionType":
          return (
            isValidCompletionType(loggingType) &&
            allowedTypes.includes(loggingType)
          );
        case "fullJuzRange":
          return isJuzRangeOffered(fullStartJuz, fullEndJuz, availableFullJuz);
        case "partialJuz":
          return (
            partialJuz >= minPartialJuz &&
            availablePartialJuz.includes(partialJuz)
          );
        case "ayatRange":
          return isAyahRangeAllowed(partialSlider, startAyat, endAyat);
        case "timeSpentFull":
          return isValidTimeSpent(fullDuration.hours, fullDuration.minutes);
        case "timeSpentPartial":
          return isValidTimeSpent(
            partialDuration.hours,
            partialDuration.minutes,
          );
        default:
          return false;
      }
    },
    [
      allowedTypes,
      availableFullJuz,
      availablePartialJuz,
      endAyat,
      fullDuration.hours,
      fullDuration.minutes,
      fullEndJuz,
      fullStartJuz,
      loggingType,
      minPartialJuz,
      partialDuration.hours,
      partialDuration.minutes,
      partialJuz,
      partialSlider,
      selectedDate,
      startAyat,
      startHour,
      startMinute,
      startPeriod,
    ],
  );

  const canGoForward = !isLastStep && isStepValid(currentStep) && !isLogging;
  const canConfirm =
    !isLogging && isLastStep && steps.every((step) => isStepValid(step));

  if (!flowDefinition) return null;
  if (embedded && flowMode !== "active") return null;
  if (hideCollapsedSummary && !embedded && flowMode === "collapsed")
    return null;

  // Nothing to log: no state yet, every goal juz done, cycle over or goal off.
  // First response still on its way: keep the card's box with a loader.
  if (isLoggingStatePending) return <QuranFlowLoadingCard />;
  if (!loggingState?.canLog || !state) return null;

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
    if (minSelectableDate && direction === -1 && next < minSelectableDate) {
      return;
    }
    if (maxSelectableDate && direction === 1 && next > maxSelectableDate) {
      return;
    }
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

    if (currentStep === "completionType") {
      setCommittedLoggingType(loggingType);
    }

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
    if (!isLastStep) {
      handleForward();
      return;
    }

    if (!canConfirm) return;

    const startTime = `${startHour}:${startMinute} ${startPeriod}`;
    const sessionStartTime = formatSessionStartTimeForApi();
    const fullMinutes =
      (Number.parseInt(fullDuration.hours || "0", 10) || 0) * 60 +
      (Number.parseInt(fullDuration.minutes || "0", 10) || 0);
    const partialMinutes =
      (Number.parseInt(partialDuration.hours || "0", 10) || 0) * 60 +
      (Number.parseInt(partialDuration.minutes || "0", 10) || 0);

    const entry: QuranJuzLogEntry = {
      type: "quran-juz",
      goalId: flowDefinition.goalId,
      date: selectedDate,
      startTime,
      completionType: committedLoggingType,
      fullJuzRange:
        committedLoggingType === "partial"
          ? null
          : { startJuz: fullStartJuz, endJuz: fullEndJuz },
      partialJuz: committedLoggingType === "full" ? null : partialJuz,
      ayatRange:
        committedLoggingType === "full" ? null : { startAyat, endAyat },
      // "Both" asks once: the total sits in fullTimeSpentMinutes.
      fullTimeSpentMinutes:
        committedLoggingType === "partial" ? null : fullMinutes,
      partialTimeSpentMinutes:
        committedLoggingType === "partial" ? partialMinutes : null,
      targetJuzCount: state.targetJuzCount,
    };

    const run = async () => {
      const payloads: LogQuranRecitationJuzPayload[] = [];
      let partialShareMinutes = partialMinutes;

      if (committedLoggingType === "full" || committedLoggingType === "both") {
        // Every juz in the range is one the backend offered (step validation).
        const juzNumbers: number[] = [];
        for (let juz = fullStartJuz; juz <= fullEndJuz; juz += 1) {
          juzNumbers.push(juz);
        }
        // "Both": one time for the sitting, shared by ayahs read across the
        // full juz and the partial range (the partial juz is the last weight).
        const partialAyahs = Math.max(0, endAyat - startAyat + 1);
        const durations =
          committedLoggingType === "both"
            ? splitDurationByWeights(fullMinutes, [
                ...juzNumbers.map(
                  (juz) =>
                    state.juz.find((item) => item.juz === juz)?.totalAyahs ?? 0,
                ),
                partialAyahs,
              ])
            : splitDurationMinutes(fullMinutes, juzNumbers.length);
        partialShareMinutes =
          committedLoggingType === "both"
            ? (durations[juzNumbers.length] ?? 0)
            : partialMinutes;
        juzNumbers.forEach((juz, index) => {
          const juzEntry = state.juz.find((item) => item.juz === juz);
          if (!juzEntry) return;
          payloads.push({
            quranGoalType: "RECITATION_JUZ",
            date: selectedDate,
            sessionStartTime,
            durationMinutes: durations[index] ?? 0,
            itemType: "JUZ",
            itemNumber: juz,
            fromAyah: 1,
            toAyah: juzEntry.totalAyahs,
          });
        });
      }

      if (
        committedLoggingType === "partial" ||
        committedLoggingType === "both"
      ) {
        payloads.push({
          quranGoalType: "RECITATION_JUZ",
          date: selectedDate,
          sessionStartTime,
          durationMinutes: partialShareMinutes,
          itemType: "JUZ",
          itemNumber: partialJuz,
          fromAyah: startAyat,
          toAyah: endAyat,
        });
      }

      if (payloads.length === 0) return;

      // One request per juz, each with its own key from this save. A retry
      // after a partial failure replays the juz already saved and only saves
      // the rest.
      const saveKey = idempotency.keyFor(payloads);
      const keyedPayloads = payloads.map((payload, index) => ({
        ...payload,
        idempotencyKey: `${saveKey}-${index + 1}`,
      }));

      try {
        await logRecitationJuz(keyedPayloads);
        await quranFrame?.refetch();
        onLogComplete?.(entry);
        resetFlow();
      } catch {
        // Mutation onError shows the backend message and re-reads the state.
      }
    };

    void run();
  };

  const getStepHeader = (step: QuranJuzStepId) => {
    switch (step) {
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
      case "completionType":
        return {
          icon: <QuranImageIcon color={Colors.light.white} size={ms(24)} />,
          label: t("progressLogging.completionTypeTitle"),
        };
      case "fullJuzRange":
        return {
          icon: <QuranImageIcon color={Colors.light.white} size={ms(24)} />,
          label: t("progressLogging.selectFullJuz"),
        };
      case "partialJuz":
        return {
          icon: <QuranImageIcon color={Colors.light.white} size={ms(24)} />,
          label: t("progressLogging.selectPartialJuz"),
        };
      case "ayatRange":
        return {
          icon: <QuranImageIcon color={Colors.light.white} size={ms(24)} />,
          label: t("progressLogging.selectAyatRange"),
        };
      case "timeSpentFull":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label: t("progressLogging.enterTimeSpent"),
        };
      case "timeSpentPartial":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label: t("progressLogging.enterTimeSpent"),
        };
    }
  };

  const renderStepContent = (step: QuranJuzStepId) => {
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
      case "completionType":
        return (
          <JuzLoggingTypeStep
            enabledOptions={allowedTypes}
            selectedType={loggingType}
            onSelectType={setLoggingType}
            styles={styles}
          />
        );
      case "fullJuzRange":
        return (
          <JuzRangeStep
            startJuz={fullStartJuz}
            endJuz={fullEndJuz}
            onChangeStartJuz={setFullStartJuz}
            onChangeEndJuz={setFullEndJuz}
            styles={styles}
            minJuz={goalMinJuz}
            maxJuz={goalMaxJuz}
            // Juz the backend does not offer for Full are skipped.
            excludedJuz={fullExcludedJuz}
          />
        );
      case "partialJuz":
        return (
          <View style={{ marginTop: ms(20), width: "100%", gap: ms(2) }}>
            <View style={{ alignItems: "center" }}>
              <JuzStepper
                value={partialJuz}
                min={minPartialJuz}
                max={goalMaxJuz}
                // Juz the backend does not offer for Partial are skipped.
                excluded={partialExcludedJuz}
                onChange={setPartialJuz}
                styles={styles}
              />
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={{
                width: "100%",
                color: Colors.light.white,
                fontSize: ms(9.5),
                lineHeight: ms(14),
                // Always reserve 2-line height so the stepper doesn't shift
                // when the range label fits on one line (e.g. j11 vs j10).
                minHeight: ms(28),
                fontFamily: fonts.primary.medium,
                fontWeight: "500",
                textAlign: "center",
                opacity: 0.6,
              }}
            >
              {partialEntry
                ? `${partialEntry.subtitle || partialEntry.name} (${formatNumber(
                    partialEntry.totalAyahs,
                  )} ${t("progressLogging.versesCountLabel")})`
                : ""}
            </Text>
          </View>
        );
      case "ayatRange":
        return (
          <QuranAyatRangeSlider
            startAyat={startAyat}
            endAyat={endAyat}
            minStartAyat={partialSlider?.startAyah ?? 1}
            freezeStartHandle
            verseCount={partialSlider?.totalAyahs ?? 1}
            formatVerseLabel={(position) =>
              formatSegmentVerseLabel(
                partialEntry?.segments,
                position,
                formatNumber,
              )
            }
            onChangeStartAyat={setStartAyat}
            onChangeEndAyat={setEndAyat}
            styles={styles}
          />
        );
      case "timeSpentFull":
        return (
          <DurationStep
            durationHours={fullDuration.hours}
            setDurationHours={(value) =>
              setFullDuration((prev) => ({ ...prev, hours: value }))
            }
            durationMinutes={fullDuration.minutes}
            setDurationMinutes={(value) =>
              setFullDuration((prev) => ({ ...prev, minutes: value }))
            }
            styles={styles}
          />
        );
      case "timeSpentPartial":
        return (
          <DurationStep
            durationHours={partialDuration.hours}
            setDurationHours={(value) =>
              setPartialDuration((prev) => ({ ...prev, hours: value }))
            }
            durationMinutes={partialDuration.minutes}
            setDurationMinutes={(value) =>
              setPartialDuration((prev) => ({ ...prev, minutes: value }))
            }
            styles={styles}
          />
        );
    }
  };

  const stepHeader = getStepHeader(currentStep);
  const showOverlay = flowMode === "active" && !suppressOverlay;
  const isAyahRangeStep = currentStep === "ayatRange";

  const flowCard = (
    <View style={styles.flowCardLayer}>
      <FlowCard
        headerIcon={stepHeader.icon}
        headerLabel={stepHeader.label}
        onBack={handleBack}
        onForward={handleForward}
        onConfirm={handleConfirm}
        canGoForward={canGoForward}
        canGoBack={stepIndex > 0 && !isLogging}
        canConfirm={canConfirm}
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

  const flowLayer = (
    <>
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

      {flowMode === "collapsed" && !hideCollapsedSummary ? (
        <View style={[surahGoalStyles.card, surahGoalStyles.cardActive]}>
          <View style={surahGoalStyles.bodyRow}>
            <View style={surahGoalStyles.iconCircle}>
              <QuranRecitationBySurahFlowCardImage
                size={ms(25)}
                color={Colors.light.white}
              />
            </View>
            <View style={surahGoalStyles.textColumn}>
              <View style={surahGoalStyles.statusChip}>
                <Text style={surahGoalStyles.statusChipText}>
                  {t("progressLogging.inProgress")}
                </Text>
              </View>
              <View style={surahGoalStyles.textLines}>
                <Text style={surahGoalStyles.surahName} numberOfLines={2}>
                  {t("progressLogging.juzGoalTitle", {
                    completed: formatNumber(state.completedJuzCount),
                    target: formatNumber(state.targetJuzCount),
                    defaultValue: goalData.title,
                  })}
                </Text>
                <Text style={surahGoalStyles.metaRegular}>
                  {`(`}
                  <Text style={surahGoalStyles.metaBold}>
                    {formatNumber(state.targetJuzCount)}
                  </Text>
                  {` ${t("progressLogging.unitJuz")})`}
                </Text>
              </View>
            </View>
          </View>

          <View style={surahGoalStyles.footerRow} />

          <TouchableOpacity
            style={surahGoalStyles.addButtonIconOnly}
            onPress={() => setFlowMode("active")}
            activeOpacity={0.8}
          >
            <AddLoggingFlowIcon size={ms(31)} />
          </TouchableOpacity>
        </View>
      ) : (
        flowCard
      )}
    </>
  );

  const wrapperStyle = hideCollapsedSummary
    ? flowMode === "active"
      ? styles.activeSection
      : undefined
    : [styles.section, flowMode === "active" && styles.activeSection];

  return (
    <View style={wrapperStyle}>
      {!hideCollapsedSummary ? (
        <Text
          style={[
            styles.sectionTitle,
            showOverlay && styles.sectionTitleAboveOverlay,
          ]}
        >
          {t("progressLogging.myProgress")}
        </Text>
      ) : null}
      <View style={styles.cardAnchor}>{flowLayer}</View>
    </View>
  );
}
