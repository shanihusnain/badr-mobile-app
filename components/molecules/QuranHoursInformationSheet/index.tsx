import React, { forwardRef } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from "react-native";
import BottomSheet from "@gorhom/bottom-sheet";
import { useTranslation } from "react-i18next";
import { BottomSheetWrapper } from "../BottomSheetWrapper";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { BestdayStarIcon } from "@/assets/icons/BestdayStarIcon";
import {
  useGetQuranGoalInsights,
  type QuranGoalInsightsStatIcon,
} from "@/src/api/queries/useGetQuranGoalInsights";
import { TopSpace } from "@/components/atoms/TopSpace";
import {
  GoldenTickIcon,
  InsightGreenClockIcon,
  LighteningIcon,
  WeighBalanceIcon,
} from "@/assets/icons";
import { ms } from "@/src/utils/responsive";

type Props = {
  quranGoalType: string;
  onClose?: () => void;
};

function renderWithNumberStyle(
  text: string,
  numberStyle: StyleProp<TextStyle>,
) {
  return String(text)
    .split(/(\d+)/)
    .map((part, index) =>
      /^\d+$/.test(part) ? (
        <Text key={`${part}-${index}`} style={numberStyle}>
          {part}
        </Text>
      ) : (
        part
      ),
    );
}

function getStatIcon(icon: QuranGoalInsightsStatIcon) {
  switch (String(icon).toUpperCase()) {
    case "CHECK":
      return <GoldenTickIcon size={ms(22)} />;
    case "BOLT":
      return <LighteningIcon />;
    case "STAR":
      return <BestdayStarIcon />;
    case "CLOCK":
    case "TIME":
      return <InsightGreenClockIcon size={ms(17)} />;
    case "CHART":
    default:
      return <WeighBalanceIcon />;
  }
}

function StatRow({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.statRow}>
      <View style={styles.statIcon}>{icon}</View>
      <Text style={styles.statText}>{children}</Text>
    </View>
  );
}

function StatLabelValue({ label, value }: { label: string; value: string }) {
  return (
    <>
      {`${label} `}
      <Text style={styles.statValue}>
        {renderWithNumberStyle(value, styles.statValueNumber)}
      </Text>
    </>
  );
}

export const QuranHoursInformationSheet = forwardRef<BottomSheet, Props>(
  function QuranHoursInformationSheet({ quranGoalType, onClose }, ref) {
    const { t } = useTranslation();

    const { data, isLoading, isError, refetch } = useGetQuranGoalInsights(
      quranGoalType,
      { enabled: !!quranGoalType },
    );

    const achievementPct = data?.ring?.achievementPct ?? 0;
    const targetLabel = data?.ring?.targetLabel?.trim() ?? "";

    return (
      <BottomSheetWrapper
        ref={ref}
        snapPoints={["85%"]}
        bgColor={Colors.light.blackBackground}
        onClose={onClose}
        onChange={(index) => {
          if (index >= 0) {
            void refetch();
          }
        }}
      >
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={Colors.light.white} />
          </View>
        ) : isError || !data ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>
              {t("progressLogging.insightsLoadError")}
            </Text>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: Colors.light.darkgrey,
              alignSelf: "center",
              marginTop: ms(75),
              borderRadius: ms(16),
              paddingVertical: ms(20),
              paddingHorizontal: ms(14),
            }}
          >
            <View style={styles.ringWrap}>
              <TaperedCircleBorder
                percentage={`${achievementPct}%`}
                borderColor={Colors.light.dullWhiteOpacity}
                size={ms(160)}
                variant="illuminated"
              >
                <View style={styles.ringInner}>
                  {targetLabel ? (
                    <Text style={styles.ringGoalText}>{targetLabel}</Text>
                  ) : null}
                  <View style={styles.percentRow}>
                    <Text style={styles.percentNumber}>{achievementPct}</Text>
                    <Text style={styles.percentSymbol}>%</Text>
                  </View>
                </View>
              </TaperedCircleBorder>
            </View>
            <TopSpace top={ms(14)} />
            {data.greeting ? (
              <Text style={styles.headline}>
                {renderWithNumberStyle(data.greeting, styles.boldNumber)}
              </Text>
            ) : null}
            {data.headline ? (
              <Text style={styles.body}>
                {renderWithNumberStyle(data.headline, styles.boldNumber)}
              </Text>
            ) : null}
            {data.body ? (
              <Text style={styles.closing}>
                {renderWithNumberStyle(data.body, styles.boldNumber)}
              </Text>
            ) : null}

            {Array.isArray(data.stats) && data.stats.length > 0 ? (
              <View style={styles.statsList}>
                {data.stats.map((stat) => {
                  const label = String(stat.label ?? "").trim();
                  const labelWithColon = label.endsWith(":")
                    ? label
                    : `${label}:`;
                  const key = String(stat.key ?? "").toUpperCase();
                  const isTimeSpent =
                    key.includes("TIME") ||
                    label.toUpperCase().includes("TIME SPENT");
                  return (
                    <StatRow
                      key={stat.key || `${stat.label}-${stat.value}`}
                      icon={
                        isTimeSpent ? (
                          <InsightGreenClockIcon size={ms(14)} />
                        ) : (
                          getStatIcon(stat.icon)
                        )
                      }
                    >
                      <StatLabelValue
                        label={labelWithColon}
                        value={stat.value}
                      />
                    </StatRow>
                  );
                })}
              </View>
            ) : null}
          </View>
        )}
      </BottomSheetWrapper>
    );
  },
);

const styles = StyleSheet.create({
  centered: {
    paddingVertical: ms(48),
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    textAlign: "center",
    opacity: 0.85,
  },
  ringWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: ms(40),
    paddingBottom: ms(30),
    position: "relative",
  },
  ringInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: ms(6),
    width: "100%",
    height: "100%",
  },
  ringGoalText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(14),
    fontWeight: "500",
  },
  percentRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  percentNumber: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(32),
    fontWeight: "400",
  },
  percentSymbol: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(12),
    marginLeft: ms(2),
  },
  headline: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(16),
    fontWeight: "700",
    textAlign: "left",
    lineHeight: ms(22),
    marginBottom: ms(6),
  },
  boldNumber: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
  body: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    fontWeight: "400",
    textAlign: "left",
    lineHeight: ms(20),
    marginBottom: ms(15),
  },
  closing: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    fontWeight: "400",
    textAlign: "left",
    lineHeight: ms(20),
    marginBottom: ms(20),
  },
  statsList: {
    gap: ms(12),
    paddingBottom: ms(8),
    paddingHorizontal: ms(24),
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  statIcon: {
    width: ms(24),
    alignItems: "center",
    justifyContent: "center",
  },
  statText: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(14),
    fontWeight: "500",
    lineHeight: ms(20),
  },
  statValue: {
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: ms(14),
    color: Colors.light.white,
  },
  statValueNumber: {
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
});
