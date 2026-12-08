import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { useLogQuranRecitationCompletionGoal } from "@/src/api/mutations/useLogQuranRecitationCompletionGoal";
import {
  useGetQuranLoggingState,
  type QuranCompletionLoggingState,
} from "@/src/api/queries/useGetQuranLoggingState";
import { GoalData } from "../../home/components/goalsData";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import { DateStep } from "../components/DateStep";
import { QuranFlowLoadingCard } from "../components/QuranFlowLoadingCard";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import { DurationStep, StartTimeStep, getCurrentStartTimeParts } from "../components/TimePickerSteps";
import { FlowCard } from "../components/FlowCard";
import { CompletionTypeStep } from "../components/CompletionTypeStep";
import { JuzRangeStep } from "../components/JuzRangeStep";
import { JuzStepper } from "../components/JuzStepper";
import { QuranAyatRangeSlider } from "../components/QuranAyatRangeSlider";
import { styles } from "../components/DailyProgressLogging.styles";
import {
  CalendarFlippingIcon,
  QuranImageIcon,
  WhiteClockIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import { getQuranCompletionFlowDefinition } from "../loggingFlowRegistry";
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
  buildCompletionSteps,
  createDefaultDuration,
  isValidCompletionType,
  isValidStartTime,
  isValidTimeSpent,
  MAX_JUZ,
  MIN_JUZ,
  type CompletionDurationValue,
  type CompletionType,
  type QuranCompletionStepId,
} from "../quranRecitationCompletionTarget";
import type { QuranCompletionLogEntry } from "../types";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";

type FlowMode = "collapsed" | "active";

type Props = {
  goalData: GoalData;
  hideCollapsedSummary?: boolean;
  embedded?: boolean;
  suppressOverlay?: boolean;
  flowMode?: FlowMode;
  onFlowModeChange?: (mode: FlowMode) => void;
  onLogComplete?: (entry: QuranCompletionLogEntry) => void;
};

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

/**
 * Recitation by Completion wizard. Where the user is up to (completion number,
 * which juz are done or half-read, where a half-read juz continues) comes only
 * from `GET …/RECITATION_COMPLETION/logging-state`.
 */
