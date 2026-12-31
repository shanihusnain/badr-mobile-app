import { useMutation } from "@tanstack/react-query";
import { api } from "../index";
import { showToast } from "@/src/config/toastConfig";

const resendOtp = async (email: string) => {
  const response = await api.post("api/auth/resend-otp", {
    email,
  });
  return response.data;
};

export const useResendOtp = () => {
  return useMutation({
    mutationFn: resendOtp,
    mutationKey: ["resend-otp"],
    onSuccess: (data: any) => {
      showToast("success", data?.message ?? "OTP resent");
    },
    onError: (error: any) => {
      showToast("error", error.response?.data?.message);
    },
  });
};

const resendVerificationOtp = async (email: string) => {
  const response = await api.post("api/auth/resend-verification-otp", {
    email,
  });
  return response.data;
};

/** Sign-up OTP screen: resends the EMAIL_VERIFY code that verify-email checks. */
export const useResendVerificationOtp = () => {
  return useMutation({
    mutationFn: resendVerificationOtp,
    mutationKey: ["resend-verification-otp"],
    onSuccess: (data: any) => {
      showToast("success", data?.message ?? "OTP resent");
    },
    onError: (error: any) => {
      showToast("error", error.response?.data?.message);
    },
  });
};
