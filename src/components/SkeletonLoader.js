import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet, Dimensions } from "react-native";
import { theme } from "../theme/theme";

const { width } = Dimensions.get("window");

function ShimmerBox({ style }) {
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.85,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return <Animated.View style={[styles.shimmerBase, style, { opacity: pulse }]} />;
}

export function RecipeCardSkeleton() {
  return (
    <View style={styles.card}>
      <ShimmerBox style={styles.cardImage} />
      <View style={styles.cardContent}>
        <ShimmerBox style={{ width: "68%", height: 18, borderRadius: 6 }} />
        <ShimmerBox style={{ width: "42%", height: 13, borderRadius: 6, marginTop: 8 }} />
        <View style={styles.metaRow}>
          <ShimmerBox style={{ width: 70, height: 22, borderRadius: 12 }} />
          <ShimmerBox style={{ width: 64, height: 22, borderRadius: 12 }} />
        </View>
      </View>
    </View>
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.container}>
      {/* Top Greeting */}
      <View style={styles.headerRow}>
        <View>
          <ShimmerBox style={{ width: 170, height: 24, borderRadius: 8 }} />
          <ShimmerBox style={{ width: 130, height: 14, borderRadius: 6, marginTop: 8 }} />
        </View>
        <ShimmerBox style={{ width: 42, height: 42, borderRadius: 21 }} />
      </View>

      {/* Search bar */}
      <ShimmerBox style={styles.searchBar} />

      {/* Segmented switcher */}
      <ShimmerBox style={styles.segmented} />

      {/* Hero / Swipe deck placeholder */}
      <ShimmerBox style={styles.heroCard} />

      {/* Chips */}
      <View style={styles.chipsRow}>
        {[1, 2, 3, 4].map((i) => (
          <ShimmerBox key={i} style={styles.chip} />
        ))}
      </View>

      <RecipeCardSkeleton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: 14,
  },
  shimmerBase: {
    backgroundColor: "#EADFD0",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    marginBottom: 14,
  },
  searchBar: {
    height: 48,
    marginHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 14,
  },
  segmented: {
    height: 44,
    marginHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    marginBottom: 16,
  },
  heroCard: {
    height: 240,
    width: width - theme.spacing.md * 2,
    marginHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.xxl,
    marginBottom: 18,
  },
  chipsRow: {
    flexDirection: "row",
    paddingHorizontal: theme.spacing.md,
    marginBottom: 16,
    gap: 10,
  },
  chip: {
    width: 88,
    height: 36,
    borderRadius: theme.borderRadius.full,
  },
  card: {
    backgroundColor: theme.colors.card,
    marginHorizontal: theme.spacing.md,
    marginBottom: 14,
    borderRadius: theme.borderRadius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardImage: {
    width: "100%",
    height: 170,
  },
  cardContent: {
    padding: 14,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
});
