import React, { useState } from "react";
import { ImageBackground, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import PrimaryButton from "@/components/atoms/Primary-button";
import { useAuth } from "@/provider/useAuth";
import { resolvePostAuthHref } from "@/src/utils/resolvePostAuthHref";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import { accountRecoveredStyles as styles } from "./styles";

// Same artwork as the welcome screen (sky, Badr logo, tree).
const backgroundImage = require("@/assets/images/welcomescreenimagebackground.png");

type Params = { title?: string; description?: string; button?: string };

/** "Account Recovered!" after Recover Account. Texts come from the recover response. */
export default function AccountRecoveredScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { title, description, button } = useLocalSearchParams<Params>();
  const [continuing, setContinuing] = useState(false);

  // Everything came back, so the user lands where any login would take them.
  const handleContinue = async () => {
    if (continuing) return;
    setContinuing(true);
    const href = await resolvePostAuthHref({ user });
    router.replace(href);
  };

  return (
    <ImageBackground
      source={backgroundImage}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea} edges={["bottom", "left", "right"]}>
        {title ? (
          <Text
            style={styles.titleText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {prepareFigmaForcedSmallCapsText(title)}
          </Text>
        ) : null}
        {description ? (
          <Text style={styles.messageText}>{description}</Text>
        ) : null}
        <View style={styles.button}>
          <PrimaryButton
            text={button ?? ""}
            onPress={handleContinue}
            isLoading={continuing}
            disabled={continuing}
          />
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}
