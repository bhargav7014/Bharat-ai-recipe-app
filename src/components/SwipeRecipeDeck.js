import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme/theme";
import { getRecipeImage } from "../utils/recipeImages";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.27;
const CARD_WIDTH = SCREEN_WIDTH - 32;
const CARD_HEIGHT = 410;

export default function SwipeRecipeDeck({
  recipes = [],
  favorites = [],
  onLike,
  onPass,
  onOpenRecipe,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState([]);
  const [matchBanner, setMatchBanner] = useState(null);

  const position = useRef(new Animated.ValueXY()).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const likeBtnScale = useRef(new Animated.Value(1)).current;
  const passBtnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setCurrentIndex(0);
    setHistory([]);
    position.setValue({ x: 0, y: 0 });
  }, [recipes.length]);

  const showSavedBanner = useCallback((recipeName) => {
    setMatchBanner(recipeName);
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.spring(bannerAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.delay(950),
      Animated.timing(bannerAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => setMatchBanner(null));
  }, [bannerAnim]);

  const forceSwipe = useCallback(
    (direction) => {
      const currentRecipe = recipes[currentIndex];
      if (!currentRecipe) return;

      const x = direction === "right" ? SCREEN_WIDTH + 120 : -SCREEN_WIDTH - 120;
      Animated.timing(position, {
        toValue: { x, y: direction === "right" ? -25 : 25 },
        duration: 260,
        useNativeDriver: true,
      }).start(() => {
        position.setValue({ x: 0, y: 0 });
        setHistory((prev) => [...prev, currentIndex]);
        setCurrentIndex((prev) => prev + 1);

        if (direction === "right") {
          onLike && onLike(currentRecipe);
          showSavedBanner(currentRecipe.name);
        } else {
          onPass && onPass(currentRecipe);
        }
      });
    },
    [currentIndex, recipes, position, onLike, onPass, showSavedBanner]
  );

  const resetPosition = useCallback(() => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 6,
      tension: 55,
      useNativeDriver: true,
    }).start();
  }, [position]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevIdx = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentIndex(prevIdx);
    position.setValue({ x: -SCREEN_WIDTH * 0.4, y: 0 });
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 7,
      useNativeDriver: true,
    }).start();
  };

  const handleRestartDeck = () => {
    setCurrentIndex(0);
    setHistory([]);
    position.setValue({ x: 0, y: 0 });
  };

  const forceSwipeRef = useRef(forceSwipe);
  forceSwipeRef.current = forceSwipe;

  const resetPositionRef = useRef(resetPosition);
  resetPositionRef.current = resetPosition;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy * 0.35 });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          forceSwipeRef.current("right");
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          forceSwipeRef.current("left");
        } else {
          resetPositionRef.current();
        }
      },
    })
  ).current;

  const bounceButton = (anim, cb) => {
    Animated.sequence([
      Animated.timing(anim, { toValue: 0.84, duration: 90, useNativeDriver: true }),
      Animated.spring(anim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    cb && cb();
  };

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.7, 0, SCREEN_WIDTH * 0.7],
    outputRange: ["-14deg", "0deg", "14deg"],
    extrapolate: "clamp",
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [20, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const nextCardScale = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.5, 0, SCREEN_WIDTH * 0.5],
    outputRange: [1, 0.93, 1],
    extrapolate: "clamp",
  });

  const nextCardTranslateY = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.5, 0, SCREEN_WIDTH * 0.5],
    outputRange: [0, 14, 0],
    extrapolate: "clamp",
  });

  if (!recipes || recipes.length === 0) return null;

  if (currentIndex >= recipes.length) {
    return (
      <View style={styles.emptyDeckCard}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="sparkles" size={34} color={theme.colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>You've explored all dishes!</Text>
        <Text style={styles.emptySubtitle}>
          Swipe again to rediscover recipes or ask AI Chef Mitra for something new.
        </Text>
        <TouchableOpacity
          style={styles.restartBtn}
          onPress={handleRestartDeck}
          activeOpacity={0.88}
        >
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
          <Text style={styles.restartBtnText}>Shuffle & Swipe Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const visibleCards = recipes.slice(currentIndex, currentIndex + 3);

  return (
    <View style={styles.wrapper}>
      {/* Floating Match / Saved Toast inside Deck */}
      {matchBanner && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.matchToast,
            {
              opacity: bannerAnim,
              transform: [
                {
                  translateY: bannerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-16, 0],
                  }),
                },
                {
                  scale: bannerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Ionicons name="heart" size={16} color="#FFFFFF" />
          <Text style={styles.matchToastText} numberOfLines={1}>
            Crave Match! Saved {matchBanner}
          </Text>
        </Animated.View>
      )}

      {/* Card Stack */}
      <View style={styles.deckContainer}>
        {visibleCards
          .map((item, idx) => {
            const isTop = idx === 0;
            const id = item._id || item.id;
            const isFav = favorites.includes(id);
            const imageUrl = getRecipeImage(item);

            const cardAnimatedStyle = isTop
              ? {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate },
                  ],
                  zIndex: 10,
                }
              : idx === 1
              ? {
                  transform: [
                    { scale: nextCardScale },
                    { translateY: nextCardTranslateY },
                  ],
                  zIndex: 5,
                }
              : {
                  transform: [{ scale: 0.87 }, { translateY: 26 }],
                  zIndex: 1,
                  opacity: 0.7,
                };

            return (
              <Animated.View
                key={`${id}-${currentIndex + idx}`}
                style={[styles.card, cardAnimatedStyle]}
                {...(isTop ? panResponder.panHandlers : {})}
              >
                <TouchableOpacity
                  activeOpacity={0.96}
                  style={styles.cardInner}
                  onPress={() => isTop && onOpenRecipe && onOpenRecipe(item)}
                >
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                  <View style={styles.cardScrim} />

                  {/* Bumble-style LIKE / SKIP Stamps */}
                  {isTop && (
                    <>
                      <Animated.View
                        style={[
                          styles.stamp,
                          styles.likeStamp,
                          { opacity: likeOpacity, transform: [{ rotate: "-14deg" }] },
                        ]}
                      >
                        <Text style={styles.likeStampText}>CRAVE ❤️</Text>
                      </Animated.View>

                      <Animated.View
                        style={[
                          styles.stamp,
                          styles.nopeStamp,
                          { opacity: nopeOpacity, transform: [{ rotate: "14deg" }] },
                        ]}
                      >
                        <Text style={styles.nopeStampText}>SKIP</Text>
                      </Animated.View>
                    </>
                  )}

                  {/* Top Badges */}
                  <View style={styles.topBadges}>
                    <View style={styles.cuisineBadge}>
                      <Text style={styles.cuisineBadgeText}>
                        {item.cuisine || "Indian"}
                      </Text>
                    </View>
                    {isFav && (
                      <View style={styles.savedPill}>
                        <Ionicons name="heart" size={13} color={theme.colors.heart} />
                        <Text style={styles.savedPillText}>Saved</Text>
                      </View>
                    )}
                  </View>

                  {/* Bottom Info */}
                  <View style={styles.cardBottom}>
                    <View style={styles.metaPills}>
                      <View style={styles.metaChip}>
                        <Ionicons name="time-outline" size={13} color="#FFFFFF" />
                        <Text style={styles.metaChipText}>{item.time || "30 mins"}</Text>
                      </View>
                      <View style={styles.metaChip}>
                        <Ionicons name="flame-outline" size={13} color="#FFFFFF" />
                        <Text style={styles.metaChipText}>
                          {item.difficulty || "Medium"}
                        </Text>
                      </View>
                      {item.calories ? (
                        <View style={styles.metaChip}>
                          <Text style={styles.metaChipText}>{item.calories} kcal</Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {item.name}
                    </Text>

                    <Text style={styles.cardRegion} numberOfLines={1}>
                      {item.region || "Authentic Indian"} • Tap card for full recipe
                    </Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })
          .reverse()}
      </View>

      {/* Bumble-style Tactile Action Bar */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.smallActionBtn, history.length === 0 && { opacity: 0.45 }]}
          onPress={handleUndo}
          disabled={history.length === 0}
          accessibilityLabel="Undo swipe"
        >
          <Ionicons name="arrow-undo" size={20} color={theme.colors.accentDark} />
        </TouchableOpacity>

        <Animated.View style={{ transform: [{ scale: passBtnScale }] }}>
          <TouchableOpacity
            style={[styles.roundActionBtn, styles.passBtn]}
            onPress={() => bounceButton(passBtnScale, () => forceSwipe("left"))}
            accessibilityLabel="Skip recipe"
          >
            <Ionicons name="close" size={30} color={theme.colors.error} />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          style={[styles.smallActionBtn, styles.cookBtn]}
          onPress={() => {
            const current = recipes[currentIndex];
            if (current && onOpenRecipe) onOpenRecipe(current);
          }}
          accessibilityLabel="Cook this recipe"
        >
          <Ionicons name="flame" size={22} color={theme.colors.primary} />
        </TouchableOpacity>

        <Animated.View style={{ transform: [{ scale: likeBtnScale }] }}>
          <TouchableOpacity
            style={[styles.roundActionBtn, styles.likeBtn]}
            onPress={() => bounceButton(likeBtnScale, () => forceSwipe("right"))}
            accessibilityLabel="Save recipe"
          >
            <Ionicons name="heart" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </Animated.View>
      </View>

      <Text style={styles.counterText}>
        {currentIndex + 1} of {recipes.length} • Swipe right to save, left to skip
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 14,
  },
  matchToast: {
    position: "absolute",
    top: 14,
    zIndex: 50,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.floating,
    maxWidth: CARD_WIDTH - 24,
  },
  matchToastText: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: theme.typography.fontSizes.sm,
    marginLeft: 6,
  },
  deckContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    position: "absolute",
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 28,
    backgroundColor: theme.colors.card,
    ...theme.shadows.floating,
  },
  cardInner: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#1F211E",
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  cardScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 14, 10, 0.36)",
  },
  stamp: {
    position: "absolute",
    top: 42,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 3,
    zIndex: 20,
  },
  likeStamp: {
    left: 22,
    borderColor: "#22C55E",
    backgroundColor: "rgba(34, 197, 94, 0.18)",
  },
  likeStampText: {
    color: "#4ADE80",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  nopeStamp: {
    right: 22,
    borderColor: "#EF4444",
    backgroundColor: "rgba(239, 68, 68, 0.18)",
  },
  nopeStampText: {
    color: "#F87171",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  topBadges: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  cuisineBadge: {
    backgroundColor: "rgba(255, 249, 242, 0.92)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  cuisineBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.primaryDark,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  savedPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
  },
  savedPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.heart,
    marginLeft: 4,
  },
  cardBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    backgroundColor: "rgba(18, 14, 10, 0.55)",
  },
  metaPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    gap: 4,
  },
  metaChipText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  cardTitle: {
    fontSize: 25,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.4,
  },
  cardRegion: {
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
    fontWeight: "500",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    marginTop: 22,
  },
  smallActionBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  cookBtn: {
    borderColor: theme.colors.primaryLight,
    backgroundColor: theme.colors.primaryLight,
  },
  roundActionBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.card,
  },
  passBtn: {
    backgroundColor: theme.colors.card,
    borderWidth: 1.5,
    borderColor: "#FECACA",
  },
  likeBtn: {
    backgroundColor: theme.colors.primary,
  },
  counterText: {
    marginTop: 10,
    fontSize: 12,
    color: theme.colors.text.muted,
    fontWeight: "600",
  },
  emptyDeckCard: {
    width: CARD_WIDTH,
    height: 360,
    alignSelf: "center",
    backgroundColor: theme.colors.card,
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
    marginVertical: 12,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text.primary,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  restartBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.full,
    marginTop: 20,
    gap: 8,
    ...theme.shadows.subtle,
  },
  restartBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
});
