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
    background: '#F4F5F9',
    card: '#FFFFFF',

    // 文字（3 级）
    textPrimary: '#1C1C1E',
    textSecondary: '#8E8E93',
    textDisabled: '#C7C7CC',

    // 图标
    icon: '#3C3C43',

    // 语义色（仅 2 种）
    action: '#007AFF',
    danger: '#FF3B30',

    // 分隔
    divider: 'rgba(0, 0, 0, 0.05)',
    rimLight: 'rgba(150, 150, 150, 0.12)',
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
    h1: 25,           // 页面大标题
    h2: 20,           // 弹窗/区域标题
    h3: 17,           // Section 标题
    body: 15,         // 正文、行动名称
    caption: 13,      // 描述、副文字
    micro: 11,        // 时间戳、badge
    mini: 10,         // 最小文字

    // 字重（≤ 600）
    ultraLight: '200', // 计时器大数字
    regular: '400',
    medium: '500',
    semibold: '600',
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
    standard: 20,      // 一切矩形容器、按钮、卡片、输入框统一
    pill: 999,         // 完全胶囊（向下兼容旧引用）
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
    // L2 — 悬浮（弹窗、抬起态）
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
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
        shadowColor: '#007AFF',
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
        borderRadius: RADIUS.standard,
        marginBottom: SPACE.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLOR.rimLight,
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
