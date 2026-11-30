import React, { useMemo } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { AddLoggingFlowIcon, QuranMemorizationIcon } from "@/assets/icons";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  quranFrameCycleEnded,
  quranFrameShowsInsights,
} from "@/src/utils/quranGoalFrameMap";
import { GoalData } from "../../home/components/goalsData";
import QuranMemorisationLoggingFlow from "../flows/QuranMemorisationLoggingFlow";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import { type SurahMemorisationGoal } from "../quranMemorisationSurahGoals";
import type { QuranMemorisationLogEntry } from "../types";
import { FLOW_CARD_HEIGHT, styles } from "./DailyProgressLogging.styles";
import { resolveQuranGoalCardStatusLabel } from "./resolveQuranGoalCardStatusLabel";
import { surahGoalStyles } from "./SurahRecitationGoals.styles";
import { stripEnglishParenthetical } from "@/src/utils/quranGoalMap";
import { ms } from "@/src/utils/responsive";

type Props = {
  goal: SurahMemorisationGoal;
  goalData: GoalData;
  cardWidth: number;
  isInView: boolean;
  isFlowActive: boolean;
  onStartFlow: (goalId: string) => void;
  onFlowClose: () => void;
  onLogComplete?: (entry: QuranMemorisationLogEntry) => void;
};

export function SurahMemorisationGoalCard({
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
  const showInsights = quranFrame?.frame
    ? quranFrameShowsInsights(quranFrame.frame)
    : false;
  const isFullyAchieved =
    (quranFrame?.frame?.goal.achievementPct ?? 0) >= 100 ||
    goal.completed === true;

  const statusChip = useMemo(
    () =>
      resolveQuranGoalCardStatusLabel({
        status: goal.status,
        pillLabel: goal.pillLabel,
        progressPercent: goal.progressPercentage,
        completed: goal.completed,
        cycleEnded: quranFrame?.frame
          ? quranFrameCycleEnded(quranFrame.frame)
          : false,
        t,
        formatNumber,
      }),
    [
      formatNumber,
      goal.completed,
      goal.pillLabel,
      goal.progressPercentage,
      goal.status,
      isInView,
      quranFrame?.frame,
      t,
    ],
  );

  const totalAyahsLabel = formatNumber(goal.totalAyahs);
  const showTotalAyahs = goal.totalAyahs > 0;
  const fallbackSubtitle = goal.subtitle?.trim() || "";

  const handleLogProgress = () => {
    onStartFlow(goal.id);
  };

  const handleFlowModeChange = (mode: "collapsed" | "active") => {
    if (mode === "collapsed") {
      onFlowClose();
    }
  };

  const canLog = goal.canLog !== false && !goal.completed;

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
            {/* Same structure as Istikhara summaryBody + textBlock */}
            <View style={surahGoalStyles.bodyRow}>
              <View style={surahGoalStyles.iconCircle}>
                <QuranMemorizationIcon color={Colors.light.white} size={ms(26)} />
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
                  {showTotalAyahs ? (
                    <Text style={surahGoalStyles.metaRegular}>
                      {`(`}
                      <Text style={surahGoalStyles.metaBold}>
                        {totalAyahsLabel}
                      </Text>
                      {` verses)`}
                    </Text>
                  ) : fallbackSubtitle ? (
                    <Text style={surahGoalStyles.metaRegular}>
                      {fallbackSubtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Matches Istikhara footerRow for space-between spacing */}
            <View style={surahGoalStyles.footerRow}>
              {showInsights ? (
                <TouchableOpacity
                  style={surahGoalStyles.insightsBtn}
                  onPress={() => quranFrame?.openInsights?.()}
                  activeOpacity={0.8}
                  hitSlop={{ top: ms(12), bottom: ms(12), left: ms(8), right: ms(8) }}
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

            {canLog ? (
              <TouchableOpacity
                style={[
                  surahGoalStyles.addButtonIconOnly,
                  isFullyAchieved && surahGoalStyles.addButtonDisabled,
                ]}
                onPress={handleLogProgress}
                activeOpacity={0.8}
                disabled={isFullyAchieved}
              >
                <AddLoggingFlowIcon size={ms(31)} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <QuranMemorisationLoggingFlow
            goalData={goalData}
            preselectedSurahId={goal.id}
            activeSurahGoal={goal}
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
