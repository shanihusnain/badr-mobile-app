import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";

export const hideMetricsStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.blackBackground,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 24,
        marginTop: 48,
        marginBottom: 32,
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.light.greybuttonBackground,
        justifyContent: "center",
        alignItems: "center",
    },
    headerTitleContainer: {
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        justifyContent: "center",
        alignItems: "center",
    },
    headerTitle: {
        color: Colors.light.white,
        fontFamily: fonts.primary.semiBold,
        fontSize: 14,
        textTransform: "uppercase",
    },
    content: {
        flex: 1,
        //paddingHorizontal: 24,
        paddingTop: ms(8),
    },
    settingBlock: {
        marginBottom: 28,
    },
    settingRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
    },
    settingTitle: {
        ...getFigmaForcedSmallCapsTextStyle({
            fontSize: ms(16),
        }),
        color: Colors.light.white,
        flex: 1,
        marginRight: ms(16),
    },
    settingDescription: {
        color: Colors.light.white,
        fontFamily: fonts.primary.regular,
        opacity: 0.8,
        fontSize: 14,
        lineHeight: 20,
    },

});
