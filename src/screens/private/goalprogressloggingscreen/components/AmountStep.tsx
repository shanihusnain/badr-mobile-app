import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";

type Props = {
  amount: string;
  setAmount: (value: string) => void;
  /** Backend ISO currency code from the goal frame (`AED`, `USD`, …). */
  currencySymbol?: string;
};

export function AmountStep({
  amount,
  setAmount,
  currencySymbol = "USD",
}: Props) {
  const handleChange = (text: string) => {
    // Only allow numbers
    const formatted = text.replace(/[^0-9]/g, "");
    setAmount(formatted);
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <Text style={styles.currencySymbol}>{currencySymbol === "USD" ? "$" : currencySymbol} </Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={handleChange}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="rgba(255,255,255,0.6)"
          selectionColor={Colors.light.white}
          maxLength={6}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Colors.light.dullWhiteOpacity,
    borderRadius: ms(6),
    paddingHorizontal: ms(16),
    paddingVertical: ms(4),
    minWidth: ms(70),
    height: ms(34),
    justifyContent: "center",
  },
  currencySymbol: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(16),
  },
  input: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(16),
    minWidth: ms(40),
    textAlign: "center",
    padding: 0,
  },
});
