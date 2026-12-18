import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import React from "react";
import {
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  StyleProp,
  TextStyle,
  ViewStyle,
  ActivityIndicator,
} from "react-native";
import { ms } from "@/src/utils/responsive";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";

interface PrimaryButtonProps extends PressableProps {
  text: string;
  onPress: () => void;
  textStyle?: StyleProp<TextStyle>;
  disabledStyle?: StyleProp<ViewStyle>;
  isLoading?: boolean;
  forceSmallCaps?: boolean;
  /** Compact height for in-sheet goal Save actions (smaller than sheet NEXT). */
  size?: "default" | "compact";
  variant?: "filled" | "outlined";
}

export default function PrimaryButton({
  text,
  onPress,
  style,
  textStyle,
  disabledStyle,
  disabled,
  isLoading,
  forceSmallCaps = false,
  size = "default",
  variant = "filled",
  ...props
}: PrimaryButtonProps) {
  const showLoading = Boolean(isLoading);
  // Loading stays green; only non-loading disabled uses the grey treatment.
  const showDisabled = Boolean(disabled) && !showLoading;

  return (
    <Pressable
      style={(state) => [
        styles.button,
        size === "compact" && styles.buttonCompact,
        typeof style === "function" ? style(state) : style,
        showLoading && styles.buttonLoading,
        showDisabled && styles.buttonDisabled,
        showDisabled && disabledStyle,
        variant === "outlined" && styles.buttonOutlined,
        state.pressed && !showDisabled && !showLoading && styles.buttonPressed,
      ]}
      onPress={onPress}
      disabled={disabled || showLoading}
      {...props}
    >
      {showLoading ? (
        <ActivityIndicator size="small" color={Colors.light.blackBackground} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            showDisabled && styles.buttonTextDisabled,
            variant === "outlined" && styles.buttonTextOutlined,
            forceSmallCaps &&
              getFigmaForcedSmallCapsTextStyle({
                fontSize: ms(16),
                lineHeight: ms(20),
              }),
            textStyle,
          ]}
        >
          {forceSmallCaps
            ? prepareFigmaForcedSmallCapsText(text)
            : text.toLocaleUpperCase()}
        </Text>
      )}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: {
    width: "100%",
    borderRadius: ms(4),
    paddingVertical: ms(7),
    paddingHorizontal: ms(8),
    // padding + label lineHeight — keeps loading/disabled the same height as enabled
    minHeight: ms(40),
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.green,
  },
  buttonCompact: {
    paddingVertical: ms(2),
    minHeight: ms(30),
  },
  buttonLoading: {
    backgroundColor: Colors.light.green,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    backgroundColor: Colors.light.disabledButtonColor,
    borderColor: Colors.light.disabledButtonColor,
  },
  buttonOutlined: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.light.dullWhite,
    width: "92%",
    
    alignSelf: "center",
  },
  buttonText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: ms(14),
    lineHeight: ms(25),
    letterSpacing: 0,
  },
  buttonTextDisabled: {
    color: Colors.light.white,
  },
  buttonTextOutlined: {
    color: Colors.light.white,
  },
});
