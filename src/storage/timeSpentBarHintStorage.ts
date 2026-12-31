import AsyncStorage from "@react-native-async-storage/async-storage";

const TIME_SPENT_BAR_HINT_SEEN_KEY = "@badr/time_spent_bar_hint_seen";

/** True once the user has tapped a Time Spent bar or pressed "Got it". */
export async function getTimeSpentBarHintSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(TIME_SPENT_BAR_HINT_SEEN_KEY)) === "1";
  } catch {
    return false;
  }
}

export async function setTimeSpentBarHintSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(TIME_SPENT_BAR_HINT_SEEN_KEY, "1");
  } catch {
    // Non-critical: hint just shows again next time.
  }
}
