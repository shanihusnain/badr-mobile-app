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
  getQuranFrameCompletionProgress,
  quranFrameShowsInsights,
} from "@/src/utils/quranGoalFrameMap";
import { GoalData } from "../../home/components/goalsData";
import QuranCompletionLoggingFlow from "../flows/QuranCompletionLoggingFlow";
import { useOptionalQuranGoalFrameContext } from "../quranGoalFrameContext";
import { useGetQuranLoggingState } from "@/src/api/queries/useGetQuranLoggingState";
import {
  getCompletionRecitationProgress,
  isCompletionGoalComplete,
} from "../quranRecitationCompletionData";
import type { QuranCompletionLogEntry } from "../types";
import { styles } from "./DailyProgressLogging.styles";
import { surahGoalStyles } from "./SurahRecitationGoals.styles";
import { ms } from "@/src/utils/responsive";

type Props = {
  goalData: GoalData;
  isFlowActive: boolean;
  onStartFlow: () => void;
  onFlowClose: () => void;
  onLogComplete?: (entry: QuranCompletionLogEntry) => void;
};

/**
 * RECITATION_COMPLETION My Progress card — single AGGREGATE card from the frame
 * ("Goal: N Completions"), not mock progress.
 */
export function CompletionRecitationGoalCard({
  goalData,
  isFlowActive,
  onStartFlow,
  onFlowClose,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const quranFrame = useOptionalQuranGoalFrameContext();
  // Load logging-state with the card (same query the flow reads), so tapping
  // + opens the flow with its data already cached instead of fetching then.
  useGetQuranLoggingState("RECITATION_COMPLETION");
  const frame = quranFrame?.frame;

  const progress = useMemo(() => {
    if (frame) {
      const fromFrame = getQuranFrameCompletionProgress(frame);
      return {
        targetCompletions: fromFrame.targetCompletions,
        completedCompletions: fromFrame.completedCompletions,
        achievementPct: fromFrame.achievementPct,
      };
    }
    return {
      ...getCompletionRecitationProgress(),
      achievementPct: 0,
    };
  }, [frame]);

  const isComplete =
    (frame?.goal?.achievementPct ?? progress.achievementPct) >= 100 ||
    String(frame?.goal?.status ?? "").toUpperCase() === "COMPLETED" ||
    isCompletionGoalComplete(progress);
  const showInsights =
    isComplete || (frame ? quranFrameShowsInsights(frame) : false);

  const isNotStarted =
    !isComplete &&
    progress.completedCompletions <= 0 &&
    progress.achievementPct <= 0;
  const statusLabel = isComplete
    ? t("progressLogging.completionStatusComplete")
    : progress.completedCompletions > 0 || progress.achievementPct > 0
      ? t("progressLogging.surahStatusInProgress")
      : t("progressLogging.surahStatusNotStarted");

  const targetLabel = formatNumber(progress.targetCompletions);
  const frameTitle = frame?.items?.[0]?.title?.trim() || frame?.title?.trim();

  const handleFlowModeChange = (mode: "collapsed" | "active") => {
    if (mode === "collapsed") {
      onFlowClose();
    }
  };

  const canLog = !isComplete;

  return (
    <View style={isFlowActive ? styles.activeSection : undefined}>
      <View style={styles.cardAnchor}>
        {!isFlowActive ? (
          <View style={[surahGoalStyles.card, surahGoalStyles.cardActive]}>
            <View style={surahGoalStyles.bodyRow}>
              <View style={surahGoalStyles.iconCircle}>
                <QuranRecitationBySurahFlowCardImage
                  size={ms(25)}
                  color={Colors.light.white}
                />
              </View>

              <View style={surahGoalStyles.textColumn}>
                <View
                  style={[
                    surahGoalStyles.statusChip,
                    isNotStarted && surahGoalStyles.statusChipNotStarted,
                    isComplete && surahGoalStyles.statusChipAchieved,
                  ]}
                >
                  <Text
                    style={[
                      surahGoalStyles.statusChipText,
                      isNotStarted && surahGoalStyles.statusChipTextNotStarted,
                      isComplete && surahGoalStyles.statusChipTextAchieved,
                    ]}
                  >
                    {statusLabel}
                  </Text>
                </View>

                <View style={surahGoalStyles.textLines}>
                  <Text style={surahGoalStyles.surahName} numberOfLines={2}>
                    {frameTitle ||
                      t("progressLogging.completionCardTitle", {
                        target: targetLabel,
                      })}
                  </Text>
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

            {canLog ? (
              <TouchableOpacity
                style={surahGoalStyles.addButtonIconOnly}
                onPress={onStartFlow}
                activeOpacity={0.8}
              >
                <AddLoggingFlowIcon size={ms(31)} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <QuranCompletionLoggingFlow
            goalData={goalData}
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
