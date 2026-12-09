import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { CONNECT_HOME_QUERY_KEY } from "@/src/api/queries/useConnectHomeData";
import { connectTeamQueryKey } from "@/src/api/queries/useGetConnectTeam";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";

export type LeaveConnectTeamResult = {
  teamId?: string;
  userId?: string;
  removed?: boolean;
  /** True when the admin was the last member — the team was deleted. */
  teamDeleted?: boolean;
};

/**
 * `DELETE api/connect/teams/:teamId/members/me` — leave the team.
 * An admin must transfer ownership first, unless they are the last member,
 * in which case the backend deletes the team.
 */
const leaveConnectTeam = async (
  teamId: string,
): Promise<{ message?: string; data?: LeaveConnectTeamResult }> => {
  const response = await api.delete(`api/connect/teams/${teamId}/members/me`);
  return response.data;
};

export const useLeaveConnectTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: leaveConnectTeam,
    onSuccess: async (data, teamId) => {
      // No longer a member — drop the cached team instead of refetching it.
      queryClient.removeQueries({ queryKey: connectTeamQueryKey(teamId) });
      await queryClient.invalidateQueries({ queryKey: CONNECT_HOME_QUERY_KEY });
      showToast(
        "success",
        data?.message ??
          (data?.data?.teamDeleted ? "Team deleted" : "You left the team"),
      );
    },
    onError: (error) => {
      showToast("error", getApiErrorMessage(error, "Failed to leave team"));
    },
  });
};
