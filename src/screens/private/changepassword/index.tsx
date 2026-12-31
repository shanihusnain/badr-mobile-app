import React from "react";
import { View, KeyboardAvoidingView, Platform } from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { Colors } from "@/constants/theme";
import { changePasswordStyles as styles } from "./style";
import { useRouter } from "expo-router";
import PrimaryButton from "@/components/atoms/Primary-button";
import CustomTextInput from "@/components/atoms/CustomTextInput";
import { useValidations } from "@/src/validations/useValidations";
import { useAuth } from "@/provider/useAuth";
import { useForgotPassword } from "@/src/api/mutations/useForgotPassword";
import { setPendingPasswordReset } from "@/src/utils/pendingPasswordReset";
import { showToast } from "@/src/config/toastConfig";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { t } = useTypedTranslation();
  const { user } = useAuth();
  const { confirmPasswordSchema } = useValidations();
  const { mutateAsync: sendOtp, isPending } = useForgotPassword();
  const changePasswordSchema = confirmPasswordSchema.and(
    z.object({
      currentPassword: z.string().min(1, "Please enter your current password"),
    }),
  );
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onChange",
    defaultValues: {
      currentPassword: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSave = async (data: z.infer<typeof changePasswordSchema>) => {
    const email = user?.email?.trim();
    if (!email) {
      showToast("error", t("validations.emailRequired"));
      return;
    }

    try {
      setPendingPasswordReset({
        email,
        newPassword: data.password,
        confirmNewPassword: data.confirmPassword,
        source: "change-password",
      });
      await sendOtp(email);
      router.push({
        pathname: "/(auth)/verifyemail/[fromsignup]",
        params: {
          fromsignup: "false",
          email,
          fromChangePassword: "true",
        },
      });
    } catch {
      // Toast handled in useForgotPassword
    }
  };

  return (
    <BlackScreenWrapper>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.inputGroup}>
          <CustomTextInput
            label="Current Password"
            placeholder="Enter your current password"
            control={control}
            name="currentPassword"
            secureTextEntry
            containerStyle={styles.inputBox}
            inputStyle={styles.inputText}
            labelStyle={styles.label}
            errors={
              errors.currentPassword?.message
                ? [errors.currentPassword.message]
                : []
            }
          />
        </View>

        <View style={styles.inputGroup}>
          <CustomTextInput
            label="New Password"
            placeholder="Your password must be at least 8 characters"
            control={control}
            name="password"
            secureTextEntry
            containerStyle={styles.inputBox}
            inputStyle={styles.inputText}
            labelStyle={styles.label}
            errors={errors.password?.message ? [errors.password.message] : []}
          />
        </View>

        <View style={styles.inputGroup}>
          <CustomTextInput
            label="Confirm Password"
            placeholder="Confirm your new password"
            control={control}
            name="confirmPassword"
            secureTextEntry
            containerStyle={styles.inputBox}
            inputStyle={styles.inputText}
            labelStyle={styles.label}
            errors={
              errors.confirmPassword?.message
                ? [errors.confirmPassword.message]
                : []
            }
          />
        </View>

        <View style={styles.bottomSection}>
          <PrimaryButton
            text="SAVE"
            onPress={handleSubmit(onSave)}
            disabled={!isValid || isPending}
            isLoading={isPending}
            variant="outlined"
            textStyle={{ color: Colors.light.disabledButtonColor }}
          />
        </View>
      </KeyboardAvoidingView>
    </BlackScreenWrapper>
  );
}
