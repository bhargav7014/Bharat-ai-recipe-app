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

export default function RecipeCompactCard({ item, onPress, isFavorite, onToggleFavorite, showAIBadge = false }) {
  const heartScale = useRef(new Animated.Value(1)).current;

  if (!item) return null;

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
  const isAI = item.isAI || item.is_ai || showAIBadge;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityLabel={`View details for ${item.name}`}
    >
      <Image
        source={{ uri: imageUrl }}
        style={styles.thumbnail}
        resizeMode="cover"
      />

      <View style={styles.info}>
        <View style={styles.topRow}>
          {isAI ? (
            <View style={styles.aiTag}>
              <Text style={styles.aiTagText}>✨ AI Pick</Text>
            </View>
          ) : (
            <Text style={styles.cuisineText} numberOfLines={1}>
              {item.cuisine || item.region || "Indian"}
            </Text>
          )}

          <TouchableOpacity
            onPress={handleFavoritePress}
            style={styles.heartBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Animated.View style={{ transform: [{ scale: heartScale }] }}>
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={18}
                color={isFavorite ? theme.colors.heart : theme.colors.text.muted}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {item.name}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.metaText}>{item.time || "25 mins"}</Text>
          </View>

          <Text style={styles.dot}>•</Text>

          <Text style={styles.diffText}>{item.difficulty || "Easy"}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    marginHorizontal: theme.spacing.md,
    marginVertical: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    ...theme.shadows.subtle,
  },
  thumbnail: {
    width: 76,
    height: 76,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceMuted,
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cuisineText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeights.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  aiTag: {
    backgroundColor: theme.colors.aiLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.aiBorder,
  },
  aiTagText: {
    color: theme.colors.ai,
    fontSize: 10,
    fontWeight: theme.typography.fontWeights.bold,
  },
  heartBtn: {
    padding: 2,
  },
  title: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginLeft: 4,
    fontWeight: theme.typography.fontWeights.medium,
  },
  dot: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginHorizontal: 6,
  },
  diffText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeights.medium,
  },
});
