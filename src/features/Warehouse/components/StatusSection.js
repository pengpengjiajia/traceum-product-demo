/**
 * StatusSection — 实体状态选择区
 *
 * 材质对齐 DraggablePillRow：
 *   三层弥散阴影 + BlurView 毛玻璃 + 颜色叠加 + Inner Bevel + Rim Light
 *   glowAnim 0→1 驱动全部过渡动画
 */

import React, { useRef, useEffect } from 'react';
import { View, Text, Animated, Pressable, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import styles, { STATUS_OPTIONS_STANDARD } from '../screens/AddItemScreen.styles';
import Bounceable from '@shared/components/ui/Bounceable';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const BTN_R    = 20;
// 白底可见方案（GlassCard 内部白底环境）：
//   未选中 = iOS 系统灰 10%（可见的灰调）
//   选中   = 近不透明白 + 深黑阴影（浮起来的白卡）
const SEL_BG   = 'rgba(255,255,255,0.95)';
const UNSEL_BG = 'rgba(0,0,0,0.03)';
const SEL_SHD  = '#1C1C1E';

// ─── 单个状态按钮（含完整毛玻璃材质）────────────────────────
const GlassStatusButton = React.memo(({ option, isActive, onPress, isDark }) => {
    const glowAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

    useEffect(() => {
        Animated.timing(glowAnim, {
            toValue: isActive ? 1 : 0,
            duration: isActive ? 200 : 150,
            useNativeDriver: false,
        }).start();
    }, [isActive]);

    const shadowOpacity = glowAnim.interpolate({
        inputRange: [0, 1], outputRange: [0.06, 0.18],
    });
    const shadowRadius = glowAnim.interpolate({
        inputRange: [0, 1], outputRange: [3, 10],
    });
    // 黑白方案：选中 = 深黑阴影加重，无彩色光晕
    const shadowColor = SEL_SHD;
    const bgColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [UNSEL_BG, SEL_BG],
    });
    const rimColor = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)';
    const rimBottomColor = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)';
    const bevelTopColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [
            isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
            'rgba(255,255,255,0.25)',
        ],
    });
    const bevelBottomColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [
            isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
            'rgba(0,0,0,0.15)',
        ],
    });
    const textColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? '#1C1C1E' : '#8E8E93', '#1C1C1E'],
    });

    return (
        // 第3层：氛围光
        <Animated.View style={{
            flex: 1,
            borderRadius: BTN_R, borderCurve: 'continuous',
            shadowColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: Animated.multiply(shadowOpacity, 0.3),
            shadowRadius: Animated.multiply(shadowRadius, 2.5),
        }}>
            {/* 第2层：弥散光 */}
            <Animated.View style={{
                flex: 1,
                borderRadius: BTN_R, borderCurve: 'continuous',
                shadowColor,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: Animated.multiply(shadowOpacity, 0.4),
                shadowRadius: Animated.multiply(shadowRadius, 1.2),
            }}>
                {/* 第1层：本影 */}
                <Animated.View style={{
                    flex: 1,
                    borderRadius: BTN_R, borderCurve: 'continuous',
                    shadowColor,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity,
                    shadowRadius,
                }}>
                    {/* 内容层：Rim Light 外边框 + overflow hidden 裁切 */}
                    <Animated.View style={{
                        flex: 1,
                        borderRadius: BTN_R, borderCurve: 'continuous',
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: rimColor,
                        borderBottomColor: rimBottomColor,
                        overflow: 'hidden',
                    }}>
                        {/* BlurView 毛玻璃底层 */}
                        <BlurView
                            intensity={isActive ? 0 : (isDark ? 40 : 25)}
                            tint={isDark ? 'light' : 'default'}
                            style={StyleSheet.absoluteFill}
                        />
                        {/* 颜色叠加层 */}
                        <Animated.View
                            style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]}
                        />
                        {/* Inner Bevel 上下微倒角 */}
                        <Animated.View
                            pointerEvents="none"
                            style={[StyleSheet.absoluteFill, {
                                borderRadius: BTN_R, borderCurve: 'continuous',
                                borderWidth: StyleSheet.hairlineWidth,
                                borderTopWidth: StyleSheet.hairlineWidth * 2,
                                borderTopColor: bevelTopColor,
                                borderBottomColor: bevelBottomColor,
                                borderLeftColor: 'transparent',
                                borderRightColor: 'transparent',
                            }]}
                        />
                        {/* Pressable 内容 */}
                        <Pressable
                            onPress={onPress}
                            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}
                        >
                            <Text style={{ fontSize: 17, marginBottom: 4 }}>
                                {option.icon}
                            </Text>
                            <Animated.Text style={{
                                fontSize: 11,
                                fontWeight: isActive ? '700' : '600',
                                color: textColor,
                            }}>
                                {option.label}
                            </Animated.Text>
                        </Pressable>
                    </Animated.View>
                </Animated.View>
            </Animated.View>
        </Animated.View>
    );
});

// ─── 主组件 ─────────────────────────────────────────────────
export default function StatusSection({
    status,
    isBasicInfoEditing,
    handleStatusChange,
    setStatus,
}) {
    const ac = useAdaptiveColors('warehouse');

    return (
        <View style={{ marginBottom: 16, paddingHorizontal: 12 }}>
            {/* 标题行 */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={styles.sectionHeading}>实体状态</Text>
                {isBasicInfoEditing && (
                    <Bounceable
                        onPress={() => setStatus(null)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons name="close-circle-outline" size={20} color="#8E8E93" />
                    </Bounceable>
                )}
            </View>

            {/* 三个玻璃胶囊按钮 */}
            <View style={btnRow}>
                {STATUS_OPTIONS_STANDARD.map((option) => (
                    <GlassStatusButton
                        key={option.key}
                        option={option}
                        isActive={status === option.key}
                        onPress={() => handleStatusChange(option.key)}
                        isDark={ac.isDark}
                    />
                ))}
            </View>

            {/* 状态提示文字 */}
            {['正在使用', '冷落期', '告别'].includes(status) && (
                <Text style={styles.statusHintText}>
                    {status === '正在使用' && '实体崭新光亮，发挥价值中'}
                    {status === '冷落期'   && '稍显陈旧，暂时被遗忘'}
                    {status === '告别'     && '变成一张泛黄的旧照片，封存回忆'}
                </Text>
            )}
        </View>
    );
}

// 按钮行样式（inline 避免和 StyleSheet 中的旧 statusButtonsRow 冲突）
const btnRow = {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
    paddingVertical: 8,   // 给阴影呼吸空间
    overflow: 'visible',
};
