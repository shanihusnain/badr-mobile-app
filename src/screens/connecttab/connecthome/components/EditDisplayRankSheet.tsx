import { fonts } from "@/assets/fonts";
import PrimaryButton from "@/components/atoms/Primary-button";
import { BottomSheetWrapper } from "@/components/molecules/BottomSheetWrapper";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetFooter,
  type BottomSheetFooterProps,
} from "@gorhom/bottom-sheet";
import { forwardRef, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  buildDisplayRankLabel,
  DISPLAY_RANK_PERIODS,
  type DisplayRankMetric,
  type DisplayRankPeriod,
  type MyTeam,
} from "../myTeamsMockData";

type EditDisplayRankSheetProps = {
  team: MyTeam | null;
  metrics?: DisplayRankMetric[];
  isLoadingMetrics?: boolean;
  isApplying?: boolean;
  onClose: () => void;
  onApply: (payload: {
    teamId: string;
    metricId: string;
    period: DisplayRankPeriod;
    displayRankLabel: string;
  }) => void;
  onChange?: (index: number) => void;
};

export const EditDisplayRankSheet = forwardRef<
  BottomSheet,
  EditDisplayRankSheetProps
>(function EditDisplayRankSheet(
  {
    team,
    metrics = [],
    isLoadingMetrics = false,
    isApplying = false,
    onClose,
    onApply,
    onChange,
  },
  ref,
) {
  const insets = useSafeAreaInsets();
  const metricOptions = metrics;
  const [isMetricPickerOpen, setIsMetricPickerOpen] = useState(false);
  const [selectedMetricId, setSelectedMetricId] = useState(
    team?.selectedMetricId ?? metricOptions[0]?.id ?? "",
  );
  const [selectedPeriod, setSelectedPeriod] = useState<DisplayRankPeriod>(
    team?.selectedPeriod ?? "today",
  );

  useEffect(() => {
    if (!team) return;
    setSelectedMetricId(team.selectedMetricId);
    setSelectedPeriod(team.selectedPeriod);
    setIsMetricPickerOpen(false);
  }, [team]);

  useEffect(() => {
    if (metricOptions.length === 0) return;
    const isSelectedAvailable = metricOptions.some(
      (metric) => metric.id === selectedMetricId,
    );
    if (!isSelectedAvailable) {
      setSelectedMetricId(metricOptions[0].id);
    }
  }, [metricOptions, selectedMetricId]);

  const handleApply = useCallback(() => {
    if (!team || isApplying || !selectedMetricId) return;
    const metricLabel =
      metricOptions.find((item) => item.id === selectedMetricId)?.label;
    onApply({
      teamId: team.id,
      metricId: selectedMetricId,
      period: selectedPeriod,
      displayRankLabel: metricLabel
        ? `${
            selectedPeriod === "today"
              ? "DAILY"
              : selectedPeriod === "week"
                ? "WEEKLY"
                : "MONTHLY"
          } RANK FOR ${metricLabel}`
        : buildDisplayRankLabel(selectedMetricId, selectedPeriod),
    });
  }, [
    isApplying,
    metricOptions,
    onApply,
    selectedMetricId,
    selectedPeriod,
    team,
  ]);

  const canApply =
    !isApplying && !isLoadingMetrics && metricOptions.length > 0 && !!selectedMetricId;
  const selectedMetricLabel =
    metricOptions.find((metric) => metric.id === selectedMetricId)?.label ??
    "DISPLAY RANK AS ...";

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={insets.bottom}>
        <View style={styles.footer}>
          <PrimaryButton
            text="APPLY"
            onPress={handleApply}
            isLoading={isApplying}
            disabled={!canApply}
          />
        </View>
      </BottomSheetFooter>
    ),
    [canApply, handleApply, insets.bottom, isApplying],
  );

  return (
    <BottomSheetWrapper
      ref={ref}
      snapPoints={["72%", "92%"]}
      bgColor={Colors.light.blackBackground}
      onClose={onClose}
      onChange={onChange}
      footerComponent={renderFooter}
    >
      <View style={styles.header}>
        <Text style={styles.title}>EDIT DISPLAY RANK</Text>
        <Pressable
          onPress={handleApply}
          hitSlop={10}
          style={styles.checkButton}
          disabled={!canApply}
        >
          <Ionicons
            name="checkmark-sharp"
            size={18}
            color={canApply ? Colors.light.white : Colors.light.subtext}
          />
        </Pressable>
      </View>

      <View style={isMetricPickerOpen ? styles.pickerContainer : undefined}>
        <Pressable
          style={[
            styles.dropdown,
            isMetricPickerOpen && styles.dropdownOpen,
          ]}
          onPress={() => {
            if (isLoadingMetrics || metricOptions.length === 0) return;
            setIsMetricPickerOpen((open) => !open);
          }}
        >
          <Text style={styles.dropdownText} numberOfLines={1}>
            {isMetricPickerOpen
              ? "DISPLAY RANK FOR..."
              : selectedMetricLabel.toUpperCase()}
          </Text>
          {isLoadingMetrics ? (
            <ActivityIndicator size="small" color={Colors.light.white} />
          ) : (
            <Ionicons
              name={isMetricPickerOpen ? "chevron-up" : "chevron-down"}
              size={18}
              color={Colors.light.white}
              style={{ opacity: 0.65 }}
            />
          )}
        </Pressable>

        {isMetricPickerOpen ? (
          <View style={styles.list}>
            {metricOptions.map((metric, index) => {
              const isSelected = metric.id === selectedMetricId;
              return (
                <Pressable
                  key={metric.id}
                  style={[
                    styles.listRow,
                    index < metricOptions.length - 1 && styles.listRowBorder,
                  ]}
                  onPress={() => {
                    setSelectedMetricId(metric.id);
                    setIsMetricPickerOpen(false);
                  }}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      isSelected && styles.radioOuterSelected,
                    ]}
                  >
                    {isSelected ? <View style={styles.radioInner} /> : null}
                  </View>
                  <Text style={styles.listLabel}>{metric.label}</Text>
                </Pressable>
              );
            })}
            {!isLoadingMetrics && metricOptions.length === 0 ? (
              <Text style={styles.emptyText}>
                NO LEADERBOARDS ON THIS TEAM
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {!isMetricPickerOpen ? (
        <View style={styles.periodSection}>
          <Text style={styles.periodHeading}>OVER THE COURSE OF...</Text>
          {DISPLAY_RANK_PERIODS.map((period) => {
            const isSelected = period.id === selectedPeriod;
            return (
              <Pressable
                key={period.id}
                style={styles.periodRow}
                onPress={() => setSelectedPeriod(period.id)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    isSelected && styles.radioOuterSelected,
                  ]}
                >
                  {isSelected ? <View style={styles.radioInner} /> : null}
                </View>
                <Text style={styles.listLabel}>{period.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </BottomSheetWrapper>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 19,
    marginBottom: 27,
    position: "relative",
  },
  title: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 16,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  checkButton: {
    position: "absolute",
    right: 0,
    top: -6,
    padding: 4,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: Colors.light.greybuttonBackground,
    borderRadius: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  pickerContainer: {
    marginBottom: 8,
  },
  dropdownOpen: {
    marginBottom: 0,
  },
  dropdownText: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: 14,
    lineHeight: 14,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  list: {
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
  },
  listRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },
  periodSection: {
    gap: 4,
    paddingBottom: 72,
  },
  periodHeading: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 16,
    lineHeight: 16,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  periodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  radioOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.light.subtext,
    backgroundColor: "#374556",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: Colors.light.subtext,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.green,
  },
  listLabel: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: 12,
    fontWeight: "400",
    textTransform: "uppercase",
  },
  emptyText: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.medium,
    fontSize: 13,
    textTransform: "uppercase",
    paddingVertical: 14,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: Colors.light.blackBackground,
  },
});
