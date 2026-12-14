import { ExclamationIconWithCircel } from "@/assets/icons/ExclamationIconWithCircel";
import { Colors } from "@/constants/theme";
import type {
  PlanJournalConsistencySnapshot,
  PlanJournalPeriod,
} from "@/src/screens/private/plan/planJournalConsistencyMockData";
import AntDesign from "@expo/vector-icons/AntDesign";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import { journalConsistencySectionStyles as styles } from "./styles";
import { ms } from "@/src/utils/responsive";

export type JournalConsistencySectionProps = {
  activeSnapshot: PlanJournalConsistencySnapshot;
  periods: PlanJournalPeriod[];
  period: PlanJournalPeriod;
  deltaIsPositive: boolean;
  canGoToPreviousPeriod: boolean;
  canGoToNextPeriod: boolean;
  onSelectPeriod: (period: PlanJournalPeriod) => void;
  onPreviousPeriodRange: () => void;
  onNextPeriodRange: () => void;
  periodLabelFormatter?: (period: PlanJournalPeriod) => string;
  deltaLabelFormatter?: (period: PlanJournalPeriod) => string;
  useAbsoluteDelta?: boolean;
  isLoading?: boolean;
  showInfoIcon?: boolean;
};

export function JournalConsistencySection({
  activeSnapshot,
  periods,
  period,
  deltaIsPositive: _deltaIsPositive,
  canGoToPreviousPeriod,
  canGoToNextPeriod,
  onSelectPeriod,
  onPreviousPeriodRange,
  onNextPeriodRange,
  periodLabelFormatter,
  deltaLabelFormatter,
  useAbsoluteDelta = false,
  isLoading = false,
  showInfoIcon = true,
}: JournalConsistencySectionProps) {
  const showPlaceholders =
    isLoading || activeSnapshot.consistencyPercent == null;

  const badgeText =
    typeof activeSnapshot.consistencyBadge === "string"
      ? activeSnapshot.consistencyBadge.trim()
      : "";
  const deltaPct = activeSnapshot.previousPeriodDeltaPercent;
  const hasDelta = deltaPct != null && Number.isFinite(deltaPct);
  const isDeltaZero = hasDelta && deltaPct === 0;
  const isDeltaUp = hasDelta && deltaPct > 0;
  const showBadge =
    !showPlaceholders && (badgeText.length > 0 || hasDelta);

  const badgeLabel =
    badgeText ||
    `${Math.abs(deltaPct ?? 0)}% ${
      deltaLabelFormatter?.(period) ?? period.deltaLabel
    }`;

  return (
    <View style={styles.topRow}>
      <View style={styles.achievementBlock}>
        <View style={styles.consistencyCaptionRow}>
          <Text style={styles.achievementCaption}>CONSISTENCY</Text>
          {showInfoIcon ? (
            <Pressable
              style={styles.consistencyInfoBadge}
              onPress={() => router.push("/helpconsistency")}
            >
              <ExclamationIconWithCircel
                color={Colors.light.white}
                size={ms(8)}
              />
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.achievementPercent}>
          {!showPlaceholders ? (
            <>
              {activeSnapshot.consistencyPercent}
              <Text style={styles.achievementPercentSymbol}>%</Text>
            </>
          ) : null}
        </Text>
        {showBadge ? (
          <View style={styles.deltaBadge}>
            {isDeltaZero ? (
              <View style={styles.deltaNeutralDot} />
            ) : (
              <AntDesign
                name={isDeltaUp ? "caret-up" : "caret-down"}
                size={ms(10)}
                color={
                  isDeltaUp
                    ? Colors.light.green
                    : Colors.light.graylightshade
                }
              />
            )}
            <Text
              style={[
                styles.deltaText,
                !isDeltaUp && styles.deltaTextNegative,
              ]}
              numberOfLines={1}
            >
              {badgeLabel}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.periodNavRow}>
        <View style={styles.periodToggle}>
          {periods.map((item, index) => {
            const isActive = period.id === item.id;
            const isFirst = index === 0;
            const isLast = index === periods.length - 1;

            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectPeriod(item)}
                style={[
                  styles.periodButton,
                  isActive
                    ? styles.periodButtonActive
                    : styles.periodButtonInactive,
                  isActive &&
                    (isFirst
                      ? styles.periodButtonActiveFirst
                      : isLast
                        ? styles.periodButtonActiveLast
                        : styles.periodButtonActiveMiddle),
                ]}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    isActive && styles.periodButtonTextActive,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {periodLabelFormatter?.(item) ?? item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.dateNavRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.navBtn}
            onPress={onPreviousPeriodRange}
            disabled={!canGoToPreviousPeriod}
          >
            <Ionicons
              name="chevron-back"
              size={ms(20)}
              color={
                canGoToPreviousPeriod
                  ? Colors.light.dullWhite
                  : Colors.light.grey
              }
            />
          </TouchableOpacity>
          <Text
            style={styles.dateRange}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {isLoading ? "" : activeSnapshot.dateRangeLabel}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.navBtn}
            onPress={onNextPeriodRange}
            disabled={!canGoToNextPeriod}
          >
            <Ionicons
              name="chevron-forward"
              size={ms(20)}
              color={
                canGoToNextPeriod ? Colors.light.dullWhite : Colors.light.grey
              }
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
