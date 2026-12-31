import React, { useCallback, useEffect, useRef } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import PrimaryButton from "@/components/atoms/Primary-button";
import { AccountDeactivatedIcon } from "@/assets/icons/AccountDeactivatedIcon";
import { ms } from "@/src/utils/responsive";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import { accountStatusStyles as styles } from "./styles";

type Params = {
  title?: string;
  description?: string;
  button?: string;
  redirectSeconds?: string;
  redirectText?: string;
};

/**
 * "Deactivation Successful!" after More › Privacy › Deactivate. Texts and the redirect
 * delay come from the deactivate response; the session is already cleared.
 */
export default function AccountDeactivatedScreen() {
  const router = useRouter();
  const { title, description, button, redirectSeconds, redirectText } =
    useLocalSearchParams<Params>();
  const leftRef = useRef(false);

  const goToLogin = useCallback(() => {
    if (leftRef.current) return;
    leftRef.current = true;
    router.replace("/(auth)/login");
  }, [router]);

  useEffect(() => {
    const seconds = Number(redirectSeconds);
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const timer = setTimeout(goToLogin, seconds * 1000);
    return () => clearTimeout(timer);
  }, [goToLogin, redirectSeconds]);

  return (
    <BlackScreenWrapper>
      {/* Figma 5112:2686: title, icon, then text; button and redirect line at the bottom. */}
      <View style={styles.container}>
        {title ? (
          <Text style={styles.titleText}>
            {prepareFigmaForcedSmallCapsText(title)}
          </Text>
        ) : null}
        <View style={styles.icon}>
          <AccountDeactivatedIcon width={ms(98)} height={ms(120)} />
        </View>
        {description ? (
          <Text style={styles.messageText}>{description}</Text>
        ) : null}
      </View>

      <View style={styles.bottomSection}>
        <PrimaryButton text={button ?? ""} onPress={goToLogin} forceSmallCaps />
        {redirectText ? (
          <Text style={styles.redirectText}>{redirectText}</Text>
        ) : null}
      </View>
    </BlackScreenWrapper>
  );
}
