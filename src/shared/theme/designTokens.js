/**
 * designTokens.js
 *
 * 减熵 App 统一设计令牌
 * 基准风格：规划页 (DaseinView) Light Glassmorphism
 *
 * 使用方式：
 *   import { DS } from '@shared/theme/designTokens';
 *   style={{ fontSize: DS.font.body, color: DS.color.textPrimary }}
 */

// =============================================
// 颜色
// =============================================
export const COLOR = {
  // 背景层（2 层）
  background: "#F4F5F9",
  card: "#FFFFFF",

  // 文字（3 级）
  textPrimary: "#1C1C1E",
  textSecondary: "#8E8E93",
  textDisabled: "#C7C7CC",

  // 图标
  icon: "#3C3C43",

  // 语义色（仅 2 种）
  action: "#007AFF",
  danger: "#FF3B30",

  // 分隔
  divider: "rgba(0, 0, 0, 0.05)",
  rimLight: "rgba(150, 150, 150, 0.12)",
};

// =============================================
// 字体
// =============================================
export const FONT = {
  // 字族策略：全程使用苹果系统字体（SF Pro），不加载自定义字体
  // 不设置 fontFamily = RN 自动回退系统默认（iOS = SF Pro，Android = Roboto）
  serif: undefined,
  system: undefined,

  // 尺寸（7 级阶梯）
  h1: 25, // 页面大标题
  h2: 20, // 弹窗/区域标题
  h3: 17, // Section 标题
  body: 15, // 普通 UI 正文、行动名称
  caption: 13, // 描述、副文字
  micro: 11, // 时间戳、badge
  mini: 10, // 最小文字

  // 字重（≤ 600）
  ultraLight: "200", // 计时器大数字
  regular: "400",
  medium: "500",
  semibold: "600",
};

export const READING = {
  meta: {
    fontSize: FONT.caption,
    lineHeight: 18,
    fontWeight: FONT.medium,
    color: COLOR.textSecondary,
    letterSpacing: 0,
  },
  title: {
    fontSize: FONT.h1,
    lineHeight: 33,
    fontWeight: FONT.semibold,
    color: "#111111",
    letterSpacing: -0.3,
  },
  lead: {
    fontSize: FONT.h2,
    lineHeight: 30,
    fontWeight: FONT.semibold,
    color: "#111111",
    letterSpacing: -0.3,
  },
  body: {
    // 长文阅读正文不是普通 UI body；想法详情/模板正文必须保持阅读级尺寸。
    fontSize: FONT.h3,
    lineHeight: 28,
    fontWeight: FONT.regular,
    color: "#2C2C2E",
    letterSpacing: 0,
  },
  signature: {
    fontSize: FONT.h3,
    lineHeight: 27,
    fontWeight: FONT.medium,
    color: COLOR.textPrimary,
    letterSpacing: 0,
  },
  linkColor: "#416A9B",
};

export const HOME_TEXT = {
  pageTitle: {
    fontSize: FONT.h1,
    lineHeight: 31,
    fontWeight: FONT.semibold,
    color: "#111111",
    letterSpacing: -0.2,
  },
  sectionTitle: {
    fontSize: FONT.h3,
    lineHeight: 24,
    fontWeight: FONT.semibold,
    color: "#111111",
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: FONT.h3,
    lineHeight: 24,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
    letterSpacing: -0.2,
  },
  cardBody: {
    fontSize: FONT.body,
    lineHeight: 24,
    fontWeight: FONT.medium,
    color: READING.body.color,
    letterSpacing: 0,
  },
  caption: {
    fontSize: FONT.caption,
    lineHeight: 18,
    fontWeight: FONT.medium,
    color: COLOR.textSecondary,
    letterSpacing: 0.1,
  },
  micro: {
    fontSize: FONT.mini,
    lineHeight: 14,
    fontWeight: FONT.medium,
    color: COLOR.textSecondary,
    letterSpacing: 0.2,
  },
};

// =============================================
// 间距（4px 基数）
// =============================================
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 32,
};

// =============================================
// 圆角 — 统一一个值
// =============================================
export const RADIUS = {
  standard: 20, // 一切矩形容器、按钮、卡片、输入框统一
  pill: 999, // 完全胶囊（向下兼容旧引用）
};

