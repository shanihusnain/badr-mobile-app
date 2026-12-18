import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { Colors } from "@/constants/theme";
import { privacySettingStyles as styles } from "./style";
import { SwitchButton } from "@/components/atoms/SwitchButton";
import SecondaryButton from "@/components/atoms/Secondary-button";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { useSettingsBoolean } from "@/src/hooks/useSettingsBoolean";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import WarningModal from "@/components/atoms/WarningModal";

export default function PrivacySettingScreen() {
  const { value: receiveTeamInvitation, toggle: toggleReceiveTeamInvitation } =
    useSettingsBoolean("receiveTeamInvitation", true);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);

  const handleDeleteAccount = () => {
    setShowDeactivateModal(true);
  };

  return (
    <BlackScreenWrapper>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>
            {prepareFigmaForcedSmallCapsText("CONNECT")}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        <View style={styles.settingBlock}>
          <View style={styles.settingRow}>
            <Text style={styles.settingTitle}>
              {prepareFigmaForcedSmallCapsText("RECEIVE TEAM INVITATION")}
            </Text>
            <SwitchButton
              value={receiveTeamInvitation}
              onPress={toggleReceiveTeamInvitation}
              trackColors={{
                off: Colors.light.subtext,
                on: Colors.light.green,
              }}
              size="small"
            />
          </View>
          <Text style={styles.settingDescription}>
            Allow other members to invite you to teams.
          </Text>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>
            {prepareFigmaForcedSmallCapsText("DEACTIVATION")}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        <View style={styles.deleteButtonContainer}>
          <SecondaryButton
            text="DEACTIVATE YOUR BADR ACCOUNT"
            onPress={handleDeleteAccount}
            variant="green"
          />
        </View>
      </ScrollView>

      <WarningModal
        visible={showDeactivateModal}
        title="DEACTIVATE YOUR ACCOUNT?"
        message={
          "Your account will be deactivated. You can restore your data anytime by signing in again with the same email."
        }
        primaryButtonText="Deactivate Account"
        secondaryButtonText="Cancel"
        containerStyle={styles.deactivateModal}
        primaryButtonSize="default"
        buttonContainerStyle={styles.deactivateModalButtons}
        onPrimaryPress={() => setShowDeactivateModal(false)}
        onSecondaryPress={() => setShowDeactivateModal(false)}
        onBackdropPress={() => setShowDeactivateModal(false)}
      />
    </BlackScreenWrapper>
  );
}
