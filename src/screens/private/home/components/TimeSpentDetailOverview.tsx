import { TopSpace } from "@/components/atoms/TopSpace";
import SecondaryButton from "@/components/atoms/Secondary-button";
import { NegativeProgressIcon, PositiveProgressIcon } from "@/assets/icons";
import { Tabs } from "@/components/atoms/Tabs";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { Colors } from "@/constants/theme";
import Feather from "@expo/vector-icons/Feather";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import {
  TIME_SPENT_TABS,
  buildCategoryBreakdown,
  buildCycleWeeklyChartData,
  buildWeeklyChartData,
  buildTimeSpentYAxis,
  formatTotalTime,
  getPeriodRangeLabel,
  transformBackendChartData,
  transformBackendRows,
  type TimeSpentPeriod,
  type TimeSpentTab,
} from "../timeSpentData";
import { styles } from "../styles";
import { TimeSpentCategoryRow } from "./TimeSpentCategoryRow";
import { TimeSpentChartBlock } from "./TimeSpentChartBlock";
import { useGetHomeScreenTimeSpent } from "@/src/api/queries/useGetHomeScreenTimeSpent";
import {
  getTimeSpentBarHintSeen,
  setTimeSpentBarHintSeen,
} from "@/src/storage/timeSpentBarHintStorage";

const TAB_TO_CATEGORY: Record<TimeSpentTab, string> = {
  All: "ALL",
  Prayer: "PRAYER",
  Quran: "QURAN",
  Fasting: "FASTING",
  Sadaqah: "SADAQAH",
};

type Props = {
  selectedDate?: string;
};