// =============================================
// 阴影
// =============================================
export const SHADOW = {
  // L0 — 平面，无阴影
  none: {
    shadowOpacity: 0,
    elevation: 0,
  },
  // L1 — 浮卡（卡片、胶囊静止态）
  light: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  // L2 基础本影（给三层弥散第1层复用）
  medium: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 5,
  },
  // L2 变体 — 彩色聚光灯（胶囊选中态，运行时替换 shadowColor）
  glow: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  brand: {
    shadowColor: "#007AFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
};

// =============================================
// UI 合同
// =============================================
export const TOOLBAR_ICON = {
  plain: 22,
  glass: 20,
};

export const INLINE_ICON = {
  size: 28,
  iconSize: 18,
  compactSize: 20,
  compactIconSize: 12,
};

export const GLASS_CONTROL = {
  size: 36,
  radius: 18,
  iconSize: TOOLBAR_ICON.glass,
  blurIntensityLight: 25,
  blurIntensityDark: 40,
  tintLight: "default",
  tintDark: "light",
  surfaceLight: "rgba(255,255,255,0.82)",
  surfaceDark: "rgba(255,255,255,0.16)",
  washLight: "rgba(255,255,255,0.15)",
  washDark: "rgba(255,255,255,0.55)",
  borderColor: COLOR.rimLight,
  borderBottomColor: "rgba(0, 0, 0, 0.04)",
  borderColorDark: "rgba(255,255,255,0.18)",
  borderBottomColorDark: "rgba(255,255,255,0.12)",
  fallbackSurfaceLight: "rgba(255,255,255,0.96)",
  fallbackSurfaceDark: "rgba(46,46,54,0.92)",
  fallbackWashLight: "rgba(255,255,255,0.02)",
  fallbackWashDark: "rgba(255,255,255,0.04)",
  fallbackBorderColor: "rgba(60,60,67,0.10)",
  fallbackBorderColorDark: "rgba(255,255,255,0.18)",
};

export const FLOATING_PILL = {
  height: 38,
  radius: 19,
  paddingHorizontal: 16,
  blurIntensityLight: GLASS_CONTROL.blurIntensityLight,
  blurIntensityDark: GLASS_CONTROL.blurIntensityDark,
  tintLight: GLASS_CONTROL.tintLight,
  tintDark: GLASS_CONTROL.tintDark,
  surfaceLight: "rgba(255,255,255,0.84)",
  surfaceDark: "rgba(255,255,255,0.18)",
  washLight: "rgba(255,255,255,0.18)",
  washDark: "rgba(255,255,255,0.58)",
  overlayBlurIntensityLight: 48,
  overlayBlurIntensityDark: 54,
  overlaySurfaceLight: "rgba(255,255,255,0.62)",
  overlaySurfaceDark: "rgba(255,255,255,0.14)",
  overlayWashLight: "rgba(255,255,255,0.04)",
  overlayWashDark: "rgba(255,255,255,0.36)",
  borderColor: "rgba(120,120,120,0.18)",
  borderBottomColor: "rgba(0,0,0,0.05)",
  borderColorDark: "rgba(255,255,255,0.24)",
  borderBottomColorDark: "rgba(255,255,255,0.14)",
  overlayBorderColor: "rgba(120,120,120,0.20)",
  overlayBorderBottomColor: "rgba(0,0,0,0.06)",
  overlayBorderColorDark: "rgba(255,255,255,0.22)",
  overlayBorderBottomColorDark: "rgba(255,255,255,0.14)",
  bevelTopColorLight: "rgba(255,255,255,0.7)",
  bevelTopColorDark: "rgba(255,255,255,0.40)",
  bevelBottomColorLight: "rgba(0,0,0,0.05)",
  bevelBottomColorDark: "rgba(0,0,0,0.30)",
  fallbackSurfaceLight: "rgba(255,255,255,0.96)",
  fallbackSurfaceDark: "rgba(46,46,54,0.92)",
  fallbackWashLight: "rgba(255,255,255,0.02)",
  fallbackWashDark: "rgba(255,255,255,0.04)",
  fallbackBorderColor: "rgba(120,120,120,0.14)",
  fallbackBorderColorDark: "rgba(255,255,255,0.20)",
  overlayFallbackSurfaceLight: "rgba(255,255,255,0.88)",
  overlayFallbackSurfaceDark: "rgba(46,46,54,0.82)",
  overlayFallbackWashLight: "rgba(255,255,255,0.02)",
  overlayFallbackWashDark: "rgba(255,255,255,0.05)",
  overlayFallbackBorderColor: "rgba(120,120,120,0.16)",
  overlayFallbackBorderColorDark: "rgba(255,255,255,0.18)",
};

