import React from "react";
import { StyleSheet, View } from "react-native";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { styles } from "./DailyProgressLogging.styles";

/**
 * Same box as an in-place Quran FlowCard, shown while the flow's first
 * logging-state response is on its way, so the card never blanks out.
 */
export function QuranFlowLoadingCard() {
  return (
    <View style={styles.flowCardLayer}>
      <View
        style={[styles.flowCard, styles.inPlaceFlowCard, local.center]}
        accessibilityRole="progressbar"
        accessibilityState={{ busy: true }}
      >
        <LoadingComponent size="medium" style={local.spinner} />
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  /** Override LoadingComponent's flex:1 so it centers in the card. */
  spinner: { flex: 0, alignSelf: "center" },
});
