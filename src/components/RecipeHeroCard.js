import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";
import { getRecipeImage } from "../utils/recipeImages";

export default function RecipeHeroCard({ item, onPress, isFavorite, onToggleFavorite }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartScale = useRef(new Animated.Value(1)).current;

  if (!item) return null;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 20,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
    }).start();
  };

  const handleFavoritePress = (e) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }

    Animated.sequence([
      Animated.timing(heartScale, {
        toValue: 1.35,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(heartScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    const recipeId = item._id || item.id;
    if (onToggleFavorite) {
      onToggleFavorite(recipeId);
    }
  };

  const imageUrl = getRecipeImage(item);
  const isAI = item.isAI || item.is_ai;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.heroCard}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.92}
        accessibilityLabel={`Featured Recipe: ${item.name}`}
      >
        <Image
          source={{ uri: imageUrl }}
          style={styles.heroImage}
          resizeMode="cover"
        />

        {/* Gradient Scrim / Dark overlay for high contrast readability */}
        <View style={styles.overlay} />

        {/* Top Badges */}
        <View style={styles.topRow}>
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredBadgeText}>
              {isAI ? "✨ AI CREATION" : "🌟 TODAY'S FEATURE"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={handleFavoritePress}
            activeOpacity={0.8}
            accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Animated.View style={{ transform: [{ scale: heartScale }] }}>
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={22}
                color={isFavorite ? theme.colors.heart : "#FFFFFF"}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Bottom Details */}
        <View style={styles.bottomContent}>
          <View style={styles.pillRow}>
            {item.cuisine ? (
              <View style={styles.infoPill}>
                <Text style={styles.infoPillText}>{item.cuisine}</Text>
              </View>
            ) : null}
            <View style={styles.infoPill}>
              <Ionicons name="time-outline" size={13} color="#FFFFFF" />
              <Text style={[styles.infoPillText, { marginLeft: 4 }]}>
                {item.time || "30 mins"}
              </Text>
            </View>
            <View style={styles.infoPill}>
              <Text style={styles.infoPillText}>{item.difficulty || "Medium"}</Text>
            </View>
          </View>

          <Text style={styles.heroTitle} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.actionRow}>
            <Text style={styles.actionPrompt}>Cook this today</Text>
            <View style={styles.arrowCircle}>
              <Ionicons name="arrow-forward" size={16} color={theme.colors.primary} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    height: 240,
    borderRadius: theme.borderRadius.xxl,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
    overflow: "hidden",
    position: "relative",
    backgroundColor: theme.colors.surfaceMuted,
    ...theme.shadows.floating,
  },
  heroImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 14, 11, 0.45)",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing.md,
    zIndex: 2,
  },
  featuredBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.subtle,
  },
  featuredBadgeText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.heavy,
    letterSpacing: 0.6,
  },
  favoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  bottomContent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: theme.spacing.md,
    zIndex: 2,
  },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  infoPillText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.medium,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    lineHeight: 28,
    letterSpacing: -0.3,
    textShadowColor: "rgba(0, 0, 0, 0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  actionPrompt: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    marginRight: 8,
  },
  arrowCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
});