export const getFloatingGlassMaterial = ({
  isDark = false,
  materialVariant = "default",
  supportsDenseBlur = true,
} = {}) => {
  const isOverlayMaterial = materialVariant === "overlay";
  const shouldUseDenseBlur = Boolean(supportsDenseBlur);

  const borderColor = shouldUseDenseBlur
    ? isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayBorderColorDark
        : FLOATING_PILL.borderColorDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayBorderColor
        : FLOATING_PILL.borderColor
    : isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackBorderColorDark
        : FLOATING_PILL.fallbackBorderColorDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackBorderColor
        : FLOATING_PILL.fallbackBorderColor;
  const borderBottomColor = shouldUseDenseBlur
    ? isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayBorderBottomColorDark
        : FLOATING_PILL.borderBottomColorDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayBorderBottomColor
        : FLOATING_PILL.borderBottomColor
    : borderColor;
  const surfaceColor = shouldUseDenseBlur
    ? isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlaySurfaceDark
        : FLOATING_PILL.surfaceDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlaySurfaceLight
        : FLOATING_PILL.surfaceLight
    : isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackSurfaceDark
        : FLOATING_PILL.fallbackSurfaceDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackSurfaceLight
        : FLOATING_PILL.fallbackSurfaceLight;
  const washColor = shouldUseDenseBlur
    ? isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayWashDark
        : FLOATING_PILL.washDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayWashLight
        : FLOATING_PILL.washLight
    : isDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackWashDark
        : FLOATING_PILL.fallbackWashDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayFallbackWashLight
        : FLOATING_PILL.fallbackWashLight;
  const blurIntensity = isDark
    ? isOverlayMaterial
      ? FLOATING_PILL.overlayBlurIntensityDark
      : FLOATING_PILL.blurIntensityDark
    : isOverlayMaterial
      ? FLOATING_PILL.overlayBlurIntensityLight
      : FLOATING_PILL.blurIntensityLight;

  return {
    shouldUseDenseBlur,
    blurIntensity,
    blurTint: isDark ? FLOATING_PILL.tintDark : FLOATING_PILL.tintLight,
    surfaceColor,
    washColor,
    borderColor,
    borderBottomColor,
    bevelTopColor: isDark
      ? FLOATING_PILL.bevelTopColorDark
      : FLOATING_PILL.bevelTopColorLight,
    bevelBottomColor: isDark
      ? FLOATING_PILL.bevelBottomColorDark
      : FLOATING_PILL.bevelBottomColorLight,
  };
};

export const PILL = {
  height: 32,
  radius: 16,
  textSize: FONT.caption,
  textWeight: FONT.medium,
  textWeightInactive: FONT.medium,
  textWeightActive: FONT.semibold,
  inactiveFillLight: "rgba(60,60,67,0.022)",
  inactiveFillDark: "rgba(255,255,255,0.10)",
  inactiveBorderLight: "rgba(60,60,67,0.075)",
  inactiveBorderDark: "rgba(255,255,255,0.20)",
  inactiveBorderBottomLight: "rgba(60,60,67,0.055)",
  inactiveBorderBottomDark: "rgba(255,255,255,0.12)",
  selectedFillLight: "rgba(255,255,255,0.98)",
  selectedFillDark: "rgba(255,255,255,0.72)",
  selectedBorderTopLight: "rgba(255,255,255,0.92)",
  selectedBorderTopDark: "rgba(255,255,255,0.26)",
  selectedBorderLight: "rgba(60,60,67,0.055)",
  selectedBorderDark: "rgba(255,255,255,0.18)",
  selectedBorderBottomLight: "rgba(60,60,67,0.095)",
  selectedBorderBottomDark: "rgba(255,255,255,0.10)",
  shadowSelected: {
    shadowColor: COLOR.textPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
  },
  shadowSelectedLayers: [
    {
      shadowColor: COLOR.textPrimary,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.045,
      shadowRadius: 24,
      elevation: 2,
    },
    {
      shadowColor: COLOR.textPrimary,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.06,
      shadowRadius: 13,
      elevation: 3,
    },
    {
      shadowColor: COLOR.textPrimary,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 5,
    },
  ],
  shadowSpotlight: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
};

