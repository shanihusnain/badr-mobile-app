import React, { useMemo } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import {
  AddLoggingFlowIcon,
  QuranRecitationBySurahFlowCardImage,
} from "@/assets/icons";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  quranFrameCycleEnded,
  quranFrameShowsInsights,
} from "@/src/utils/quranGoalFrameMap";
import { stripEnglishParenthetical } from "@/src/utils/quranGoalMap";
import { GoalData } from "../../home/components/goalsData";
import QuranRecitationLoggingFlow from "../flows/QuranRecitationLoggingFlow";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import {
  toSurahTargetConfig,
  type SurahRecitationGoal,
} from "../quranRecitationSurahGoals";
import type { QuranRecitationLogEntry } from "../types";
import { FLOW_CARD_HEIGHT, styles } from "./DailyProgressLogging.styles";
import { resolveQuranGoalCardStatusLabel } from "./resolveQuranGoalCardStatusLabel";
import { surahGoalStyles } from "./SurahRecitationGoals.styles";
import { ms } from "@/src/utils/responsive";

type Props = {
  goal: SurahRecitationGoal;
  goalData: GoalData;
  cardWidth: number;
  isInView: boolean;
  isFlowActive: boolean;
  onStartFlow: (goalId: string) => void;
  onFlowClose: () => void;
  onLogComplete?: (entry: QuranRecitationLogEntry) => void;
};

