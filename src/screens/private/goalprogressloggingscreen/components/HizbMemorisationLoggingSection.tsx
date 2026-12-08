import React, { useCallback, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { GoalData } from "../../home/components/goalsData";
import type { QuranMemorisationHizbLogEntry } from "../types";
import { styles } from "./DailyProgressLogging.styles";
import { HizbMemorisationGoalsList } from "./HizbMemorisationGoalsList";
import { useOptionalMemorisationHizbContext } from "../memorisationHizbContext";
import { LoggingBackdrop } from "./LoggingBackdrop";
import { ms } from "@/src/utils/responsive";

type Props = {
  goalData: GoalData;
  onLogComplete?: (entry: QuranMemorisationHizbLogEntry) => void;
};

export function HizbMemorisationLoggingSection({
  goalData,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const memorisationContext = useOptionalMemorisationHizbContext();
  const [activeFlowGoalId, setActiveFlowGoalId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleStartFlow = useCallback((goalId: string) => {
    setActiveFlowGoalId(goalId);
  }, []);

  const handleFlowClose = useCallback(() => {
    setActiveFlowGoalId(null);
  }, []);

  const handleLogComplete = useCallback(
    (entry: QuranMemorisationHizbLogEntry) => {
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
          <HizbMemorisationGoalsList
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
