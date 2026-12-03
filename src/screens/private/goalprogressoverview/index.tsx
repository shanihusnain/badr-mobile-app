import { useMemo } from "react";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { StyleSheet, Text, TextStyle, View, ScrollView } from "react-native";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { Colors } from "@/constants/theme";
import { TopSpace } from "@/components/atoms/TopSpace";
import { fonts } from "@/assets/fonts";
import { useTranslation } from "react-i18next";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import { useRouter } from "expo-router";
import {
  DetailedIbadahsProgressCard,
  getDetailedIbadahIcon,
} from "@/src/screens/private/home/components/DetailedIbadahsProgressCards";
import {
  FastingOverviewCalendarSection,
  OVERVIEW_FASTING_TRACK_TABS,
} from "@/src/screens/private/home/components/FastingOverviewCalendarSection";
import { GoalData } from "@/src/screens/private/home/components/goalsData";
import { useGetGoalCycleCategories } from "@/src/api/queries/useGetGoalCycleCategories";
import { useGetGoalCycleCategoryGoals } from "@/src/api/queries/useGetGoalCycleCategoryGoals";
import { useGetHomeMoon } from "@/src/api/queries/useGetHomeMoon";
import {
  startOfDay,
  toDateKey,
} from "@/src/screens/private/journalfilling/journalFillingDateUtils";
import {
  buildCategoryProgressOverview,
  findCategorySummary,
  getProgressMessageTier,
  resolveCategorySlug,
  type GoalCategorySlug,
} from "./goalCategoryOverview";
import { ms, s } from "@/src/utils/responsive";
import { progressSectionHeadingText } from "@/src/screens/private/goalprogressloggingscreen/progressSectionHeading";

type TextPart = { text: string; bold: boolean };

const splitTextWithBoldDigits = (text: string): TextPart[] => {
  const parts: TextPart[] = [];
  const digitPattern = /\d+%?/g;
  let lastIndex = 0;

  for (const match of text.matchAll(digitPattern)) {
    const index = match.index ?? 0;

    if (index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, index), bold: false });
    }

    parts.push({ text: match[0], bold: true });
    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), bold: false });
  }

  return parts.length > 0 ? parts : [{ text, bold: false }];
};

const renderTextWithBoldDigits = (text: string, baseStyle: TextStyle) =>
  splitTextWithBoldDigits(text).map((part, index) => (
    <Text
      key={index}
      style={part.bold ? [baseStyle, styles.boldDigits] : baseStyle}
    >
      {part.text}
    </Text>
  ));

const CATEGORY_LABEL_KEYS: Record<
  GoalCategorySlug,
  | "goalProgressOverview.categoryPrayer"
  | "goalProgressOverview.categoryQuran"
  | "goalProgressOverview.categoryFasting"
  | "goalProgressOverview.categorySadaqah"
> = {
  prayer: "goalProgressOverview.categoryPrayer",
  quran: "goalProgressOverview.categoryQuran",
  fasting: "goalProgressOverview.categoryFasting",
  sadaqah: "goalProgressOverview.categorySadaqah",
};

const SLUG_TO_CATEGORY: Record<GoalCategorySlug, GoalData["category"]> = {
  prayer: "PRAYER",
  quran: "QURAN",
  fasting: "FASTING",
  sadaqah: "SADAQAH",
};

interface GoalProgressOverViewProps {
  goal: string;
}

