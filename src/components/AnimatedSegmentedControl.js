import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
} from "react-native";
import { theme } from "../theme/theme";

/**
 * Slice-style sliding pill segmented control with spring physics
 */
export default function AnimatedSegmentedControl({
  options = [],
  selectedValue,
  onSelect,
  style,
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === selectedValue)
  );
  const tabWidth = containerWidth > 0 ? (containerWidth - 8) / options.length : 0;

  useEffect(() => {
    if (tabWidth > 0) {
      Animated.spring(translateX, {
        toValue: selectedIndex * tabWidth,
        friction: 8,
        tension: 70,
        useNativeDriver: true,
      }).start();
    }
  }, [selectedIndex, tabWidth, translateX]);

  return (
    <View
      style={[styles.container, style]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {tabWidth > 0 && (
        <Animated.View
          style={[
            styles.activePill,
            {
              width: tabWidth,
              transform: [{ translateX }],
            },
          ]}
        />
      )}
      {options.map((opt) => {
        const isActive = opt.value === selectedValue;
        return (
          <TouchableOpacity
            key={opt.value}
            style={styles.tabButton}
            onPress={() => onSelect(opt.value)}
            activeOpacity={0.85}
          >
            <Text style={[styles.tabText, isActive && styles.activeTabText]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#EFE6D8",
    borderRadius: theme.borderRadius.full,
    padding: 4,
    position: "relative",
    alignItems: "center",
  },
  activePill: {
    position: "absolute",
    left: 4,
    top: 4,
    bottom: 4,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.subtle,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  tabText: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.secondary,
  },
  activeTabText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.bold,
  },
});
