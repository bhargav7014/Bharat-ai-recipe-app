export const theme = {
  colors: {
    // Primary: Deep Saffron / Terracotta
    primary: "#E56B2F",
    primaryLight: "#FDF2EB",
    primaryDark: "#C4531C",
    primaryMuted: "rgba(229, 107, 47, 0.12)",

    // Secondary: Warm Green (Herbal / Curry Leaf)
    secondary: "#3F6B4F",
    secondaryLight: "#EAF2EC",
    secondaryDark: "#2B4C37",
    secondaryMuted: "rgba(63, 107, 79, 0.12)",

    // Accent: Muted Golden / Turmeric
    accent: "#E5A93D",
    accentLight: "#FDF6E8",
    accentDark: "#C48E28",

    // Background & Surfaces: Warm off-white / cream
    background: "#FFF9F2",
    backgroundAlt: "#F8F2E8",
    card: "#FFFFFF",
    surfaceMuted: "#F9F5EE",
    surfaceElevated: "#FFFFFF",

    // Text & Content: High contrast, warm readability
    text: {
      primary: "#1F211E", // Deep charcoal / near-black
      secondary: "#5E5B54", // Warm grey
      muted: "#8C877E", // Subtle grey
      light: "#B0ABA3",
      inverse: "#FFFFFF",
    },

    // UI Accents & Badges
    border: "#EFE6D8",
    borderLight: "#F5EFE6",
    divider: "#F0E8DC",
    tag: "#F8EFE4",
    heart: "#E54B4B",
    heartBg: "rgba(229, 75, 75, 0.12)",
    ai: "#7C3AED",
    aiLight: "#F5F3FF",
    aiBorder: "rgba(124, 58, 237, 0.25)",
    success: "#2E7D32",
    warning: "#ED6C02",
    error: "#D32F2F",
    errorBg: "#FDECEC",
    errorBorder: "rgba(211, 47, 47, 0.25)",

    // Navigation
    tabBar: "#FFFFFF",
    tabBarActive: "#E56B2F",
    tabBarInactive: "#8C877E",
    tabBarBorder: "#EFE6D8",
  },

  typography: {
    fontSizes: {
      xxs: 10,
      xs: 12,
      sm: 13,
      md: 15,
      lg: 17,
      xl: 20,
      xxl: 24,
      hero: 30,
    },
    fontWeights: {
      regular: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
      heavy: "800",
    },
    lineHeights: {
      tight: 1.2,
      normal: 1.4,
      relaxed: 1.6,
    },
  },

  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
    hero: 48,
  },

  borderRadius: {
    xs: 6,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    full: 9999,
  },

  shadows: {
    subtle: {
      shadowColor: "#2B2118",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
    card: {
      shadowColor: "#2B2118",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 12,
      elevation: 3,
    },
    floating: {
      shadowColor: "#2B2118",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
      elevation: 6,
    },
  },
};
