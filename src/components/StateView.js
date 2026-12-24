import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";

/**
 * Shared loading / empty / error card using theme tokens.
 */
export function StateView({
  mode = "empty", // "loading" | "empty" | "error"
  icon = "restaurant-outline",
  title,
  message,
  actionLabel,
  onAction,
}) {
  const isError = mode === "error";
  const isLoading = mode === "loading";

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View
        style={[
          styles.iconCircle,
          isError && { backgroundColor: theme.colors.errorBg, borderColor: theme.colors.errorBorder },
        ]}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <Ionicons
            name={isError ? "alert-circle-outline" : icon}
            size={36}
            color={isError ? theme.colors.error : theme.colors.primary}
          />
        )}
      </View>

      {!!title && <Text style={styles.title}>{title}</Text>}
      {!!message && <Text style={styles.message}>{message}</Text>}

      {!!actionLabel && typeof onAction === "function" && (
        <TouchableOpacity
          style={[styles.actionBtn, isError && styles.actionBtnError]}
          onPress={onAction}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={styles.actionBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

/**
 * Compact inline banner so cached/offline recipes remain visible.
 */
export function ErrorBanner({ message, onRetry, retryLabel = "Retry" }) {
  if (!message) return null;

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <View style={styles.bannerLeft}>
        <Ionicons name="cloud-offline-outline" size={18} color={theme.colors.error} />
        <Text style={styles.bannerText}>{message}</Text>
      </View>
      {typeof onRetry === "function" && (
        <TouchableOpacity
          style={styles.bannerBtn}
          onPress={onRetry}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
        >
          <Text style={styles.bannerBtnText}>{retryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    textAlign: "center",
    marginBottom: theme.spacing.xs,
    lineHeight: Math.round(theme.typography.fontSizes.lg * 1.4),
  },
  message: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    textAlign: "center",
    lineHeight: Math.round(theme.typography.fontSizes.sm * 1.65),
    marginBottom: theme.spacing.md,
    maxWidth: 320,
  },
  actionBtn: {
    minHeight: 44,
    minWidth: 120,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnError: {
    backgroundColor: theme.colors.error,
  },
  actionBtnText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.errorBg,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
  },
  bannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 180,
    gap: theme.spacing.sm,
  },
  bannerText: {
    flex: 1,
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.primary,
    lineHeight: Math.round(theme.typography.fontSizes.xs * 1.65),
  },
  bannerBtn: {
    minHeight: 44,
    minWidth: 64,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerBtnText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.error,
  },
});
