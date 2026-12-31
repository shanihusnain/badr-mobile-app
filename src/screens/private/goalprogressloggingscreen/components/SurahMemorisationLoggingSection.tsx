import React, { useCallback, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { GoalData } from "../../home/components/goalsData";
import type { QuranMemorisationLogEntry } from "../types";
import { styles } from "./DailyProgressLogging.styles";
import { SurahMemorisationGoalsList } from "./SurahMemorisationGoalsList";
import { useOptionalMemorisationSurahContext } from "../memorisationSurahContext";
import { LoggingBackdrop } from "./LoggingBackdrop";
import { ms } from "@/src/utils/responsive";

type Props = {
  goalData: GoalData;
  onLogComplete?: (entry: QuranMemorisationLogEntry) => void;
};

export function SurahMemorisationLoggingSection({
  goalData,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const memorisationContext = useOptionalMemorisationSurahContext();
  const [activeFlowGoalId, setActiveFlowGoalId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleStartFlow = useCallback((goalId: string) => {
    setActiveFlowGoalId(goalId);
  }, []);

  const handleFlowClose = useCallback(() => {
    setActiveFlowGoalId(null);
  }, []);

  const handleLogComplete = useCallback(
    (entry: QuranMemorisationLogEntry) => {
      setRefreshKey((current) => current + 1);
      memorisationContext?.bumpRefresh();
      onLogComplete?.(entry);
    },
    [memorisationContext, onLogComplete],
  );

  return (
    <>
      {activeFlowGoalId ? <LoggingBackdrop /> : null}
      {activeFlowGoalId ? (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleFlowClose}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={ms(20)} color={Colors.light.white} />
        </TouchableOpacity>
      ) : null}

      <View style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            !!activeFlowGoalId && styles.sectionTitleAboveOverlay,
          ]}
        >
          {t("progressLogging.myProgress")}
        </Text>
        <View style={{ marginTop: ms(4) }}>
          <SurahMemorisationGoalsList
            goalData={goalData}
            activeFlowGoalId={activeFlowGoalId}
            refreshKey={refreshKey}
            onStartFlow={handleStartFlow}
            onFlowClose={handleFlowClose}
            onLogComplete={handleLogComplete}
          />
        </View>
      </View>
    </>
  );
}
