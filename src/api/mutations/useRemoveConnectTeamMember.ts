import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { CONNECT_HOME_QUERY_KEY } from "@/src/api/queries/useConnectHomeData";
import { connectTeamQueryKey } from "@/src/api/queries/useGetConnectTeam";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";

export type RemoveConnectTeamMemberPayload = {
  teamId: string;
  /** Member's `userId` (admin only). */
  memberId: string;
};

/** `DELETE api/connect/teams/:teamId/members/:memberId` */
const removeConnectTeamMember = async ({
  teamId,
  memberId,
}: RemoveConnectTeamMemberPayload) => {
  const response = await api.delete(
    `api/connect/teams/${teamId}/members/${memberId}`,
  );
  return response.data;
};

export const useRemoveConnectTeamMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeConnectTeamMember,
    onSuccess: async (data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: connectTeamQueryKey(variables.teamId),
        }),
        queryClient.invalidateQueries({ queryKey: CONNECT_HOME_QUERY_KEY }),
      ]);
      showToast("success", data?.message ?? "Member removed");
    },
    onError: (error) => {
      showToast("error", getApiErrorMessage(error, "Failed to remove member"));
    },
  });
};
