import type { ConnectRankPeriod } from "@/src/api/queries/useGetConnectTeam";

export type DisplayRankPeriod = ConnectRankPeriod;

export type DisplayRankPeriodOption = {
  id: DisplayRankPeriod;
  label: string;
};

export type DisplayRankMetric = {
  id: string;
  label: string;
  /** This leaderboard's own "Over the course of…" choices, from the backend. */
  periods: DisplayRankPeriodOption[];
};

export type MyTeam = {
  id: string;
  name: string;
  avatarUri: string;
  /** Label shown in the card pill (backend `rank.chipLabel`). */
  displayRankLabel: string;
  selectedMetricId: string;
  selectedPeriod: DisplayRankPeriod;
  rankPosition: number;
  rankTotal: number;
};

export const MY_TEAMS_INITIAL_VISIBLE = 3;

export function formatTeamRank(position: number, total: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = position % 100;
  const suffix =
    suffixes[(value - 20) % 10] || suffixes[value] || suffixes[0];
  return `${position}${suffix} of ${total}`;
}
