import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { theme } from "../theme/theme";

export default function ChatBubble({ role, text, type, timestamp, children }) {
  const isUser = role === "user";

  return (
    <View
      style={[
        styles.chatBubble,
        isUser ? styles.userBubble : styles.botBubble,
        type === "recipe" ? styles.recipeBubbleMargin : null,
      ]}
    >
      {type === "recipe" ? (
        children
      ) : (
        <View>
          <Text
            style={[
              styles.bubbleText,
              isUser ? styles.userBubbleText : styles.botBubbleText,
            ]}
          >
            {text}
          </Text>
          {timestamp ? (
            <Text style={[styles.timeText, isUser ? styles.userTimeText : styles.botTimeText]}>
              {timestamp}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chatBubble: {
    maxWidth: "88%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.xl,
    marginVertical: 5,
  },
  userBubble: {
    backgroundColor: theme.colors.primary,
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
    ...theme.shadows.subtle,
  },
  botBubble: {
    backgroundColor: theme.colors.card,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
    ...theme.shadows.subtle,
  },
  bubbleText: {
    fontSize: theme.typography.fontSizes.md,
    lineHeight: 22,
  },
  userBubbleText: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.medium,
  },
  botBubbleText: {
    color: theme.colors.text.primary,
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: "flex-end",
  },
  userTimeText: {
    color: "rgba(255,255,255,0.78)",
  },
  botTimeText: {
    color: theme.colors.text.muted,
  },
  recipeBubbleMargin: {
    marginVertical: theme.spacing.sm,
    borderColor: "transparent",
    padding: 0,
    backgroundColor: "transparent",
    maxWidth: "100%",
    width: "100%",
  },
});