export default function QuranCompletionLoggingFlow({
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
  const { mutateAsync: logRecitationCompletion, isPending: isLogging } =
    useLogQuranRecitationCompletionGoal();
  const { data: loggingState, isPending: isLoggingStatePending } =
    useGetQuranLoggingState<QuranCompletionLoggingState>(
      "RECITATION_COMPLETION",
    );
  const state = loggingState?.state ?? null;
  const idempotency = useQuranLogIdempotencyKey();

  const flowDefinition = useMemo(
    () => getQuranCompletionFlowDefinition(goalData.id),
    [goalData.id],
  );

  const availableFullJuz = useMemo(
    () => state?.availableFullJuz ?? [],
    [state?.availableFullJuz],
  );
  const availablePartialJuz = useMemo(
    () => state?.availablePartialJuz ?? [],
    [state?.availablePartialJuz],
  );
  const fullExcludedJuz = useMemo(
    () => juzNotOffered(availableFullJuz, MIN_JUZ, MAX_JUZ),
    [availableFullJuz],
  );
  const partialExcludedJuz = useMemo(
    () => juzNotOffered(availablePartialJuz, MIN_JUZ, MAX_JUZ),
    [availablePartialJuz],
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
  const [completionType, setCompletionType] = useState<CompletionType>("full");
  const [committedCompletionType, setCommittedCompletionType] =
    useState<CompletionType>("full");
  // The trailing value is only a placeholder before logging-state loads (the flow
  // renders nothing until then); an option with nothing offered is hidden.
  const [fullStartJuz, setFullStartJuz] = useState(
    suggested?.fullStartJuz ?? availableFullJuz[0] ?? MIN_JUZ,
  );
  const [fullEndJuz, setFullEndJuz] = useState(
    suggested?.fullStartJuz ?? availableFullJuz[0] ?? MIN_JUZ,
  );
  const [partialJuz, setPartialJuz] = useState(
    suggested?.partialJuz ?? availablePartialJuz[0] ?? MIN_JUZ,
  );
  const [startAyat, setStartAyat] = useState(1);
  const [endAyat, setEndAyat] = useState(1);
  const [fullDuration, setFullDuration] = useState<CompletionDurationValue>(
    createDefaultDuration(),
  );
  const [partialDuration, setPartialDuration] =
    useState<CompletionDurationValue>(createDefaultDuration());

  const todayString = toDateString(new Date());
  const dateWindow = getLoggingStateDateWindow(loggingState);
  const { minSelectableDate, maxSelectableDate } = dateWindow;

  useEffect(() => {
    setSelectedDate((prev) =>
      clampToLoggingWindow(prev, { minSelectableDate, maxSelectableDate }),
    );
  }, [minSelectableDate, maxSelectableDate]);

  useSyncBrowseWeekToLoggingDate(loggingState, selectedDate);

  const steps = useMemo(
    () => buildCompletionSteps(committedCompletionType),
    [committedCompletionType],
  );

  const partialEntry = useMemo(
    () => state?.juz.find((entry) => entry.juz === partialJuz) ?? null,
    [partialJuz, state?.juz],
  );
  const partialSlider = partialEntry?.slider ?? null;

  /** "Both": the partial juz comes after the full range. */
  const minPartialJuz =
    committedCompletionType === "both"
      ? Math.min(fullEndJuz + 1, MAX_JUZ)
      : MIN_JUZ;

  useEffect(() => {
    setStepIndex((index) => Math.min(index, Math.max(steps.length - 1, 0)));
  }, [steps.length]);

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
    if (allowedTypes.length === 0 || allowedTypes.includes(completionType)) {
      return;
    }
    setCompletionType(allowedTypes[0]);
  }, [allowedTypes, completionType]);

  useEffect(() => {
    if (committedCompletionType !== "both") return;
    if (partialJuz >= minPartialJuz && availablePartialJuz.includes(partialJuz)) {
      return;
    }
    const next = availablePartialJuz.find((juz) => juz >= minPartialJuz);
    if (next != null) setPartialJuz(next);
  }, [availablePartialJuz, committedCompletionType, minPartialJuz, partialJuz]);

  // The ayah handles open where the backend says: start locked at the next
  // ayah, end one ayah after it (smallest range); the user drags it from there.
  useEffect(() => {
    if (!partialSlider || partialSlider.startAyah == null) return;
    setStartAyat(partialSlider.startAyah);
    setEndAyat(initialEndAyah(partialSlider));
  }, [partialSlider]);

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
    setCompletionType("full");
    setCommittedCompletionType("full");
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
    (step: QuranCompletionStepId) => {
      switch (step) {
        case "date":
          return Boolean(selectedDate);
        case "startTime":
          return isValidStartTime(startHour, startMinute, startPeriod);
        case "completionType":
          return (
            isValidCompletionType(completionType) &&
            allowedTypes.includes(completionType)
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
      completionType,
      endAyat,
      fullDuration.hours,
      fullDuration.minutes,
      fullEndJuz,
      fullStartJuz,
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

  const canGoForward = !isLogging && !isLastStep && isStepValid(currentStep);
  const canConfirm =
    !isLogging && isLastStep && steps.every((step) => isStepValid(step));

  if (!flowDefinition) return null;
  if (embedded && flowMode !== "active") return null;
  if (hideCollapsedSummary && !embedded && flowMode === "collapsed")
    return null;

  // First response still on its way: keep the card's box with a loader.
  if (isLoggingStatePending) return <QuranFlowLoadingCard />;
  // Nothing to log: goal complete, cycle over or goal off.
  if (!loggingState?.canLog || !state || state.currentCompletion == null) {
    return null;
  }
  const currentCompletion = state.currentCompletion;
  const completionLabel = state.currentCompletionLabel;

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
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
      setCommittedCompletionType(completionType);
    }

    setStepIndex((index) => index + 1);
  };

  const handleConfirm = () => {
    if (!isLastStep) {
      handleForward();
      return;
    }

    if (!steps.every((step) => isStepValid(step))) return;
    if (isLogging) return;

    const startTime = `${startHour}:${startMinute} ${startPeriod}`;
    const hourNum = Number.parseInt(startHour, 10) || 0;
    const minuteNum = Number.parseInt(startMinute, 10) || 0;
    let hour24 = hourNum % 12;
    if (startPeriod === "pm") hour24 += 12;
    const sessionStartTime = `${String(Math.max(0, hour24)).padStart(2, "0")}:${String(Math.max(0, minuteNum)).padStart(2, "0")}`;

    const fullMinutes =
      (Number.parseInt(fullDuration.hours || "0", 10) || 0) * 60 +
      (Number.parseInt(fullDuration.minutes || "0", 10) || 0);
    const partialMinutes =
      (Number.parseInt(partialDuration.hours || "0", 10) || 0) * 60 +
      (Number.parseInt(partialDuration.minutes || "0", 10) || 0);

    const entry: QuranCompletionLogEntry = {
      type: "quran-completion",
      goalId: flowDefinition.goalId,
      date: selectedDate,
      startTime,
      completionNumber: currentCompletion,
      completionType: committedCompletionType,
      fullJuzRange:
        committedCompletionType === "partial"
          ? null
          : { startJuz: fullStartJuz, endJuz: fullEndJuz },
      partialJuz: committedCompletionType === "full" ? null : partialJuz,
      ayatRange:
        committedCompletionType === "full" ? null : { startAyat, endAyat },
      fullTimeSpentMinutes:
        committedCompletionType === "partial" ? null : fullMinutes,
      partialTimeSpentMinutes:
        committedCompletionType === "full" ? null : partialMinutes,
      targetCompletions: state.targetCompletions,
    };

    const run = async () => {
      const payload: Parameters<typeof logRecitationCompletion>[0] = {
        quranGoalType: "RECITATION_COMPLETION",
        date: selectedDate,
        sessionStartTime,
      };

      if (
        committedCompletionType === "full" ||
        committedCompletionType === "both"
      ) {
        payload.fromItemNumber = fullStartJuz;
        payload.toItemNumber = fullEndJuz;
      }

      if (
        committedCompletionType === "partial" ||
        committedCompletionType === "both"
      ) {
        payload.itemNumber = partialJuz;
        payload.fromAyah = startAyat;
        payload.toAyah = endAyat;
      }

      // API accepts a single session duration — sum full + partial for Both.
      const durationMinutes =
        committedCompletionType === "full"
          ? fullMinutes
          : committedCompletionType === "partial"
            ? partialMinutes
            : fullMinutes + partialMinutes;
      if (durationMinutes > 0) {
        payload.durationMinutes = durationMinutes;
      }

      try {
        await logRecitationCompletion({
          ...payload,
          idempotencyKey: idempotency.keyFor(payload),
        });
        await quranFrame?.refetch();
        onLogComplete?.(entry);
        resetFlow();
      } catch {
        // Mutation onError shows the backend message and re-reads the state.
      }
    };

    void run();
  };

  const getStepHeader = (step: QuranCompletionStepId) => {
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
          // One-completion goals have no "C1" label: use the By Juz wording.
          label: completionLabel
            ? t("progressLogging.completionTypeSelectTitle", {
                completion: completionLabel,
              })
            : t("progressLogging.completionTypeTitle"),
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
          label:
            committedCompletionType === "both"
              ? t("progressLogging.enterTimeSpentFullJuz")
              : t("progressLogging.enterTimeSpent"),
        };
      case "timeSpentPartial":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label:
            committedCompletionType === "partial"
              ? t("progressLogging.enterTimeSpent")
              : t("progressLogging.enterTimeSpentPartialJuz"),
        };
    }
  };

  const renderStepContent = (step: QuranCompletionStepId) => {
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
          <CompletionTypeStep
            enabledOptions={allowedTypes}
            selectedType={completionType}
            onSelectType={setCompletionType}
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
            minJuz={MIN_JUZ}
            maxJuz={MAX_JUZ}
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
                max={MAX_JUZ}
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
                canGoBack={stepIndex > 0}
        canConfirm={canConfirm}
        isConfirmLoading={isLogging}
                styles={styles}
        style={styles.inPlaceFlowCard}
        contentStyle={
          isAyahRangeStep ? styles.flowContentAyahRange : undefined
        }
        headerStyle={
          isAyahRangeStep ? styles.flowHeaderAyahRange : undefined
        }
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
        <View style={styles.summaryCard}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {t("progressLogging.inProgress")}
            </Text>
          </View>

          <View style={styles.summaryBody}>
            <View style={styles.summaryIconCircle}>
              <MaterialCommunityIcons
                name="book-open-page-variant"
                size={ms(20)}
                color={Colors.light.white}
              />
            </View>
            <View style={styles.summaryTextBlock}>
              <Text style={styles.summaryTitle}>
                {t("progressLogging.completionGoalTitle", {
                  target: formatNumber(state.targetCompletions),
                  current: formatNumber(currentCompletion),
                  defaultValue: goalData.title,
                })}
              </Text>
              <Text style={styles.summarySubtext}>
                <Text style={styles.summarySubtextRegular}>
                  ({t("progressLogging.total")}{" "}
                </Text>
                <Text style={styles.summarySubtextBold}>
                  {formatNumber(state.targetCompletions)}{" "}
                </Text>
                <Text style={styles.summarySubtextRegular}>
                  {t("progressLogging.unitCompletions")})
                </Text>
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setFlowMode("active")}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={ms(22)} color={Colors.light.white} />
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
