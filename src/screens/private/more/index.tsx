import React from "react";
import { View, FlatList, Text } from "react-native";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { useRouter } from "expo-router";
import MoreCarousel from "./components/MoreCarousel";
import MoreSectionHeader from "./components/MoreSectionHeader";
import SecondaryButton from "@/components/atoms/Secondary-button";
import { Colors } from "@/constants/theme";
import { moreScreenStyles as styles } from "./style";
import { useAuth } from "@/provider/useAuth";
import {
  ReferFriendTabIcon,
  RedeemGiftIcon,
  ProfileInformationIcon,
  FilterIcon,
  HelpingIcon,
  GiftIcon,
  SettingIcon,
  PrivacyIcon,
  ServiceIcon,
  GettingStarted,
  AboutIcon,
} from "@/assets/icons";
import MoreActionButton from "@/components/atoms/MoreActionButton";
import { useLogout } from "@/src/api/mutations/useLogout";
import PrimaryButton from "@/components/atoms/Primary-button";
import { TopSpace } from "@/components/atoms/TopSpace";

export default function MoreScreen() {
  const router = useRouter();
  const { mutateAsync: logoutMutation, isPending: loggingOut } = useLogout();
  const { signOut } = useAuth();
  console.log("is logging out", loggingOut);
  const handleLogout = async () => {
    try {
      await logoutMutation();
    } catch {
      // Still clear local session if the API call fails
    } finally {
      await signOut();
      router.replace("/(auth)/login");
    }
  };

  const handleReferFriend = () => {
    router.push("/(private)/friendreferal");
  };

  const handleGiftNewMember = () => {
    router.push("/(private)/giftnewmember");
  };

  const handleGiftCurrentMember = () => {
    router.push("/(private)/giftcurrentmember");
  };

  const handleMyAccount = () => {
    router.push("/(private)/myaccount");
  };

  const handleAppSettings = () => {
    router.push("/(private)/appsetting");
  };

  const handlePrivacySettings = () => {
    router.push("/(private)/privacysetting");
  };

  const handleMembershipServices = () => {
    router.push("/(private)/helpcentre");
  };

  const handleAbout = () => {
    router.push("/(private)/about");
  };

  const handleTutorial = () => {
    router.push("/(private)/tutorials");
  };

  const DATA = [
    { type: "section", key: "s_refer", title: "REFER & EARN" },
    {
      type: "item",
      key: "refer_friend",
      title: "REFER A FRIEND",
      description: "Get one month free for each friend you refer",
      icon: (
        <ReferFriendTabIcon size={24} color={Colors.light.subtext} />
      ),
      isHighlighted: true,
      onPress: handleReferFriend,
    },
    { type: "section", key: "s_gift", title: "GIFT & INSPIRE" },
    {
      type: "item",
      key: "gift_new",
      title: "GIFT A NEW MEMBER",
      description: "Gift a new member and get 1-month free",
      icon: <GiftIcon size={24} Color={Colors.light.subtext} />,
      iconStyle: { transform: [{ translateY: -2 }] },
      onPress: handleGiftNewMember,
    },
    {
      type: "item",
      key: "gift_current",
      title: "GIFT A CURRENT MEMBER",
      description: "Gift a current member an extension",
      icon: <RedeemGiftIcon size={24} color={Colors.light.subtext} />,
      iconStyle: { transform: [{ translateY: -2 }] },
      onPress: handleGiftCurrentMember,
    },
    { type: "section", key: "s_account", title: "ACCOUNT & SETTINGS" },
    {
      type: "item",
      key: "my_account",
      title: "MY ACCOUNT",
      icon: <ProfileInformationIcon size={24} Color={Colors.light.subtext} />,
      onPress: handleMyAccount,
    },
    {
      type: "item",
      key: "app_settings",
      title: "APP SETTINGS",
      icon: <SettingIcon size={24} Color={Colors.light.subtext} />,
      onPress: handleAppSettings,
    },
    {
      type: "item",
      key: "privacy_settings",
      title: "PRIVACY SETTINGS",
      icon: <PrivacyIcon size={24} Color={Colors.light.subtext} />,
      onPress: handlePrivacySettings,
    },
    { type: "section", key: "s_support", title: "SUPPORT" },
    {
      type: "item",
      key: "membership_services",
      title: "MEMBERSHIP SERVICES",
      description: "Get help or ask a question",
      icon: <ServiceIcon size={24} />,
      onPress: handleMembershipServices,
    },
    {
      type: "item",
      key: "tutorial",
      title: "GETTING STARTED",
      icon: <GettingStarted width={22} height={22} />,
      onPress: handleTutorial,
    },
    {
      type: "item",
      key: "about",
      title: "ABOUT",
      icon: <AboutIcon size={24} />,
      onPress: handleAbout,
    },
  ];

  const renderItem = ({ item }: { item: any }) => {
    if (item.type === "section")
      return <MoreSectionHeader title={item.title} />;
    return (
      <MoreActionButton
        title={item.title}
        description={item.description}
        icon={item.icon}
        iconStyle={item.iconStyle}
        isHighlighted={item.isHighlighted}
        style={[
          ["refer_friend", "gift_new", "my_account"].includes(item.key)
            ? styles.sectionItemOffset
            : undefined,
          [
            "my_account",
            "app_settings",
            "privacy_settings",
            "gift_new",
            "membership_services",
            "tutorial",
            "about",
          ].includes(item.key)
            ? styles.lowerSectionItemGap
            : undefined,
        ]}
        onPress={item.onPress}
      />
    );
  };

  const ListFooter = () => (
    <View style={styles.logoutContainer}>
      <SecondaryButton
        text="LOGOUT"
        onPress={handleLogout}
        variant="green"
        style={styles.logoutButton}
        disabled={loggingOut}
        isLoading={loggingOut}
      />
      <Text style={styles.versionText}>APP VERSION: 1.2.197 (BUILD 1938)</Text>
    </View>
  );

  return (
    <BlackScreenWrapper edges={["top"]}>
      <FlatList
        data={DATA}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        ListHeaderComponent={<MoreCarousel />}
        ListFooterComponent={<ListFooter />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        style={styles.container}
      />
    </BlackScreenWrapper>
  );
}
