import PrimaryButton from "@/components/atoms/Primary-button";
import { BadrTreeImage } from "@/assets/images";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { ImageBackground } from "expo-image";

import {
  useLocalSearchParams,
  useNavigation,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { styles } from "./style";
import { useTranslation } from "react-i18next";
import { useVerifyOtp } from "@/src/api/mutations/useVerifyOtp";
import {
  useResendOtp,
  useResendVerificationOtp,
} from "@/src/api/mutations/useResendOtp";
import { isDeactivatedAccountData } from "@/src/api/mutations/useAccountRecovery";
import { useAccountRecoveryFlow } from "@/src/hooks/useAccountRecoveryFlow";
import { useForgotPasswordOtpValidation } from "@/src/api/mutations/useForgotPasswordOtpValidation";
import { useResetPassword } from "@/src/api/mutations/useResetPassword";
import { useAuth } from "@/provider/useAuth";
import {
  clearPendingPasswordReset,
  getPendingPasswordReset,
} from "@/src/utils/pendingPasswordReset";

type OtpScreenParams = {
  fromsignup?: string | string[];
  email?: string | string[];
  fromChangePassword?: string | string[];
};

const getParam = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<OtpScreenParams>();
  const fromsignup = getParam(params.fromsignup);
  const fromChangePassword = getParam(params.fromChangePassword) === "true";
  const { t } = useTranslation();
  const { updateUser, user: authUser } = useAuth();
  const email =
    getParam(params.email)?.trim() ||
    authUser?.email?.trim() ||
    undefined;
  const { mutateAsync: verifyOtp, isPending } = useVerifyOtp();

  const {
    mutateAsync: forgotPasswordOtpValidation,
    isPending: isForgotPasswordOtpValidationPending,
  } = useForgotPasswordOtpValidation();
  const {
    mutateAsync: resetPassword,
    isPending: isResetPasswordPending,
  } = useResetPassword();
  const { mutateAsync: resendOtp } = useResendOtp();
  const { mutateAsync: resendVerificationOtp } = useResendVerificationOtp();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(60);
  const [error, setError] = useState<string | null>(null);

  const inputRefs = useRef<(TextInput | null)[]>([]);
  const isLeavingVerifyRef = useRef(false);
  const disableBackPreventionRef = useRef<() => void>(() => {});
  const [blockBackNav, setBlockBackNav] = useState(true);
  const navigation = useNavigation();

  const allowLeaveAndNavigate = (navigate: () => void) => {
    if (isLeavingVerifyRef.current) return;
    isLeavingVerifyRef.current = true;
    setBlockBackNav(false);
    disableBackPreventionRef.current();
    navigate();
  };

  // Sign-up on a deactivated email: the OTP leads to Recover Account / Start New.
  const { openRecovery, modals: recoveryModals } = useAccountRecoveryFlow({
    beforeNavigate: allowLeaveAndNavigate,
  });

  // Hardware / gesture back: same destinations as header.
  disableBackPreventionRef.current = usePreventRemove(blockBackNav, () => {
    if (isLeavingVerifyRef.current) return;
    allowLeaveAndNavigate(() => {
      if (fromsignup === "true") {
        router.replace("/(auth)/createaccount");
        return;
      }
      if (fromChangePassword) {
        clearPendingPasswordReset();
        router.replace("/(private)/changepassword");
        return;
      }
      router.replace("/(auth)/forgotpassword");
    });
  });

  const handleOtpChange = (value: string, index: number) => {
    const digits = value.replace(/\D/g, "");
    setError(null);

    // SMS autofill / paste often dumps the full code into one box.
    if (digits.length > 1) {
      setOtp((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i += 1) {
          next[i] = digits[i] ?? "";
        }
        return next;
      });
      const focusIndex = Math.min(digits.length, 6) - 1;
      inputRefs.current[Math.max(0, focusIndex)]?.focus();
      return;
    }

    const digit = digits.slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key !== "Backspace") return;
    setOtp((prev) => {
      if (prev[index]) return prev;
      if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      return prev;
    });
  };

  const handleResend = () => {
    setTimer(60);
    if (!email) return;
    // Sign-up verifies an EMAIL_VERIFY code; resend-otp issues a password-reset one.
    if (fromsignup === "true") {
      resendVerificationOtp(email);
    } else {
      resendOtp(email);
    }
  };

  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const getBtnTitle = () => {
    return fromsignup === "true"
      ? t("otpScreen.activateBtn")
      : t("otpScreen.verifyBtn");
  };

  const getDescriptionText = () => {
    return fromsignup === "true"
      ? t("otpScreen.activateDescription")
      : t("otpScreen.verifyDescription");
  };

  const handleVerify = async () => {
    const isComplete = otp.every((digit) => digit !== "");
    if (!isComplete) {
      setError(t("validations.otpRequired"));
      return;
    }

    if (!email) {
      setError(t("validations.emailRequired"));
      return;
    }

    setError(null);

    const code = otp.join("");

    try {
      if (fromsignup === "true") {
        const result = await verifyOtp({ otp: code, email });
        if (isDeactivatedAccountData(result?.data)) {
          openRecovery(result.data, "signup");
          return;
        }
      } else {
        await forgotPasswordOtpValidation({ email, otp: code });
      }

      if (fromsignup === "true") {
        if (authUser) {
          await updateUser({ ...authUser, emailVerified: true });
        }

        // Skip blocked back → createaccount; go forward into private flow.
        allowLeaveAndNavigate(() => {
          router.replace("/(private)/greetingsscreen");
        });
      } else if (fromChangePassword) {
        const pending = getPendingPasswordReset();
        if (
          !pending ||
          pending.source !== "change-password" ||
          pending.email !== email
        ) {
          setError(t("validations.passwordRequired"));
          return;
        }
        await resetPassword({
          email,
          code,
          newPassword: pending.newPassword,
          confirmNewPassword: pending.confirmNewPassword,
          redirectTo: "none",
        });
        allowLeaveAndNavigate(() => {
          router.replace("/(private)/myaccount");
        });
      } else {
        allowLeaveAndNavigate(() => {
          router.push({
            pathname: "/(auth)/confirmpassword",
            params: {
              email,
              code,
            },
          });
        });
      }
    } catch {
      // Toast is handled in mutations
    }
  };

  const leaveVerifyEmail = () => {
    allowLeaveAndNavigate(() => {
      if (fromsignup === "true") {
        router.replace("/(auth)/createaccount");
        return;
      }
      if (fromChangePassword) {
        clearPendingPasswordReset();
        router.replace("/(private)/changepassword");
        return;
      }
      router.replace("/(auth)/forgotpassword");
    });
  };

  useEffect(() => {
    navigation.setOptions({
      title:
        fromsignup === "true"
          ? t("otpScreen.verifyEmailTitle")
          : fromChangePassword
            ? t("otpScreen.verifyEmailTitle")
            : t("otpScreen.forgotPasswordTitle"),
    });
  }, [navigation, fromsignup, fromChangePassword, t]);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.contentView}>
            <ImageBackground
              source={BadrTreeImage}
              style={styles.imageSection}
              contentFit="cover"
            />

            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "position"}
              keyboardVerticalOffset={0}
            >
              <View style={styles.bottomSheet}>
                <ScrollView
                  style={styles.bottomSheetScroll}
                  contentContainerStyle={styles.bottomSheetContent}
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={styles.otpInfoText}>{getDescriptionText()}</Text>

                  <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={(ref) => {
                          inputRefs.current[index] = ref;
                        }}
                        style={styles.otpBox}
                        value={digit}
                        onChangeText={(value) => handleOtpChange(value, index)}
                        onKeyPress={(e) => handleKeyPress(e, index)}
                        keyboardType="number-pad"
                        // Allow full-code paste/autofill into the focused box.
                        maxLength={index === 0 ? 6 : 1}
                        textContentType="oneTimeCode"
                        autoComplete="sms-otp"
                        importantForAutofill="yes"
                      />
                    ))}
                  </View>

                  {error && <Text style={styles.errorText}>{error}</Text>}

                  <View style={styles.resendContainer}>
                    <TouchableOpacity onPress={handleResend}>
                      <Text
                        style={[
                          styles.resendAction,
                          styles.resendActionUnderline,
                        ]}
                      >
                        {t("otpScreen.resend")}
                      </Text>
                    </TouchableOpacity>

                    <Text style={styles.resendText}>
                      {t("otpScreen.otpCode")}
                    </Text>
                  </View>

                  <Text style={styles.resendTimer}>
                    {`00:${timer.toString().padStart(2, "0")}`}
                  </Text>

                  <View style={styles.buttonWrapper}>
                    <PrimaryButton
                      text={getBtnTitle()}
                      onPress={handleVerify}
                      disabled={
                        isPending ||
                        isForgotPasswordOtpValidationPending ||
                        isResetPasswordPending
                      }
                      isLoading={
                        isPending ||
                        isForgotPasswordOtpValidationPending ||
                        isResetPasswordPending
                      }
                    />
                  </View>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </SafeAreaView>
      {recoveryModals}
    </View>
  );
}