export function SurahRecitationGoalCard({
  goal,
  goalData,
  cardWidth,
  isInView,
  isFlowActive,
  onStartFlow,
  onFlowClose,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const quranFrame = useOptionalQuranGoalFrameContext();
  const isFullyAchieved =
    (quranFrame?.frame?.goal.achievementPct ?? 0) >= 100 ||
    goal.completed === true ||
    goal.status === "achieved";
  const showInsights =
    isFullyAchieved ||
    (quranFrame?.frame ? quranFrameShowsInsights(quranFrame.frame) : false);

  const statusChip = useMemo(
    () =>
      resolveQuranGoalCardStatusLabel({
        status: goal.status,
        pillLabel: goal.pillLabel,
        progressPercent: goal.achievementPercent,
        completed: goal.completed || goal.status === "achieved",
        cycleEnded: quranFrame?.frame
          ? quranFrameCycleEnded(quranFrame.frame)
          : false,
        t,
        formatNumber,
      }),
    [
      formatNumber,
      goal.achievementPercent,
      goal.completed,
      goal.pillLabel,
      goal.status,
      isInView,
      quranFrame?.frame,
      t,
    ],
  );

  const quantityLabel = formatNumber(goal.quantity);
  const cycleTotalLabel = formatNumber(goal.cycleTotal);
  const fallbackSubtitle = goal.subtitle?.trim() || "";

  const frequencyLine = t(
    goal.frequency === "daily"
      ? quantityLabel === "1"
        ? "progressLogging.oneTimeDaily"
        : "progressLogging.surahTimesDaily"
      : quantityLabel === "1"
        ? "progressLogging.oneTimeWeekly"
        : "progressLogging.surahTimesWeekly",
    { count: quantityLabel },
  );

  const handleLogProgress = () => {
    onStartFlow(goal.id);
  };

  const handleFlowModeChange = (mode: "collapsed" | "active") => {
    if (mode === "collapsed") {
      onFlowClose();
    }
  };

  const canLog = goal.canLog !== false && !isFullyAchieved;

  // Weekly surah whose target is already met this week → plus stays visible but
  // disabled until the next cycle week. The screen frame is always the CURRENT
  // week for the selected surah, so only that card can be read; placeholder data
  // (previous surah's week while the new one loads) is ignored.
  const frameWeek = quranFrame?.frame?.week;
  const isSelectedSurahFrame =
    quranFrame?.isPlaceholderData !== true &&
    goal.itemNumber != null &&
    quranFrame?.itemNumber === goal.itemNumber;
  const weeklyTarget = Math.max(
    1,
    Number(frameWeek?.weeklyTarget ?? goal.quantity) || goal.quantity,
  );
  const loggedThisWeek = (frameWeek?.days ?? []).reduce(
    (sum, day) => sum + (Number(day.value) || 0),
    0,
  );
  const isWeeklyTargetMet =
    goal.frequency === "weekly" &&
    isSelectedSurahFrame &&
    loggedThisWeek >= weeklyTarget;
  const isLogDisabled = !canLog || isWeeklyTargetMet;

  return (
    <View
      style={[
        { width: cardWidth, height: FLOW_CARD_HEIGHT },
        isFlowActive ? styles.activeSection : undefined,
      ]}
    >
      <View style={surahGoalStyles.cardAnchor}>
        {!isFlowActive ? (
          <View
            style={[
              surahGoalStyles.card,
              isInView
                ? surahGoalStyles.cardActive
                : surahGoalStyles.cardInactive,
            ]}
          >
            <View style={surahGoalStyles.bodyRow}>
              <View style={surahGoalStyles.iconCircle}>
                <QuranRecitationBySurahFlowCardImage
                  size={ms(26)}
                  color={Colors.light.white}
                />
              </View>

              <View style={surahGoalStyles.textColumn}>
                <View
                  style={[
                    surahGoalStyles.statusChip,
                    statusChip.isNotStarted && surahGoalStyles.statusChipNotStarted,
                    statusChip.showPercent &&
                      surahGoalStyles.statusChipAchieved,
                  ]}
                >
                  <Text
                    style={[
                      surahGoalStyles.statusChipText,
                      statusChip.isNotStarted && surahGoalStyles.statusChipTextNotStarted,
                      statusChip.showPercent &&
                        surahGoalStyles.statusChipTextAchieved,
                    ]}
                  >
                    {statusChip.label}
                  </Text>
                </View>

                <View style={surahGoalStyles.textLines}>
                  <Text style={surahGoalStyles.surahName} numberOfLines={2}>
                    {t("progressLogging.surahNameLabel", {
                      name: stripEnglishParenthetical(goal.surahName),
                    })}
                  </Text>
                  {fallbackSubtitle ? (
                    <Text style={surahGoalStyles.metaRegular}>
                      {fallbackSubtitle}
                    </Text>
                  ) : (
                    <>
                      <Text style={surahGoalStyles.metaRegular}>
                        {frequencyLine.includes(quantityLabel) ? (
                          <>
                            {frequencyLine.slice(
                              0,
                              frequencyLine.indexOf(quantityLabel),
                            )}
                            <Text style={surahGoalStyles.metaBold}>
                              {quantityLabel}
                            </Text>
                            {frequencyLine.slice(
                              frequencyLine.indexOf(quantityLabel) +
                                quantityLabel.length,
                            )}
                          </>
                        ) : (
                          frequencyLine
                        )}
                      </Text>
                      <Text style={surahGoalStyles.metaRegular}>
                        {`(`}
                        <Text style={surahGoalStyles.metaBold}>
                          {cycleTotalLabel}
                        </Text>
                        {` ${t("progressLogging.unitRecitations")})`}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </View>

            <View style={surahGoalStyles.footerRow}>
              {showInsights ? (
                <TouchableOpacity
                  style={surahGoalStyles.insightsBtn}
                  onPress={() => quranFrame?.openInsights?.()}
                  activeOpacity={0.8}
                >
                  <Text style={surahGoalStyles.insightsText}>
                    {t("progressLogging.viewInsights")}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={ms(22)}
                    color={Colors.light.white}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Always shown; dimmed + untappable when logging isn't allowed. */}
            <TouchableOpacity
              style={[
                surahGoalStyles.addButtonIconOnly,
                isLogDisabled && surahGoalStyles.addButtonDisabled,
              ]}
              onPress={handleLogProgress}
              activeOpacity={0.8}
              disabled={isLogDisabled}
            >
              <AddLoggingFlowIcon size={ms(31)} />
            </TouchableOpacity>
          </View>
        ) : (
          <QuranRecitationLoggingFlow
            goalData={goalData}
            targetConfig={toSurahTargetConfig(goal)}
            hideCollapsedSummary
            embedded
            suppressOverlay
            flowMode="active"
            onFlowModeChange={handleFlowModeChange}
            onLogComplete={onLogComplete}
          />
        )}
      </View>
    </View>
  );
}
