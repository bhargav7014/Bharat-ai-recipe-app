import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";

// This component now needs two new props:
// 1. isFavorite: boolean to determine the icon state.
// 2. onToggleFavorite: function to call when the heart is pressed.
export default function RecipeCard({ item, onPress, isFavorite, onToggleFavorite }) {

  // New handler to stop propagation
  const handleFavoritePress = (e) => {
    // 1. Stop the main card's onPress event from firing (prevents navigation)
    e.stopPropagation();
    // 2. Execute the toggle logic
    onToggleFavorite(item.id);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      // Added accessibility label for the main card action
      accessibilityLabel={`View details for ${item.name}`}
    >

      {/* 💖 Favorite Button */}
      <TouchableOpacity
        style={styles.favoriteButton}
        onPress={handleFavoritePress} // Using the new handler
        // Added accessibility label for the favorite action
        accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"}
      >
        <Ionicons
          name={isFavorite ? "heart" : "heart-outline"}
          size={24}
          color={isFavorite ? theme.colors.heart : theme.colors.text.muted}
        />
      </TouchableOpacity>

      <View>
        <Text style={styles.title}>{item.name}</Text>

        {/* Cuisine & Region Row */}
        <View style={styles.infoRow}>
          <Text style={styles.subtitle}>{item.cuisine}</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.subtitle}>{item.region}</Text>
        </View>

        {/* Time Badge */}
        <View style={styles.timeBadge}>
          <Ionicons name="time-outline" size={16} color={theme.colors.secondary} />
          <Text style={styles.timeText}>{item.time}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// --- UPDATED STYLES ---
const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.xl,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.sm,
    ...theme.shadows.card,
    borderLeftWidth: 5,
    borderLeftColor: theme.colors.primary,
  },
  favoriteButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 10,
    padding: 5,
  },
  title: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
    marginRight: 40,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 15,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeights.medium,
  },
  dot: {
    fontSize: theme.typography.fontSizes.lg,
    color: theme.colors.text.secondary,
    marginHorizontal: theme.spacing.sm,
    marginTop: -4,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.secondary + '1A',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: theme.borderRadius.md,
    marginTop: 5,
  },
  timeText: {
    marginLeft: 6,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.secondary,
    fontSize: theme.typography.fontSizes.sm,
  },
});