export const GoalProgressOverView = ({ goal }: GoalProgressOverViewProps) => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const formatNumber = useLocaleNumber();

  const slug = resolveCategorySlug(goal ?? "");
  const category = slug ? SLUG_TO_CATEGORY[slug] : null;

  const { data: categorySummaries = [], isLoading: isCategoriesLoading } =
    useGetGoalCycleCategories({ enabled: !!slug });
  const { data: categoryGoals, isLoading: isCategoryGoalsLoading } =
    useGetGoalCycleCategoryGoals(slug, { enabled: !!slug });

  const todayDateKey = useMemo(() => toDateKey(startOfDay(new Date())), []);
  const { data: moonData } = useGetHomeMoon(todayDateKey, {
    enabled: !!slug,
  });
  const cycleDaysLeft = moonData?.cycle?.daysLeft;
  const cycleTotalDays = moonData?.cycle?.totalDays;

  const summary = useMemo(
    () => (slug ? findCategorySummary(categorySummaries, slug) : null),
    [categorySummaries, slug],
  );

  const isLoading = !!slug && (isCategoriesLoading || isCategoryGoalsLoading);

  const overview = useMemo(() => {
    if (!slug || !category || isLoading) return null;

    return buildCategoryProgressOverview({
      slug,
      summary,
      goals: categoryGoals?.goals ?? [],
      translateGoalsDataTitle: (key) =>
        i18n.t(`goalsData.${key}.title`, { defaultValue: "" }),
    });
  }, [
    category,
    categoryGoals?.goals,
    i18n,
    isLoading,
    slug,
    summary,
  ]);

  if (!slug) {
    return (
      <BlackScreenWrapper edges={["bottom", "left", "right"]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            {t("goalProgressOverview.notFound")}
          </Text>
        </View>
      </BlackScreenWrapper>
    );
  }

  if (isLoading || !overview) {
    return (
      <BlackScreenWrapper edges={["bottom", "left", "right"]}>
        <View style={styles.loadingState}>
          <LoadingComponent size="large" />
        </View>
      </BlackScreenWrapper>
    );
  }

  const goalsCountLabel = t("goalProgressOverview.goalsCount", {
    count: formatNumber(overview.goalsCount),
  });

  const messageTier = getProgressMessageTier(overview.averagePercentage);
  const messageParams = {
    percentage: formatNumber(overview.averagePercentage),
    count: formatNumber(overview.goalsCount),
    category: t(CATEGORY_LABEL_KEYS[overview.slug]),
  };

  const headline = t(`goalProgressOverview.tiers.${messageTier}.title`);
  const description = t(
    `goalProgressOverview.tiers.${messageTier}.description`,
    messageParams,
  );

  const handleGoalPress = (goalId: string) => {
    router.push({
      pathname: "/goalprogressloggingscreen/[goalId]",
      params: { goalId },
    });
  };

  return (
    <BlackScreenWrapper edges={["bottom", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.card}>
          <Text style={styles.daysLeftRow}>
            {typeof cycleDaysLeft === "number" &&
            typeof cycleTotalDays === "number" ? (
              <>
                <Text style={styles.daysLeftBold}>
                  {formatNumber(cycleDaysLeft)}
                </Text>
                {t("daysTracker.daysLeft", {
                  total: formatNumber(cycleTotalDays),
                })}
              </>
            ) : (
              " "
            )}
          </Text>
          <TopSpace top={ms(18)} />
          <TaperedCircleBorder
            percentage={`${overview.averagePercentage}%`}
            progressColor={overview.progressColor}
            size={s(220)}
            style={{ alignSelf: "center" }}
            borderColor={Colors.light.dullWhiteOpacity}
            variant="illuminated"
          >
            <Text style={styles.goalsCountText}>{goalsCountLabel}</Text>

            <View style={styles.percentTextContainer}>
              <Text style={styles.percentText}>
                {formatNumber(overview.averagePercentage)}
              </Text>
              <Text style={styles.percentSymbol}>%</Text>
            </View>
          </TaperedCircleBorder>
          <TopSpace top={ms(30)} />
          <Text style={styles.headline}>{headline}</Text>
          <TopSpace top={ms(10)} />
          <Text style={styles.description}>
            {renderTextWithBoldDigits(description, styles.description)}
          </Text>
        </View>
        <TopSpace top={ms(26)} />
        <Text style={styles.sectionTitle}>
          {t("progressLogging.myProgress")}
        </Text>
        <TopSpace top={ms(16)} />
        <View style={styles.goalsList}>
          {overview.goals.map((goalItem) => (
            <DetailedIbadahsProgressCard
              key={goalItem.id}
              category={overview.category}
              title={goalItem.title}
              subtitleCount={goalItem.count}
              subtitleLabel={goalItem.label}
              centerIconOnMultiLine={overview.category === "QURAN"}
              icon={getDetailedIbadahIcon(goalItem.id, Colors.light.white)}
              iconBgColor={Colors.light.ibadahIconCircleBg}
              percentage={goalItem.percentage}
              progressColor={goalItem.progressColor}
              onPress={() => handleGoalPress(goalItem.id)}
              titleFontSize={goalItem.titleFontSize}
            />
          ))}
        </View>
        {overview.slug === "fasting" ? (
          <>
            <TopSpace top={ms(16)} />
            <FastingOverviewCalendarSection
              trackTabs={OVERVIEW_FASTING_TRACK_TABS}
            />
          </>
        ) : null}
      </ScrollView>
    </BlackScreenWrapper>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: ms(12),
    paddingBottom: ms(32),
  },
  card: {
    paddingHorizontal: ms(10),
    paddingTop: ms(20),
    paddingBottom: ms(16),
    borderRadius: ms(10),
    backgroundColor: Colors.light.darkgrey,
  },
  daysLeftRow: {
    textAlign: "center",
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: ms(12),
    lineHeight: ms(16),
    paddingTop: ms(-8),
    paddingBottom: ms(4),
  },
  daysLeftBold: {
    fontFamily: fonts.primary.bold,
    fontWeight: "600",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: ms(24),
  },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateText: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    textAlign: "center",
  },
  goalsCountText: {
    fontWeight: "400",
    fontSize: ms(14),
    fontFamily: fonts.primary.regular,
    color: Colors.light.white,
    textAlign: "center",
  },
  headline: {
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(14),
    color: Colors.light.white,
  },
  description: {
    fontWeight: "400",
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    color: Colors.light.white,
    opacity: 0.9,
    lineHeight: ms(20),
  },
  boldDigits: {
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    opacity: 1,
    fontSize: ms(14),
    color: Colors.light.white,
    lineHeight: ms(20),
  },
  percentTextContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  percentText: {
    fontWeight: "400",
    fontSize: s(60),
    fontFamily: fonts.primary.regular,
    color: Colors.light.white,
  },
  percentSymbol: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: s(30),
    fontWeight: "400",
  },
  sectionTitle: {
    ...progressSectionHeadingText,
  },
  goalsList: {
    paddingBottom: ms(8),
  },
});
