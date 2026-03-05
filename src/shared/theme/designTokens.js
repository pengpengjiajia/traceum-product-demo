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

import { StyleSheet, Platform } from 'react-native';

// =============================================
// 颜色
// =============================================
export const COLOR = {
    // 背景层
    background: '#F4F5F9',
    backgroundGradient: ['#EEF2FF', '#F0F4FF', '#FDF2F8', '#EEF2FF'],
    card: '#FFFFFF',
    surface: '#F8F9FC',

    // 文字
    textPrimary: '#1C1C1E',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    textDisabled: '#C7C7CC',

    // 品牌色（靛蓝 — 深度/专注）
    brand: '#6366F1',
    brandLight: 'rgba(99, 102, 241, 0.09)',
    brandPressed: '#4F46E5',

    // 功能色
    success: '#34C759',
    warning: '#FF9500',
    danger: '#FF3B30',
    info: '#007AFF',

    // 分隔线
    divider: 'rgba(0, 0, 0, 0.05)',
    border: 'rgba(255, 255, 255, 0.7)',

    // 装饰
    glowIndigo: 'rgba(99, 102, 241, 0.08)',
    glowPink: 'rgba(236, 72, 153, 0.06)',
};

// =============================================
// 字体
// =============================================
export const FONT = {
    // 字族策略：系统字体为主，Serif 仅用于标题点缀
    // - serif: 页面大标题、分类名、想法堆叠标题 —「命名即觉知」场景
    // - system: 正文、按钮、时间标签、列表 — iOS 苹方已极优
    serif: 'NotoSerifSC_700Bold',
    system: undefined,          // undefined = 系统默认（iOS苹方 / Android Roboto）

    // 尺寸
    h1: 28,           // 页面大标题
    h2: 20,           // 区域标题
    h3: 16,           // Section 标题
    body: 15,         // 正文、行动名称
    caption: 13,      // 描述、副文字
    micro: 11,        // 时间戳、badge
    mini: 10,         // 最小文字

    // 字重
    ultraLight: '200', // 日期大数字
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '800',      // 页面标题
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
// 圆角
// =============================================
export const RADIUS = {
    pill: 20,          // 胶囊按钮
    cardLarge: 16,     // GlassCard
    card: 12,          // 标准卡片/Section
    chip: 8,           // Tag、图标容器
    button: 10,        // 按钮
    input: 10,         // 输入框
    full: 999,         // 完全圆形
};

// =============================================
// 阴影
// =============================================
export const SHADOW = {
    light: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    brand: {
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 4,
    },
};

// =============================================
// GlassCard 样式 preset
// =============================================
export const GLASS = {
    blurIntensity: 60,
    blurTint: 'light',
    card: {
        borderRadius: RADIUS.cardLarge,
        marginBottom: SPACE.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLOR.border,
    },
    cardInner: {
        paddingHorizontal: 14,
        paddingVertical: 4,
    },
    cardAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        ...SHADOW.light,
    },
};

// =============================================
// 便捷导出
// =============================================
export const DS = {
    color: COLOR,
    font: FONT,
    space: SPACE,
    radius: RADIUS,
    shadow: SHADOW,
    glass: GLASS,
};

export default DS;
