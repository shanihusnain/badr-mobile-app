import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import PrimaryButton from "@/components/atoms/Primary-button";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { GreenTickWithCircleIcon } from "@/assets/icons";
import { ms } from "@/src/utils/responsive";

type JournalSaveButtonProps = {
  label: string;
  disabled: boolean;
  loading: boolean;
  saved: boolean;
  bottomInset: number;
  onPress: () => void;
};

function JournalSaveButtonComponent({
  label,
  disabled,
  loading,
  saved,
  bottomInset,
  onPress,
}: JournalSaveButtonProps) {
  return (
    <View style={[styles.container, { paddingBottom: bottomInset + 12 }]}>
      {saved ? (
        <View style={[styles.savedBar, styles.button]}>
          <GreenTickWithCircleIcon />
          <Text style={styles.savedText}>{label}</Text>
        </View>
      ) : (
        <PrimaryButton
          text={label}
          onPress={onPress}
          disabled={disabled || loading}
          isLoading={loading}
          style={[
            styles.button,
            disabled && !loading && styles.buttonDisabled,
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    backgroundColor: Colors.light.blackBackground,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  button: {
    width: "82%",
    alignSelf: "center",
  },
  savedBar: {
    minHeight: ms(40),
    borderRadius: ms(6),
    paddingVertical: ms(5),
    paddingHorizontal: ms(8),
    backgroundColor: Colors.light.greybuttonBackground,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: ms(8),
  },
  savedText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: ms(16),
    letterSpacing: 0.1,
    textTransform: "uppercase",
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});

export const JournalSaveButton = memo(JournalSaveButtonComponent);
