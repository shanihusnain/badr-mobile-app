import { useQuery } from "@tanstack/react-query";
import { api } from "..";
import type {
  ConnectRankPeriod,
  ConnectTeamPeriodOption,
} from "./useGetConnectTeam";

export type ConnectTeamLeaderboardMetric = {
  metric: string;
  label: string;
  category?: string;
  categoryLabel?: string;
  /** This leaderboard's View Rank tabs, in Figma order. */
  periods?: ConnectTeamPeriodOption[];
};

export type ConnectTeamLeaderboardMember = {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  rank: number;
  ordinal: string;
  score: number;
  /** The row's score as shown, e.g. "58 prayers (11 days+)" or "1 completion + 8 juz". */
  scoreLabel: string;
  isMe?: boolean;
  isAdmin?: boolean;
};

/** Unwrapped `data` from GET api/connect/teams/:teamId/leaderboard */
export type ConnectTeamLeaderboardData = {
  teamId?: string;
  teamName?: string;
  metric: ConnectTeamLeaderboardMetric;
  /** The period shown — the backend falls back to the metric's first tab. */
  period: ConnectRankPeriod;
  /** Tab text of `period`, e.g. "MON - SUN". */
  periodLabel?: string;
  /** Option text of `period`, e.g. "THIS WEEK". */
  periodOption?: string;
  periods?: ConnectTeamPeriodOption[];
  total: number;
  /** Null when it can't be added up (Sadaqah given in different currencies). */
  totalLabel?: string | null;
  /** ISO time the backend last computed this leaderboard. */
  lastUpdatedAt?: string;
  /** "2:03 pm". */
  lastUpdatedLabel?: string;
  /** "Last Updated: 2:03 pm". */
  lastUpdatedText?: string;
  range?: {
    from: string;
    to?: string;
  };
  /** Right-hand header text: "TODAY" or "THU, 17/12 - WED, 23/12". */
  rangeLabel?: string;
  metrics: ConnectTeamLeaderboardMetric[];
  members: ConnectTeamLeaderboardMember[];
};

export type ConnectTeamLeaderboardParams = {
  teamId: string;
  metric?: string | null;
  period?: string | null;
};

export const connectTeamLeaderboardQueryKey = ({
  teamId,
  metric,
  period,
}: ConnectTeamLeaderboardParams) =>
  ["connect", "teams", teamId, "leaderboard", metric ?? null, period ?? null] as const;

const getConnectTeamLeaderboard = async ({
  teamId,
  metric,
  period,
}: ConnectTeamLeaderboardParams): Promise<ConnectTeamLeaderboardData | null> => {
  const response = await api.get(`api/connect/teams/${teamId}/leaderboard`, {
    params: {
      ...(metric ? { metric } : null),
      ...(period ? { period } : null),
    },
  });
  return response.data?.data ?? null;
};

export const useGetConnectTeamLeaderboard = (
  params: ConnectTeamLeaderboardParams | null,
) => {
  return useQuery({
    queryKey: connectTeamLeaderboardQueryKey(
      params ?? { teamId: "", metric: null, period: null },
    ),
    queryFn: () => getConnectTeamLeaderboard(params!),
    enabled: Boolean(params?.teamId),
  });
};
