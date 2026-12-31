import type { TeamMember } from "./mockData";

export type RankLeaderboardEntry = TeamMember & {
  /** Backend `scoreLabel`, shown as is. */
  scoreLabel: string;
};
