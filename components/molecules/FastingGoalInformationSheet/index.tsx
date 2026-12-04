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
import { useGetFastingGoalInsights } from "@/src/api/queries/useGetFastingGoalInsights";
import { TopSpace } from "@/components/atoms/TopSpace";
import {
  GoldenTickIcon,
  InsightGreenClockIcon,
  LighteningIcon,
  WeighBalanceIcon,
} from "@/assets/icons";
import { ms } from "@/src/utils/responsive";

type Props = {
  fastingType: string;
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

function getStatIcon(icon: string | null | undefined, key: string) {
  const normalizedKey = String(key ?? "").toUpperCase();
  const normalizedIcon = String(icon ?? "").toUpperCase();

  // Prefer key so WHITE_DAYS insights (STREAK / TIME_SPENT) always match design.
  if (
    normalizedKey.includes("TIME") ||
    normalizedIcon === "CLOCK" ||
    normalizedIcon === "TIME"
  ) {
    return <InsightGreenClockIcon size={ms(17)} />;
  }
  if (
    normalizedKey.includes("STREAK") ||
    normalizedIcon === "STREAK" ||
    normalizedIcon === "BOLT"
  ) {
    return <LighteningIcon />;
  }

  switch (normalizedIcon) {
    case "CHECK":
      return <GoldenTickIcon size={ms(22)} />;
    case "STAR":
      return <BestdayStarIcon />;
    default:
      return <WeighBalanceIcon />;
  }
}

function defaultStatLabel(key: string): string {
  switch (String(key).toUpperCase()) {
    case "LONGEST_STREAK":
      return "Longest Streak";
    case "TIME_SPENT":
      return "Time Spent";
    default:
      return key.split("_").join(" ").toLowerCase();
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

export const FastingGoalInformationSheet = forwardRef<BottomSheet, Props>(
  function FastingGoalInformationSheet({ fastingType, onClose }, ref) {
    const { t } = useTranslation();

    const { data, isLoading, isError, refetch } = useGetFastingGoalInsights(
      fastingType,
      { enabled: !!fastingType },
    );

    const achievementPct = Math.max(
      0,
      Math.min(100, Number(data?.ring?.achievementPct ?? 0) || 0),
    );
    const targetLabel = data?.ring?.targetLabel?.trim() ?? "";
    const stats = Array.isArray(data?.stats) ? data.stats : [];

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
          <View style={styles.sheetBody}>
            <View style={styles.card}>
              <View style={styles.ringWrap}>
                <TaperedCircleBorder
                  percentage={`${achievementPct}%`}
                  borderColor={Colors.light.dullWhiteOpacity}
                  size={ms(102)}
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
              <TopSpace top={ms(32)} />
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

              {stats.length > 0 ? (
                <View style={styles.statsList}>
                  {stats.map((stat) => {
                    const label = String(
                      stat.label?.trim() || defaultStatLabel(stat.key),
                    ).trim();
                    const labelWithColon = label.endsWith(":")
                      ? label
                      : `${label}:`;
                    return (
                      <StatRow
                        key={stat.key || `${stat.label}-${stat.value}`}
                        icon={getStatIcon(stat.icon, stat.key)}
                      >
                        {`${labelWithColon} `}
                        <Text style={styles.statValue}>
                          {renderWithNumberStyle(
                            String(stat.value ?? ""),
                            styles.statValueNumber,
                          )}
                        </Text>
                      </StatRow>
                    );
                  })}
                </View>
              ) : null}
            </View>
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
  sheetBody: {
    width: "100%",
    // BottomSheetWrapper already pads horizontally — keep card nearly full-width.
    paddingHorizontal: 0,
    paddingBottom: ms(24),
    marginTop: ms(56),
  },
  card: {
    backgroundColor: Colors.light.darkgrey,
    alignSelf: "center",
    width: "100%",
    borderRadius: ms(16),
    paddingTop: ms(20),
    paddingHorizontal: ms(18),
    // Extra bottom padding lengthens the grey card without shifting content.
    paddingBottom: ms(72),
    minHeight: ms(520),
    justifyContent: "flex-start",
  },
  ringWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: ms(20),
    paddingBottom: ms(26),
    position: "relative",
  },
  ringInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: ms(4),
    width: "100%",
    height: "100%",
  },
  ringGoalText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    fontWeight: "500",
    textAlign: "center",
  },
  percentRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  percentNumber: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(28),
    fontWeight: "400",
  },
  percentSymbol: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(11),
    marginLeft: ms(2),
  },
  headline: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(16),
    fontWeight: "700",
    textAlign: "left",
    lineHeight: ms(24),
    marginBottom: ms(2),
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
    lineHeight: ms(22),
    marginBottom: ms(12),
  },
  closing: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    fontWeight: "400",
    textAlign: "left",
    lineHeight: ms(22),
    marginBottom: ms(20),
  },
  statsList: {
    marginTop: ms(4),
    gap: ms(14),
    width: "100%",
    paddingLeft: ms(18),
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(10),
  },
  statIcon: {
    width: ms(24),
    alignItems: "center",
  },
  statText: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
  },
  statValue: {
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  statValueNumber: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
});
