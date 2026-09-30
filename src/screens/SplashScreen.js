import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet, StatusBar } from "react-native";
import { theme } from "../theme/theme";

export default function SplashScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Animate all elements
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 50,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Navigate after delay
    const timer = setTimeout(() => {
      navigation.replace("AuthLoading");
    }, 2200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>👨‍🍳</Text>
        </View>
      </Animated.View>

      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          alignItems: "center",
        }}
      >
        <Text style={styles.appName}>CookMitra AI</Text>
        <Text style={styles.tagline}>Smart Indian Cooking • Powered by AI</Text>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>✨ 2026 EDITION</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 3,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.floating,
  },
  logoIcon: {
    fontSize: 54,
  },
  appName: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    marginTop: 8,
    letterSpacing: 0.5,
    textAlign: "center",
    fontWeight: theme.typography.fontWeights.medium,
  },
  badge: {
    marginTop: 20,
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeText: {
    color: theme.colors.primaryDark,
    fontSize: 11,
    fontWeight: theme.typography.fontWeights.bold,
    letterSpacing: 0.8,
  },
});