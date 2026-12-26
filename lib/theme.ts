import { Easing } from "react-native-reanimated";

/**
 * 统一主题配置
 * 柔和、女性化、简约的粉色系
 */

// ============ 色彩体系 ============

export const colors = {
  // 背景色
  background: "#FFF5F7",
  backgroundLight: "#FFFBFC",

  // 主色调
  primary: "#F4A7B9",
  primaryLight: "#FFCAD4",
  primaryDark: "#E08A9C",

  // 强调色
  accent: "#E8A0B0",
  accentLight: "#F0C0CC",

  // 文字色
  text: {
    primary: "#5A4A4A",
    secondary: "#8A7A7A",
    light: "#FFFFFF",
    muted: "#B0A0A0",
  },

  // 卡片
  card: {
    background: "#FFFFFF",
    border: "rgba(244, 167, 185, 0.25)",
  },

  // 状态色
  success: "#A8D5BA",
  warning: "#F5D0A9",
  error: "#E8A0A0",
};

// ============ 透明度变体（常用） ============

export const alpha = {
  primary10: "rgba(244, 167, 185, 0.1)",
  primary20: "rgba(244, 167, 185, 0.2)",
  primary30: "rgba(244, 167, 185, 0.3)",
  primary50: "rgba(244, 167, 185, 0.5)",
  white50: "rgba(255, 255, 255, 0.5)",
  white70: "rgba(255, 255, 255, 0.7)",
  white85: "rgba(255, 255, 255, 0.85)",
  white90: "rgba(255, 255, 255, 0.9)",
};

// ============ 动画配置 ============

export const animation = {
  duration: {
    fast: 200,
    normal: 300,
    slow: 500,
    breath: 4000,
  },
  easing: {
    gentle: Easing.out(Easing.cubic),
    smooth: Easing.inOut(Easing.sin),
    bounce: Easing.out(Easing.back(1.2)),
  },
};

// ============ 阴影 ============

export const shadows = {
  small: {
    shadowColor: "#F4A7B9",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: "#F4A7B9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: "#F4A7B9",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
};

// ============ 边框 ============

export const borders = {
  thin: {
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  medium: {
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  thick: {
    borderWidth: 3,
    borderColor: colors.primary,
  },
};
