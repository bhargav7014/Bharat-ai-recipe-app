import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";
import { getRecipeImage } from "../utils/recipeImages";

export default function RecipeDetailCard({ recipe, onOpenDetails }) {
  if (!recipe) return null;

  const imageUrl = getRecipeImage(recipe);

  return (
    <View style={styles.recipeCard}>
      {/* Visual Header Image */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        <View style={styles.aiBadge}>
          <Text style={styles.aiBadgeText}>✨ AI Crafted Recipe</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.recipeTitle}>{recipe.name}</Text>

        {recipe.description ? (
          <Text style={styles.description}>{recipe.description}</Text>
        ) : null}

        {/* Quick meta badges */}
        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.metaText}>{recipe.time || "25 mins"}</Text>
          </View>
          <View style={styles.metaPill}>
            <Ionicons name="flame-outline" size={14} color={theme.colors.accentDark} />
            <Text style={styles.metaText}>{recipe.difficulty || "Medium"}</Text>
          </View>
          {recipe.cuisine ? (
            <View style={styles.metaPill}>
              <Text style={styles.metaText}>{recipe.cuisine}</Text>
            </View>
          ) : null}
        </View>

        {/* Ingredients */}
        <View style={styles.sectionHeader}>
          <Ionicons name="nutrition-outline" size={16} color={theme.colors.secondary} />
          <Text style={styles.sectionTitle}>Ingredients</Text>
        </View>

        <View style={styles.ingredientsBox}>
          {(recipe.ingredients || []).map((i, index) => (
            <View key={index} style={styles.ingredientItem}>
              <View style={styles.dot} />
              <Text style={styles.ingredientText}>
                <Text style={styles.boldIngredient}>{i.quantity ? `${i.quantity} ` : ""}</Text>
                {i.name}
              </Text>
            </View>
          ))}
        </View>

        {/* Steps */}
        <View style={styles.sectionHeader}>
          <Ionicons name="restaurant-outline" size={16} color={theme.colors.primary} />
          <Text style={styles.sectionTitle}>Preparation Steps</Text>
        </View>

        <View style={styles.stepsBox}>
          {(recipe.steps || []).map((s, index) => (
            <View key={index} style={styles.stepItem}>
              <View style={styles.stepNumberBadge}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{s}</Text>
            </View>
          ))}
        </View>

        {/* Tags */}
        {recipe.tags?.length > 0 && (
          <View style={styles.tagContainer}>
            {recipe.tags.map((tag, idx) => (
              <View key={idx} style={styles.tagBadge}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Optional Action Button if onOpenDetails is provided */}
        {onOpenDetails && (
          <TouchableOpacity style={styles.viewFullBtn} onPress={onOpenDetails}>
            <Text style={styles.viewFullText}>View Full Screen & Cook</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  recipeCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginVertical: theme.spacing.sm,
    ...theme.shadows.card,
  },
  imageContainer: {
    width: "100%",
    height: 160,
    position: "relative",
    backgroundColor: theme.colors.surfaceMuted,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  aiBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(31, 33, 30, 0.8)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  aiBadgeText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  content: {
    padding: theme.spacing.md,
  },
  recipeTitle: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    marginBottom: 4,
  },
  description: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    fontStyle: "italic",
    marginBottom: theme.spacing.sm,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: theme.spacing.md,
    marginTop: 2,
  },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    marginRight: 8,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeights.medium,
    marginLeft: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: theme.spacing.sm,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeights.bold,
    marginLeft: 6,
  },
  ingredientsBox: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.lg,
    padding: 10,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  ingredientItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: theme.colors.secondary,
    marginRight: 8,
  },
  ingredientText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.primary,
    flex: 1,
  },
  boldIngredient: {
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  stepsBox: {
    marginBottom: theme.spacing.sm,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    marginTop: 2,
  },
  stepNumberText: {
    fontSize: 10,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  stepText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.primary,
    flex: 1,
    lineHeight: 20,
  },
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 6,
  },
  tagBadge: {
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
    marginRight: 6,
    marginBottom: 6,
  },
  tagText: {
    color: theme.colors.primaryDark,
    fontSize: 11,
    fontWeight: theme.typography.fontWeights.medium,
  },
  viewFullBtn: {
    backgroundColor: theme.colors.primary,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: theme.borderRadius.lg,
    marginTop: theme.spacing.md,
  },
  viewFullText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
  },
});
