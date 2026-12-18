import { CONNECT_HOME_QUERY_KEY } from "@/src/api/queries/useConnectHomeData";
import { connectTeamQueryKey } from "@/src/api/queries/useGetConnectTeam";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";

type UpdateConnectTeamBannerPayload = {
  teamId: string;
  bannerKey: string;
};

export const useUpdateConnectTeamBanner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ teamId, bannerKey }: UpdateConnectTeamBannerPayload) => {
      await api.patch(`api/connect/teams/${teamId}`, { bannerKey });
      const response = await api.get<{
        data?: { banner?: { key?: string; url?: string } };
      }>(`api/connect/teams/${teamId}`);
      const banner = response.data?.data?.banner;
      if (banner?.key !== bannerKey || typeof banner?.url !== "string" || !banner.url) {
        throw new Error("The updated banner could not be verified. Please try again.");
      }
      return { key: bannerKey, url: banner.url };
    },
    onSuccess: async (_banner, { teamId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: connectTeamQueryKey(teamId) }),
        queryClient.invalidateQueries({ queryKey: CONNECT_HOME_QUERY_KEY }),
      ]);
    },
  });
};
