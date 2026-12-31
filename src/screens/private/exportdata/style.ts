import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";

export const exportDataStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.blackBackground,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 24,
        marginTop: 38,
        marginBottom: 32,
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.light.greybuttonBackground,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1,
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
        letterSpacing: 1,
        textTransform: "uppercase",
    },
    content: {
        flex: 1,
       // paddingHorizontal: 24,
       marginTop: -14,
    },
    descriptionText: {
        color: Colors.light.white,
        opacity: 0.8,
        fontFamily: fonts.primary.regular,
        fontSize: 14,
        lineHeight: 19,
        marginBottom: 16,
    },
    exportInfoText: {
        marginTop: -10,
    },
    emailText: {
        color: Colors.light.green,
    },
    linkRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 40,
    },
    linkText: {
        ...getFigmaForcedSmallCapsTextStyle({
            fontSize: ms(14),
            lineHeight: ms(18),
        }),
        color: Colors.light.white,
        marginRight: ms(4),
    },
    bottomContainer: {
       // paddingHorizontal: 24,
        paddingBottom: 40,
        paddingTop: 16,
    },
    createExportButton: {
        width: "95%",
    },
});
