import { StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";

export const changePasswordStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.blackBackground,
    },
    container: {
        flex: 1,
        //paddingHorizontal: 24,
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
        fontSize: 14,
        textTransform: "uppercase",
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        color: Colors.light.grey,
        fontFamily: fonts.primary.regular,
        fontSize: 12,
        lineHeight: 14,
        marginBottom: 2,
    },
    inputBox: {
        backgroundColor: Colors.light.ibadahProgressCardBg,
        borderRadius: 8,
        height: 48,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
    },
    inputText: {
        flex: 1,
        color: Colors.light.white,
        fontFamily: fonts.primary.regular,
        fontSize: 14,
    },
    eyeButton: {
        padding: 4,
    },
    bottomSection: {
        marginTop: "auto",
        paddingBottom: 32,
    },
});
