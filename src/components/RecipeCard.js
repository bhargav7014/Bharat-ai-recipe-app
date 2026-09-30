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

export default function RecipeCard({ item, onPress, isFavorite, onToggleFavorite }) {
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

    // Micro-animation for heart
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
  const difficulty = item.difficulty || "Medium";

  // Difficulty badge styling
  const getDifficultyColor = (diff) => {
    const d = (diff || "").toLowerCase();
    if (d.includes("easy")) return { bg: theme.colors.secondaryLight, text: theme.colors.secondary };
    if (d.includes("hard")) return { bg: "#FEE2E2", text: theme.colors.error };
    return { bg: theme.colors.accentLight, text: theme.colors.accentDark };
  };

  const diffStyle = getDifficultyColor(difficulty);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
        accessibilityLabel={`View details for ${item.name}`}
      >
        {/* Image Container with Badges */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />

          {/* AI Badge if AI generated */}
          {isAI ? (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>✨ AI</Text>
            </View>
          ) : null}

          {/* Cuisine / Category Pill on Image */}
          {item.cuisine ? (
            <View style={styles.cuisineBadge}>
              <Text style={styles.cuisineBadgeText}>{item.cuisine}</Text>
            </View>
          ) : null}

          {/* Favorite Button */}
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={handleFavoritePress}
            activeOpacity={0.8}
            accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Animated.View style={{ transform: [{ scale: heartScale }] }}>
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={20}
                color={isFavorite ? theme.colors.heart : theme.colors.text.primary}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Content Section */}
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {item.name}
          </Text>

          {item.region ? (
            <Text style={styles.regionText} numberOfLines={1}>
              {item.region} {item.cuisine && item.region !== item.cuisine ? `• ${item.cuisine}` : ""}
            </Text>
          ) : null}

          {/* Metadata Row */}
          <View style={styles.metadataRow}>
            {/* Time Badge */}
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.metaText}>{item.time || "25 mins"}</Text>
            </View>

            {/* Difficulty Badge */}
            <View style={[styles.difficultyChip, { backgroundColor: diffStyle.bg }]}>
              <Text style={[styles.difficultyText, { color: diffStyle.text }]}>
                {difficulty}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.sm,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  imageContainer: {
    width: "100%",
    height: 170,
    position: "relative",
    backgroundColor: theme.colors.surfaceMuted,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  aiBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "rgba(31, 33, 30, 0.75)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  aiBadgeText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    letterSpacing: 0.3,
  },
  cuisineBadge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.subtle,
  },
  cuisineBadgeText: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  favoriteButton: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.card,
  },
  content: {
    padding: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  regionText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.sm,
  },
  metadataRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    marginLeft: 5,
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.medium,
    color: theme.colors.text.secondary,
  },
  difficultyChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
  },
  difficultyText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
  },
});