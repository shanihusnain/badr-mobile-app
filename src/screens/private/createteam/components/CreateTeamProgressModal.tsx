import { fonts } from "@/assets/fonts";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { Colors } from "@/constants/theme";
import { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, useWindowDimensions, View } from "react-native";

type CreateTeamProgressModalProps = {
  status:
    | "creating"
    | "created"
    | "saving"
    | "saved"
    | "joining"
    | "joined";
};

export function CreateTeamProgressModal({ status }: CreateTeamProgressModalProps) {
  const { width } = useWindowDimensions();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (
      status !== "creating" &&
      status !== "saving" &&
      status !== "joining"
    )
      return;
    const interval = setInterval(() => {
      setProgress((current) => Math.min(current + 1, 90));
    }, 30);
    return () => clearInterval(interval);
  }, [status]);

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <TaperedCircleBorder
          percentage={`${status === "created" || status === "saved" || status === "joined" ? 100 : progress}%`}
          borderColor={Colors.light.dullWhiteOpacity}
          size={Math.min(width * 0.58, 210)}
          variant="illuminated"
          glowColorOverride={Colors.light.golden}
        >
          <Text style={styles.label}>
            {status.toUpperCase()}
          </Text>
        </TaperedCircleBorder>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.92)",
  },
  label: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: 16,
    fontWeight: "600",
  },
});