export const getFlatPillChrome = ({
  isDark = false,
  state = "inactive",
  tintColor = COLOR.textPrimary,
} = {}) => {
  const inactiveChrome = {
    backgroundColor: isDark ? PILL.inactiveFillDark : PILL.inactiveFillLight,
    borderColor: isDark ? PILL.inactiveBorderDark : PILL.inactiveBorderLight,
    borderBottomColor: isDark
      ? PILL.inactiveBorderBottomDark
      : PILL.inactiveBorderBottomLight,
    textColor: COLOR.textSecondary,
    textWeight: PILL.textWeightInactive,
    shadowStyle: SHADOW.none,
  };

  if (state === "spotlight") {
    return {
      backgroundColor: tintColor,
      borderColor: "rgba(0,0,0,0)",
      borderBottomColor: "rgba(0,0,0,0)",
      textColor: isDark ? COLOR.textPrimary : COLOR.card,
      textWeight: PILL.textWeightActive,
      shadowStyle: {
        shadowColor: tintColor,
        ...PILL.shadowSpotlight,
      },
    };
  }

  if (state === "selected") {
    return {
      backgroundColor: isDark ? PILL.selectedFillDark : PILL.selectedFillLight,
      borderTopColor: isDark ? PILL.selectedBorderTopDark : PILL.selectedBorderTopLight,
      borderColor: isDark ? PILL.selectedBorderDark : PILL.selectedBorderLight,
      borderBottomColor: isDark
        ? PILL.selectedBorderBottomDark
        : PILL.selectedBorderBottomLight,
      textColor: COLOR.textPrimary,
      textWeight: PILL.textWeightActive,
      shadowStyle: PILL.shadowSelected,
      shadowLayers: PILL.shadowSelectedLayers,
    };
  }

  return inactiveChrome;
};

export const TAB_BAR = {
  height: 56,
  radius: 28,
  itemSize: 42,
  paddingHorizontal: 24,
  paddingVertical: 7,
  gap: 34,
  iconSize: 24,
  activeIndicatorWidth: 18,
  activeIndicatorHeight: 2,
  activeIndicatorBottom: 4,
};

// =============================================
// GlassCard 样式 preset
// =============================================
export const GLASS = {
  radius: RADIUS.standard,
  marginBottom: SPACE.lg,
  paddingHorizontal: 14,
  paddingVertical: 4,
  blurIntensityLight: GLASS_CONTROL.blurIntensityLight,
  blurIntensityDark: GLASS_CONTROL.blurIntensityDark,
  tintLight: GLASS_CONTROL.tintLight,
  tintDark: GLASS_CONTROL.tintDark,
  surfaceLight: "rgba(255,255,255,0.84)",
  surfaceDark: "rgba(255,255,255,0.18)",
  washLight: GLASS_CONTROL.washLight,
  washDark: GLASS_CONTROL.washDark,
  borderColor: GLASS_CONTROL.borderColor,
  borderBottomColor: GLASS_CONTROL.borderBottomColor,
  borderColorDark: GLASS_CONTROL.borderColorDark,
  borderBottomColorDark: GLASS_CONTROL.borderBottomColorDark,
  fallbackSurfaceLight: GLASS_CONTROL.fallbackSurfaceLight,
  fallbackSurfaceDark: GLASS_CONTROL.fallbackSurfaceDark,
  fallbackWashLight: GLASS_CONTROL.fallbackWashLight,
  fallbackWashDark: GLASS_CONTROL.fallbackWashDark,
  fallbackBorderColor: GLASS_CONTROL.fallbackBorderColor,
  fallbackBorderColorDark: GLASS_CONTROL.fallbackBorderColorDark,
  bevelTopColorLight: "rgba(255,255,255,0.7)",
  bevelTopColorDark: "rgba(255,255,255,0.40)",
  bevelBottomColorLight: "rgba(0,0,0,0.05)",
  bevelBottomColorDark: "rgba(0,0,0,0.30)",
};

// =============================================
// 便捷导出
// =============================================
export const DS = {
  color: COLOR,
  font: FONT,
  reading: READING,
  homeText: HOME_TEXT,
  space: SPACE,
  radius: RADIUS,
  shadow: SHADOW,
  glass: GLASS,
  toolbarIcon: TOOLBAR_ICON,
  glassControl: GLASS_CONTROL,
  floatingPill: FLOATING_PILL,
  pill: PILL,
  tabBar: TAB_BAR,
};

export default DS;
