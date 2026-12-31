import PrimaryButton from "@/components/atoms/Primary-button";
import { createTeamImage } from "@/assets/images";
import { Colors } from "@/constants/theme";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createTeamStyles as styles } from "../styles";

const HEADER_HEIGHT = 100;

type ChooseTeamNameStepProps = {
  teamName: string;
  onChangeTeamName: (value: string) => void;
  onNext: () => void;
};

export function ChooseTeamNameStep({
  teamName,
  onChangeTeamName,
  onNext,
}: ChooseTeamNameStepProps) {
  const insets = useSafeAreaInsets();
  const teamNameInputRef = useRef<TextInput>(null);

  const focusTeamNameInput = () => {
    teamNameInputRef.current?.focus();
  };

  return (
    <View style={styles.screen}>
      <Pressable style={styles.heroPressArea} onPress={focusTeamNameInput}>
        <Image
          source={createTeamImage}
          style={styles.heroImage}
          contentFit="cover"
        />
        <View style={styles.heroDim} pointerEvents="none" />
      </Pressable>

      <LinearGradient
        colors={["rgba(8, 26, 47, 0)", Colors.light.blackBackground]}
        locations={[0, 2 / 3]}
        style={styles.bottomShade}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        pointerEvents="box-none"
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.nameContent,
            {
              paddingTop: HEADER_HEIGHT + 24,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          <Pressable style={styles.inputWrap} onPress={focusTeamNameInput}>
            <TextInput
              ref={teamNameInputRef}
              value={teamName}
              onChangeText={(text) => onChangeTeamName(text.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={onNext}
              textAlign="center"
              selectionColor={Colors.light.green}
              caretHidden={!teamName}
              style={[
                styles.teamNameInput,
                Platform.OS === "android"
                  ? {
                      textAlignVertical: "center" as const,
                      includeFontPadding: false,
                    }
                  : null,
                {
                  width: "100%",
                  maxWidth: 340,
                },
              ]}
            />
            {!teamName ? (
              <View style={styles.teamNamePlaceholder} pointerEvents="none">
                <View style={styles.teamNameCaret} />
                <Text style={styles.teamNamePlaceholderText}>TEAM NAME</Text>
              </View>
            ) : null}
          </Pressable>

          <PrimaryButton
            text="NEXT"
            onPress={onNext}
            disabled={!teamName.trim()}
            style={!teamName.trim() ? styles.nextButtonDisabled : undefined}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
