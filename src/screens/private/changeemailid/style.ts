import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { getFigmaForcedSmallCapsTextStyle } from "@/src/utils/figmaTypography";
import { ms } from "@/src/utils/responsive";

export const changeEmailStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.blackBackground,
    },
    container: {
        flex: 1,
        //paddingHorizontal: 24,
        marginTop: ms(-14),
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 48,
        marginBottom: 40,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.light.greybuttonversion,
        justifyContent: "center",
        alignItems: "center",
    },
    headerTitleContainer: {
        position: "absolute",
        left: 0,
        right: 0,
        alignItems: "center",
    },
    headerTitle: {
        color: Colors.light.white,
        fontFamily: fonts.primary.semiBold,
        fontSize: 16,
        textTransform: "uppercase",
        //letterSpacing: 1,
    },
    sectionTitle: {
        ...getFigmaForcedSmallCapsTextStyle({
            fontSize: ms(16),
        }),
        color: Colors.light.white,
        marginBottom: 15,
    },
    description: {
        color: Colors.light.white,
        opacity: 0.8,
        fontFamily: fonts.primary.regular,
        fontSize: 14,
        lineHeight: 18,
        marginBottom: 17,
    },
    descriptionBold: {
        color: Colors.light.white,
        opacity: 0.8,
        fontFamily: fonts.primary.bold,
    },
    inputBox: {
        backgroundColor: Colors.light.calendarBg,
        borderRadius: 8,
        height: 48,
        paddingHorizontal: 16,
        color: Colors.light.white,
        fontFamily: fonts.primary.regular,
        fontSize: 14,
    },
    bottomSection: {
        marginTop: "auto",
        paddingBottom: 32,
    },
    saveButton: {
        width: "95%",
        alignSelf: "center",
    },
});
