import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { CONNECT_HOME_QUERY_KEY } from "@/src/api/queries/useConnectHomeData";
import { connectTeamQueryKey } from "@/src/api/queries/useGetConnectTeam";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";

export type TransferConnectTeamOwnershipPayload = {
  teamId: string;
  /** The member who becomes admin. */
  adminUserId: string;
};

/** `PATCH api/connect/teams/:teamId` with `adminUserId` — admin only. */
const transferConnectTeamOwnership = async ({
  teamId,
  adminUserId,
}: TransferConnectTeamOwnershipPayload) => {
  const response = await api.patch(`api/connect/teams/${teamId}`, {
    adminUserId,
  });
  return response.data;
};

export const useTransferConnectTeamOwnership = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: transferConnectTeamOwnership,
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: connectTeamQueryKey(variables.teamId),
        }),
        queryClient.invalidateQueries({ queryKey: CONNECT_HOME_QUERY_KEY }),
      ]);
    },
    onError: (error) => {
      showToast(
        "error",
        getApiErrorMessage(error, "Failed to transfer ownership"),
      );
    },
  });
};
