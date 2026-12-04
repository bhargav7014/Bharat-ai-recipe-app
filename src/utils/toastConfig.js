import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";

const CustomToast = ({ icon, iconColor, accentColor, text1, text2 }) => (
  <View style={[styles.toastCard, { borderLeftColor: accentColor }]}>
    <View style={[styles.iconWrap, { backgroundColor: `${accentColor}18` }]}>
      <Ionicons name={icon} size={20} color={iconColor} />
    </View>
    <View style={styles.textWrap}>
      {text1 ? <Text style={styles.title}>{text1}</Text> : null}
      {text2 ? (
        <Text style={styles.message} numberOfLines={2}>
          {text2}
        </Text>
      ) : null}
    </View>
  </View>
);

export const toastConfig = {
  success: ({ text1, text2 }) => (
    <CustomToast
      icon="checkmark-circle"
      iconColor={theme.colors.secondary}
      accentColor={theme.colors.secondary}
      text1={text1}
      text2={text2}
    />
  ),
  error: ({ text1, text2 }) => (
    <CustomToast
      icon="alert-circle"
      iconColor={theme.colors.error}
      accentColor={theme.colors.error}
      text1={text1}
      text2={text2}
    />
  ),
  info: ({ text1, text2 }) => (
    <CustomToast
      icon="sparkles"
      iconColor={theme.colors.primary}
      accentColor={theme.colors.primary}
      text1={text1}
      text2={text2}
    />
  ),
};

const styles = StyleSheet.create({
  toastCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "90%",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 4,
    ...theme.shadows.floating,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.text.primary,
  },
  message: {
    fontSize: 12,
    color: theme.colors.text.secondary,
    marginTop: 2,
    fontWeight: "500",
  },
});
