import { CONNECT_HOME_QUERY_KEY } from "@/src/api/queries/useConnectHomeData";
import { connectTeamQueryKey } from "@/src/api/queries/useGetConnectTeam";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";

type UpdateConnectTeamLogoPayload = {
  teamId: string;
  logoKey: string;
};

export const useUpdateConnectTeamLogo = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ teamId, logoKey }: UpdateConnectTeamLogoPayload) => {
      await api.patch(`api/connect/teams/${teamId}`, { logoKey });
      const response = await api.get<{
        data?: { logo?: { key?: string; url?: string } };
      }>(`api/connect/teams/${teamId}`);
      const logo = response.data?.data?.logo;
      if (logo?.key !== logoKey || typeof logo?.url !== "string" || !logo.url) {
        throw new Error("The updated logo could not be verified. Please try again.");
      }
      return { key: logoKey, url: logo.url };
    },
    onSuccess: async (_logo, { teamId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: connectTeamQueryKey(teamId) }),
        queryClient.invalidateQueries({ queryKey: CONNECT_HOME_QUERY_KEY }),
      ]);
    },
  });
};
