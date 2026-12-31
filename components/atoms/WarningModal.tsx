import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  TextStyle,
  ViewStyle,
} from "react-native";
import { FullWindowOverlay } from "react-native-screens";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";
import SecondaryButton from "./Secondary-button";

type WarningModalProps = {
  visible: boolean;
  title: string;
  message?: React.ReactNode;
  primaryButtonText?: string;
  /** Omit or pass null/empty to hide the secondary text button (single-action modal). */
  secondaryButtonText?: string | null;
  onPrimaryPress: () => void;
  onSecondaryPress?: () => void;
  onBackdropPress?: () => void;
  /** Optional overrides — defaults keep existing WarningModal look elsewhere. */
  containerStyle?: StyleProp<ViewStyle>;
  primaryButtonStyle?: StyleProp<ViewStyle>;
  primaryButtonTextStyle?: StyleProp<TextStyle>;
  secondaryButtonTextStyle?: StyleProp<TextStyle>;
  primaryButtonVariant?: "white" | "green" | "red";
  /** Defaults to compact so modal bordered CTAs stay shorter than app-wide SecondaryButtons. */
  primaryButtonSize?: "default" | "compact" | "modal";
  /** Show a spinner on the bordered primary CTA (e.g. delete in progress). */
  primaryButtonLoading?: boolean;
  /** Optional green circular X in the top-right (opt-in; default off). */
  showCloseButton?: boolean;
  onClosePress?: () => void;
  /** Override primary+secondary stack width (default 50%). */
  buttonContainerStyle?: StyleProp<ViewStyle>;
};

export default function WarningModal({
  visible,
  title,
  message,
  primaryButtonText = "Keep Membership",
  secondaryButtonText = "Confirm Cancellation",
  onPrimaryPress,
  onSecondaryPress,
  onBackdropPress,
  containerStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  secondaryButtonTextStyle,
  primaryButtonVariant = "green",
  primaryButtonSize = "compact",
  primaryButtonLoading = false,
  showCloseButton = false,
  onClosePress,
  buttonContainerStyle,
}: WarningModalProps) {
  const handleBackdropPress = () => {
    if (primaryButtonLoading) return;
    if (onBackdropPress) onBackdropPress();
    else onPrimaryPress();
  };

  const handleClosePress = () => {
    if (primaryButtonLoading) return;
    if (onClosePress) onClosePress();
    else if (onSecondaryPress) onSecondaryPress();
    else handleBackdropPress();
  };

  const hasMessage = message != null && message !== "" && message !== false;
  const showSecondaryButton = Boolean(secondaryButtonText);

  if (!visible) return null;

  const body = (
    <Pressable style={styles.overlay} onPress={handleBackdropPress}>
      <Pressable
        style={[styles.modalContainer, containerStyle]}
        onPress={(e) => e.stopPropagation()}
      >
        {showCloseButton ? (
          <Pressable
            style={styles.closeButton}
            onPress={handleClosePress}
            disabled={primaryButtonLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={ms(22)} color={Colors.light.white} />
          </Pressable>
        ) : null}
        <Text style={[styles.title, !hasMessage && styles.titleOnly]}>
          {title}
        </Text>
        {hasMessage ? (
          <View style={styles.messageContainer}>
            {typeof message === "string" ? (
              <Text style={styles.message}>{message}</Text>
            ) : (
              message
            )}
          </View>
        ) : null}

        <View style={[styles.buttonContainer, buttonContainerStyle]}>
          <SecondaryButton
            text={primaryButtonText}
            onPress={onPrimaryPress}
            variant={primaryButtonVariant}
            size={primaryButtonSize}
            style={primaryButtonStyle}
            textStyle={primaryButtonTextStyle}
            isLoading={primaryButtonLoading}
          />
          {showSecondaryButton ? (
            <Pressable
              style={styles.secondaryButton}
              onPress={onSecondaryPress}
              disabled={primaryButtonLoading}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  secondaryButtonTextStyle,
                  primaryButtonLoading && styles.secondaryButtonTextDisabled,
                ]}
              >
                {secondaryButtonText}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Pressable>
    </Pressable>
  );

  // Goal planner (and similar) host sheets in FullWindowOverlay on iOS.
  // RN Modal presents below that overlay, so warnings must use the same layer.
  if (Platform.OS === "ios") {
    return (
      <FullWindowOverlay>
        <View style={styles.iosOverlayRoot}>{body}</View>
      </FullWindowOverlay>
    );
  }

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleBackdropPress}
    >
      {body}
    </Modal>
  );
}

const styles = StyleSheet.create({
  iosOverlayRoot: {
    ...StyleSheet.absoluteFill,
  },
  overlay: {
    flex: 1,
    backgroundColor: Colors.light.overlayBlackColor,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: ms(32),
  },
  modalContainer: {
    backgroundColor: Colors.light.darkgrey,
    borderRadius: ms(8),
    paddingHorizontal: ms(24),
    paddingVertical: ms(30),
    width: "100%",
    position: "relative",
  },
  closeButton: {
    position: "absolute",
    top: ms(8),
    right: ms(10),
    width: ms(24),
    height: ms(24),
    borderRadius: ms(14),
    backgroundColor: Colors.light.green,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  title: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(16),
    textAlign: "center",
    marginBottom: ms(12),
    textTransform: "uppercase",
    lineHeight: ms(22),
  },
  titleOnly: {
    marginBottom: ms(24),
  },
  messageContainer: {
    marginBottom: ms(24),
  },
  message: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
    textAlign: "center",
    lineHeight: ms(20),
    fontWeight: "400",
  },
  buttonContainer: {
    gap: ms(12),
    width: "50%",
    alignSelf: "center",
  },
  secondaryButton: {
    paddingVertical: ms(4),
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(12),
  },
  secondaryButtonTextDisabled: {
    opacity: 0.45,
  },
});
