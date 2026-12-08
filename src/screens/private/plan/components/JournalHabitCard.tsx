import {
  CresentAndStarIcon,
  HomeBondIcon,
  PersonalGrowthIcon,
  SocialResponsibilityIcon,
} from "@/assets/icons";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { Colors } from "@/constants/theme";
import { Pressable, Text, View } from "react-native";
import type { PlanJournalHabit } from "../planJournalConsistencyMockData";
import { planStyles as styles } from "../styles";
import { ms } from "@/src/utils/responsive";

type JournalHabitCardProps = {
  habit: PlanJournalHabit;
  onPress: () => void;
  isLoading?: boolean;
};

function getHabitIcon(id: number | string) {
  const key = String(id).toUpperCase();

  switch (key) {
    case "1":
    case "RELIGIOUS_HABITS":
      return <CresentAndStarIcon color={Colors.light.white} />;
    case "2":
    case "PERSONAL_GROWTH":
      return <PersonalGrowthIcon color={Colors.light.white} />;
    case "3":
    case "SOCIAL_RESPONSIBILITY":
      return <SocialResponsibilityIcon color={Colors.light.white} />;
    case "4":
    case "FAMILY_BONDS":
    case "HOME_BOND":
    default:
      return <HomeBondIcon color={Colors.light.white} />;
  }
}

export function JournalHabitCard({
  habit,
  onPress,
  isLoading = false,
}: JournalHabitCardProps) {
  const showPlaceholder = isLoading || habit.percent == null;
  const percentNum = String(habit.percent ?? "");

  return (
    <Pressable
      style={styles.journalHabitCard}
      onPress={onPress}
      disabled={isLoading}
    >
      <View style={styles.journalHabitRow}>
        <View style={styles.journalHabitIconWrap}>
          {getHabitIcon(habit.id)}
        </View>
        <Text style={styles.journalHabitName}>{habit.name}</Text>
        <View style={styles.journalHabitRingWrap}>
          {isLoading ? (
            <LoadingComponent size="small" />
          ) : (
            <TaperedCircleBorder
              percentage={`${habit.percent ?? 0}%`}
              borderColor="rgba(255, 255, 255, 0.35)"
              size={ms(55)}
              variant="illuminated"
            >
              <View style={styles.journalHabitPercentRow}>
                {!showPlaceholder ? (
                  <>
                    <Text style={styles.journalHabitPercentText}>
                      {percentNum}
                    </Text>
                    <Text style={styles.journalHabitPercentSymbol}>%</Text>
                  </>
                ) : null}
              </View>
            </TaperedCircleBorder>
          )}
        </View>
      </View>
    </Pressable>
  );
}
