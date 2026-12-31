import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { useMutation } from "@tanstack/react-query";
import { api } from "../index";

/** "Deactivation Successful!" screen texts, sent by the backend. */
export type DeactivationSuccessScreen = {
  title: string;
  description: string;
  button: string;
  redirectSeconds: number;
  redirectText: string;
};

export type DeactivateAccountResponse = {
  success: boolean;
  statusCode: number;
  message: string;
  data: { deactivated: true } & DeactivationSuccessScreen;
};

const deactivateAccount = async (): Promise<DeactivateAccountResponse> => {
  const response = await api.post("api/users/me/deactivate");
  return response.data;
};

/** More › Privacy › Deactivate: soft delete; the backend ends every session. */
export const useDeactivateAccount = () => {
  return useMutation({
    mutationFn: deactivateAccount,
    mutationKey: ["deactivate-account"],
    onError: (error) => {
      showToast(
        "error",
        getApiErrorMessage(error, "Could not deactivate your account"),
      );
    },
  });
};
