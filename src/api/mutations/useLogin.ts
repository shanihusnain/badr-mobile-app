import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { useMutation } from "@tanstack/react-query";
import { api } from "../index";
import {
  isDeactivatedAccountData,
  type DeactivatedAccountData,
} from "./useAccountRecovery";

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginUser = {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  country: string;
  dateOfBirth: string;
  gender: string;
  emailVerified: boolean;
  subscriptionStatus: string;
  createdAt: string;
};

export type LoginAuthData = {
  hasActiveGoalCycle: boolean;
  accessToken: string;
  refreshToken: string;
  user: LoginUser;
  isNewUser?: boolean;
  calendarView?: "GREGORIAN" | "HIJRI" | string | null;
  weekendDays?: Array<"FRIDAY" | "SATURDAY" | "SUNDAY"> | string[] | null;
};

export type LoginResponse = {
  success: boolean;
  statusCode: number;
  message: string;
  data: LoginAuthData;
};

/** Email login: a deactivated account gets the recovery popup data instead of a session. */
export type EmailLoginResponse = Omit<LoginResponse, "data"> & {
  data: LoginAuthData | DeactivatedAccountData;
};

const login = async ({
  email,
  password,
}: LoginPayload): Promise<EmailLoginResponse> => {
  const response = await api.post("api/auth/login", {
    email,
    password,
  });
  console.log("response of login api call", response.data);
  return response.data;
};

export const useLogin = () => {
  return useMutation({
    mutationFn: login,
    mutationKey: ["login"],
    onSuccess: (data) => {
      // The recovery popup replaces the toast for a deactivated account.
      if (isDeactivatedAccountData(data?.data)) return;
      showToast("success", data?.message ?? "Login successful");
    },
    onError: (error) => {
      showToast("error", getApiErrorMessage(error, "Login failed"));
    },
  });
};