export function TimeSpentDetailOverview({ selectedDate = "" }: Props) {
  const { t, i18n } = useTypedTranslation();
  const [selectedTab, setSelectedTab] = useState<TimeSpentTab>("All");
  const [selectedPeriod, setSelectedPeriod] = useState<TimeSpentPeriod>("week");
  const [currentEndDate, setCurrentEndDate] = useState<string>(selectedDate);
  const [weekOffset, setWeekOffset] = useState(0);
  const [cycleOffset, setCycleOffset] = useState(0);
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  // Hidden until storage is read, so returning users never see it flash.
  const [hintDismissed, setHintDismissed] = useState(true);
  useEffect(() => {
    let active = true;
    void getTimeSpentBarHintSeen().then((seen) => {
      if (active) setHintDismissed(seen);
    });
    return () => {
      active = false;
    };
  }, []);
  // Once dismissed or a bar is tapped, never show the hint again.
  const dismissHint = useCallback(() => {
    setHintDismissed(true);
    void setTimeSpentBarHintSeen();
  }, []);

  useEffect(() => {
    setCurrentEndDate(selectedDate);
  }, [selectedDate]);

  const {
    data: timeSpentData,
    isLoading,
    isFetching,
  } = useGetHomeScreenTimeSpent({
    period: selectedPeriod === "week" ? "W" : "M",
    category: TAB_TO_CATEGORY[selectedTab] ?? "ALL",
    endDate: currentEndDate || selectedDate,
  });

  const isChartLoading = isLoading || isFetching;

  const chartData = useMemo(() => {
    if (isChartLoading) return [];
    if (timeSpentData?.bars && timeSpentData.bars.length > 0) {
      return transformBackendChartData(timeSpentData.bars, selectedPeriod);
    }
    return selectedPeriod === "week"
      ? buildWeeklyChartData(weekOffset, selectedTab)
      : buildCycleWeeklyChartData(cycleOffset, selectedTab);
  }, [
    isChartLoading,
    timeSpentData?.bars,
    selectedPeriod,
    weekOffset,
    cycleOffset,
    selectedTab,
  ]);

  useEffect(() => {
    setSelectedBarIndex(null);
    setHintDismissed(false);
  }, [selectedPeriod, currentEndDate, weekOffset, cycleOffset, selectedTab]);

  const totalHours = useMemo(
    () =>
      timeSpentData?.totalMinutes != null
        ? timeSpentData.totalMinutes / 60
        : chartData.reduce((sum, item) => sum + item.hours, 0),
    [timeSpentData?.totalMinutes, chartData],
  );

  const displayHours =
    selectedBarIndex !== null
      ? (chartData[selectedBarIndex]?.hours ?? 0)
      : totalHours;

  const categoryRows = useMemo(() => {
    if (timeSpentData?.rows && timeSpentData.rows.length > 0) {
      return transformBackendRows(
        timeSpentData.rows,
        selectedBarIndex !== null ? displayHours : null,
      );
    }
    return buildCategoryBreakdown(
      selectedTab,
      displayHours,
      selectedBarIndex,
      selectedPeriod,
    );
  }, [
    timeSpentData?.rows,
    selectedTab,
    displayHours,
    selectedBarIndex,
    selectedPeriod,
  ]);

  const periodRangeLabel = useMemo(
    () => getPeriodRangeLabel(selectedPeriod, weekOffset, cycleOffset),
    [selectedPeriod, weekOffset, cycleOffset],
  );

  const summaryText = useMemo(() => {
    if (timeSpentData?.description) {
      return timeSpentData.description;
    }
    const formatted = formatTotalTime(totalHours);
    if (selectedPeriod === "week") {
      return t("homeScreen.timeSpentWeekSummary").replace(
        "{{time}}",
        formatted,
      );
    }
    return t("homeScreen.timeSpentMonthSummary").replace("{{time}}", formatted);
  }, [timeSpentData?.description, selectedPeriod, totalHours, t]);

  const showDeltaChip = Boolean(timeSpentData?.badge?.label);
  const deltaIsPositive = timeSpentData?.badge?.direction === "UP";

  const showChartHint =
    !isChartLoading &&
    !hintDismissed &&
    selectedBarIndex === null &&
    Boolean(chartData.length);

  const maxBarHours = Math.max(...chartData.map((item) => item.hours), 0);
  const { yMax, yTicks } = buildTimeSpentYAxis(maxBarHours);

  // Like Past Achievements: tapping a bar only selects it (tapping the
  // selected bar again keeps it); the CLOSE button below clears it.
  const handleBarPress = useCallback(
    (index: number) => {
      setSelectedBarIndex(index);
      dismissHint();
    },
    [dismissHint],
  );

  const canGoPrevious = Boolean(
    timeSpentData?.navigation?.previousEndDate != null,
  );
  const canGoNext = Boolean(timeSpentData?.navigation?.nextEndDate != null);

  const onPreviousPeriod = () => {
    if (timeSpentData?.navigation?.previousEndDate) {
      setCurrentEndDate(timeSpentData.navigation.previousEndDate);
      setSelectedBarIndex(null);
    } else if (selectedPeriod === "week") {
      setWeekOffset((current) => current - 1);
    } else {
      setCycleOffset((current) => current - 1);
    }
  };

  const onNextPeriod = () => {
    if (timeSpentData?.navigation?.nextEndDate) {
      setCurrentEndDate(timeSpentData.navigation.nextEndDate);
      setSelectedBarIndex(null);
    } else if (selectedPeriod === "week") {
      setWeekOffset((current) => current + 1);
    } else {
      setCycleOffset((current) => current + 1);
    }
  };

  const handlePeriodChange = (period: TimeSpentPeriod) => {
    setSelectedPeriod(period);
    setCurrentEndDate(selectedDate);
    setSelectedBarIndex(null);
  };

  return (
    <View>
      <View style={styles.timeSpentDetailPercentRow}>
        <View style={styles.timeSpentPercentBlock}>
          {/* Same as the Home Time Spent card: smaller % sign. */}
          <Text style={styles.timeSpentPercentText}>
            {(timeSpentData?.percentLabel ?? "0%").replace(/%$/, "")}
            {(timeSpentData?.percentLabel ?? "0%").endsWith("%") ? (
              <Text style={styles.timeSpentPercentSymbol}>%</Text>
            ) : null}
          </Text>
          <View style={styles.deltaSlot}>
            {showDeltaChip ? (
              <View style={[styles.deltaBadge, styles.timeSpentDetailDeltaBadge]}>
                {deltaIsPositive ? (
                  <PositiveProgressIcon />
                ) : (
                  <NegativeProgressIcon />
                )}
                <Text style={styles.deltaText}>
                  {timeSpentData?.badge.label}
                </Text>
              </View>
            ) : (
              <View style={styles.deltaBadgePlaceholder} />
            )}
          </View>
        </View>
        <View style={styles.timeSpentPeriodToggle}>
          {(["week", "month"] as const).map((period) => {
            const isSelected = selectedPeriod === period;

            return (
              <Pressable
                key={period}
                onPress={() => handlePeriodChange(period)}
                style={[
                  styles.timeSpentPeriodButton,
                  isSelected
                    ? styles.timeSpentPeriodButtonSelected
                    : styles.timeSpentPeriodButtonUnselected,
                ]}
              >
                <Text
                  style={[
                    styles.timeSpentPeriodButtonText,
                    isSelected
                      ? styles.timeSpentPeriodButtonTextSelected
                      : styles.timeSpentPeriodButtonTextUnselected,
                  ]}
                >
                  {period === "week"
                    ? t("homeScreen.timeSpent_toggle_W")
                    : t("homeScreen.timeSpent_toggle_M")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TopSpace top={8} />
      <View style={styles.timeSpentDetailDateRow}>
        <Pressable
          onPress={onPreviousPeriod}
          disabled={!canGoPrevious || isChartLoading}
          hitSlop={8}
          style={{ opacity: canGoPrevious && !isChartLoading ? 1 : 0.3 }}
        >
          <Feather
            name={i18n.language === "ar" ? "chevron-right" : "chevron-left"}
            size={22}
            color={Colors.light.white}
          />
        </Pressable>
        <Text style={styles.timeSpentNavLabel}>
          {timeSpentData?.rangeLabel ?? periodRangeLabel}
        </Text>
        <Pressable
          onPress={onNextPeriod}
          disabled={!canGoNext || isChartLoading}
          hitSlop={8}
          style={{ opacity: canGoNext && !isChartLoading ? 1 : 0.3 }}
        >
          <Feather
            name={i18n.language === "ar" ? "chevron-left" : "chevron-right"}
            size={22}
            color={Colors.light.white}
          />
        </Pressable>
      </View>

      <TopSpace top={6} />
      <View style={styles.timeSpentDetailSummaryBox}>
        <Text style={styles.timeSpentDetailSummaryText}>{summaryText}</Text>
      </View>

      <TopSpace top={8} />
      <ScrollView
        horizontal
        style={styles.timeSpentDetailTabsScroll}
        contentContainerStyle={styles.timeSpentDetailTabsContent}
        showsHorizontalScrollIndicator={false}
      >
        {TIME_SPENT_TABS.map((tab) => {
          let translatedTabLabel: string = tab;
          if (tab === "All") translatedTabLabel = t("homeScreen.filterAll");
          else if (tab === "Prayer")
            translatedTabLabel = t("homeScreen.filterPrayer");
          else if (tab === "Quran")
            translatedTabLabel = t("homeScreen.filterQuran");
          else if (tab === "Fasting")
            translatedTabLabel = t("homeScreen.filterFasting");
          else if (tab === "Sadaqah")
            translatedTabLabel = t("homeScreen.filterSadaqah");

          return (
            <Tabs
              key={tab}
              label={translatedTabLabel}
              tabStyle={styles.timeSpentDetailTab}
              selectedTab={
                selectedTab === tab ? translatedTabLabel : selectedTab
              }
              onPress={() => {
                setSelectedTab(tab);
                setSelectedBarIndex(null);
              }}
              bgColor={Colors.light.blackBackground}
            />
          );
        })}
      </ScrollView>

      <TopSpace top={16} />
      {/* Raised above the chart: the hint bubble overhangs it, and without
          this the bar hit areas take the "Got it" tap and select a bar. */}
      <View style={[styles.timeSpentNavRowContainer, styles.timeSpentNavRowAboveChart]}>
        {showChartHint ? (
          <View style={styles.timeSpentChartHint}>
            <View style={styles.timeSpentChartHintBubble}>
              <View style={styles.timeSpentChartHintBubbleInner}>
                <Text style={styles.timeSpentChartHintText}>
                  {timeSpentData?.tooltip?.text ?? t("homeScreen.tapBarHint")}
                </Text>
                <Pressable onPress={dismissHint} hitSlop={8}>
                  <Text style={styles.timeSpentChartHintAction}>
                    {timeSpentData?.tooltip?.button ?? t("homeScreen.okGotIt")}
                  </Text>
                </Pressable>
              </View>
              <View style={styles.timeSpentChartHintPointerRow}>
                <View style={styles.timeSpentChartHintPointer} />
              </View>
            </View>
          </View>
        ) : null}
        <View
          style={[
            styles.timeSpentNavSection,
            !showChartHint && styles.timeSpentNavSectionExpanded,
          ]}
        >
          <View style={styles.timeSpentTotalBlock}>
            <Text style={styles.timeSpentTotalCaption}>
              {t("homeScreen.timeSpentTitle")}
            </Text>
            <Text style={styles.timeSpentTotalValue}>
              {isChartLoading
                ? "—"
                : selectedBarIndex !== null
                  ? formatTotalTime(displayHours)
                  : (timeSpentData?.totalLabel ?? formatTotalTime(totalHours))}
            </Text>
          </View>
        </View>
      </View>

      {isChartLoading ? (
        <View style={styles.timeSpentChartLoading}>
          <LoadingComponent size="medium" />
        </View>
      ) : (
        <>
          <TimeSpentChartBlock
            chartData={chartData}
            selectedPeriod={selectedPeriod}
            selectedBarIndex={selectedBarIndex}
            onBarPress={handleBarPress}
            chartKey={`${selectedTab}-${selectedPeriod}-${currentEndDate}-${selectedBarIndex}`}
            yMax={yMax}
            yTicks={yTicks}
          />

          {selectedBarIndex !== null && chartData.length > 0 ? (
            <View style={styles.timeSpentDetailDotsRow}>
              {chartData.map((item, index) => (
                <Pressable
                  key={`${item.xLabel}-${index}`}
                  onPress={() => handleBarPress(index)}
                  hitSlop={6}
                  style={[
                    styles.timeSpentDetailDot,
                    index === selectedBarIndex
                      ? styles.timeSpentDetailDotActive
                      : styles.timeSpentDetailDotInactive,
                  ]}
                />
              ))}
            </View>
          ) : null}

          <TopSpace top={24} />
          <View style={styles.timeSpentCategoryList}>
            {categoryRows.map((category) => (
              <TimeSpentCategoryRow
                key={category.label}
                label={category.label}
                percent={category.percent}
                timeLabel={category.timeLabel}
                progressPercent={category.progressPercent}
              />
            ))}
          </View>
          {/* CLOSE sits at the end of the screen, after the category list. */}
          {selectedBarIndex !== null && chartData.length > 0 ? (
            <View style={styles.timeSpentDetailCloseButton}>
              <SecondaryButton
                text="CLOSE"
                variant="green"
                onPress={() => setSelectedBarIndex(null)}
              />
            </View>
          ) : null}
          <TopSpace top={16} />
        </>
      )}
    </View>
  );
}
