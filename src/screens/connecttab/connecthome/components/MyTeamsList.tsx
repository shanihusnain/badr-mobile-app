import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MY_TEAMS_INITIAL_VISIBLE, type MyTeam } from "../myTeamsMockData";
import { MyTeamCard } from "./MyTeamCard";

type MyTeamsListProps = {
  teams: MyTeam[];
  /** How many teams to show before "SHOW MORE". Falls back to mock default. */
  visibleTeamCount?: number;
  onTeamPress?: (team: MyTeam) => void;
  onRankPress?: (team: MyTeam) => void;
};

export function MyTeamsList({
  teams,
  visibleTeamCount = MY_TEAMS_INITIAL_VISIBLE,
  onTeamPress,
  onRankPress,
}: MyTeamsListProps) {
  const [showAll, setShowAll] = useState(false);
  const initialVisible = Math.max(1, visibleTeamCount);
  const visibleTeams = useMemo(() => {
    if (showAll || teams.length <= initialVisible) {
      return teams;
    }
    return teams.slice(0, initialVisible);
  }, [initialVisible, showAll, teams]);

  const canToggleTeams = teams.length > initialVisible;

  if (teams.length === 0) return null;

  return (
    <View>
      <Text style={styles.subtitle}>MY TEAMS</Text>
      {visibleTeams.map((team) => (
        <MyTeamCard
          key={team.id}
          team={team}
          onPress={onTeamPress}
          onRankPress={onRankPress}
        />
      ))}
      {canToggleTeams ? (
        <Pressable
          style={styles.showMoreButton}
          onPress={() => setShowAll((current) => !current)}
        >
          <Text style={styles.showMoreText}>
            {showAll ? "SHOW LESS" : "SHOW MORE"}
          </Text>
          <Ionicons
            name={showAll ? "chevron-up" : "chevron-down"}
            size={16}
            color={Colors.light.white}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.medium,
    fontSize: 12,
    fontWeight: "500",
    textTransform: "uppercase",
    marginBottom: 14,
  },
  showMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
  },
  // SF Pro Text Semibold 14, line-height 100%, small-caps (design spec).
  showMoreText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 14,
    lineHeight: 14,
    letterSpacing: 0,
    textAlign: "right",
    fontVariant: ["small-caps"],
    textTransform: "uppercase",
  },
});
