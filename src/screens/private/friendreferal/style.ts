import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";

export const friendReferralStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.blackBackground, // Dark background as requested instead of image
    },
    fullScreen: {
        flex: 1,
    },
    container: {
        flex: 1,
        paddingHorizontal: 16,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 48,
        marginBottom: 40,
    },

    headerTitle: {
        flex: 1,
        textAlign: "center",
        color: Colors.light.white,
        fontFamily: fonts.primary.semiBold,
        fontSize: 14,
        textTransform: "uppercase",
        marginRight: 40, // offset for absolute centering since back button is on left
    },
    contentContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingBottom: 60, // visual adjustment for center alignment
    },
    iconContainer: {
        top: 6,
        marginBottom: 24,
    },
    title: {
        ...getFigmaForcedSmallCapsTextStyle({
            fontSize: 24,
            lineHeight: 28,
        }),
        color: Colors.light.white,
        marginBottom: 16,
        textAlign: "center",

    },
    description: {
        ...getFigmaForcedSmallCapsTextStyle({
            fontSize: 14,
            lineHeight: 14,
        }),
        color: Colors.light.white,
        textAlign: "center",
        paddingHorizontal: 16,
    },
    buttonContainer: {
        marginTop: 32,
        width: "100%",
        alignItems: "center",
    },
    shareButton: {
        width: "88%",
    },
});
