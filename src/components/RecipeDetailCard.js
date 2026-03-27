import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";

export default function RecipeDetailCard({ recipe }) {
  return (
    <View style={styles.recipeCard}>
      <Text style={styles.recipeTitle}>{recipe.name}</Text>
      {recipe.description ? (
        <Text style={styles.description}>{recipe.description}</Text>
      ) : null}
      <View style={styles.infoRow}>
        <Ionicons name="time-outline" size={16} color={theme.colors.secondary} />
        <Text style={styles.value}> {recipe.time}</Text>
      </View>
      <Text style={styles.section}>🥕 Ingredients</Text>
      {recipe.ingredients.map((i, index) => (
        <Text key={index} style={styles.listItem}>
          <Text style={{ color: theme.colors.secondary }}>• </Text>
          <Text style={{ fontWeight: theme.typography.fontWeights.bold }}>{i.name}</Text>
          <Text> — {i.quantity}</Text>
        </Text>
      ))}
      <Text style={styles.section}>👩‍🍳 Steps</Text>
      {recipe.steps.map((s, index) => (
        <Text key={index} style={styles.listItem}>
          <Text
            style={{
              fontWeight: theme.typography.fontWeights.bold,
              color: theme.colors.primary,
            }}
          >
            {index + 1}.{" "}
          </Text>
          <Text>{s}</Text>
        </Text>
      ))}
      {recipe.tags?.length > 0 && (
        <>
          <Text style={styles.section}>🏷 Tags</Text>
          <View style={styles.tagContainer}>
            {recipe.tags.map((tag, idx) => (
              <Text key={idx} style={styles.tag}>
                {tag}
              </Text>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  recipeCard: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderLeftWidth: 5,
    borderLeftColor: theme.colors.secondary,
  },
  recipeTitle: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
  },
  description: {
    fontStyle: "italic",
    fontSize: theme.typography.fontSizes.md,
    marginBottom: theme.spacing.md,
    color: theme.colors.text.primary,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing.xs,
  },
  section: {
    fontSize: theme.typography.fontSizes.lg,
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeights.bold,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 2,
  },
  value: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeights.medium,
    marginLeft: theme.spacing.xs,
  },
  listItem: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    marginVertical: 3,
    lineHeight: 22,
    paddingLeft: 5,
  },
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: theme.spacing.sm,
  },
  tag: {
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.lg,
    marginRight: 6,
    marginBottom: 6,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.medium,
    borderWidth: 1,
    borderColor: theme.colors.primary + "30",
  },
});
