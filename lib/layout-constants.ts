/**
 * 统一的布局常量
 * 确保所有页面有一致的间距和样式
 */

/** 页面内容水平边距 */
export const SCREEN_PADDING_HORIZONTAL = 20;

/** 卡片圆角 */
export const CARD_BORDER_RADIUS = 20;

/** 卡片内边距 */
export const CARD_PADDING = 20;

/** Section 间距 */
export const SECTION_MARGIN_BOTTOM = 20;

/** 按钮圆角 */
export const BUTTON_BORDER_RADIUS = 20;

/** 小圆角 (用于子元素) */
export const SMALL_BORDER_RADIUS = 12;

/** 间距单位 */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 30,
} as const;

/** 字体大小 */
export const FONT_SIZE = {
  small: 14,
  normal: 16,
  medium: 18,
  large: 20,
  xlarge: 24,
  title: 28,
  hero: 32,
} as const;

/**
 * 顶部栏统一配置
 * 所有页面的顶部区域应该保持一致的视觉间距
 */
export const TOP_BAR = {
  /** 安全区域外的额外间距 */
  topSpacing: 8,
  /** 顶部栏内容底部的 padding */
  paddingBottom: 12,
  /** 顶部栏水平 padding */
  paddingHorizontal: 16,
} as const;
