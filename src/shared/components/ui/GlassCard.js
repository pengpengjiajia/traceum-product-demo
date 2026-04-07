/**
 * GlassCard - 毛玻璃卡片组件
 * 
 * iOS: 使用 BlurView 实现真实毛玻璃效果
 * Android: 使用半透明白色背景 + 阴影模拟
 * 
 * 阴影：三层弥散阴影（氛围光 → 弥散光 → 本影），遵循 sys-ui-design/shadow-system 规范
 *   shadowColor: #000000, shadowOffset: {0,0}, baseOpacity: 0.06, baseRadius: 3
 * 
 * 使用方：DaseinView, VisionDetailModal, AddItemScreen, 以及需要毛玻璃卡片的任何组件
 */

import React, { useContext } from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { WallpaperContext } from '@shared/context/WallpaperContext';

const GlassCard = React.memo(({ children, style, allowOverflow = false }) => {
    const ctx = useContext(WallpaperContext);
    const glassIntensity = ctx?.glassIntensity ?? 85;
    const overflowStyle = allowOverflow ? { overflow: 'visible' } : {};

    const content = Platform.OS === 'ios' ? (
        <BlurView intensity={glassIntensity || 85} tint="systemMaterialLight" style={[glassStyles.card, overflowStyle]}>
            <View style={[glassStyles.cardInner, overflowStyle]}>
                {children}
            </View>
        </BlurView>
    ) : (
        <View style={[glassStyles.card, glassStyles.cardAndroid, overflowStyle]}>
            {children}
        </View>
    );

    return (
        // 第3层 · 氛围光
        <View style={[glassStyles.shadow3, overflowStyle, style]}>
            {/* 第2层 · 弥散光 */}
            <View style={[glassStyles.shadow2, overflowStyle]}>
                {/* 第1层 · 本影 */}
                <View style={[glassStyles.shadow1, overflowStyle]}>
                    {content}
                </View>
            </View>
        </View>
    );
});

const BASE_OPACITY = 0.06;
const BASE_RADIUS = 3;

const glassStyles = StyleSheet.create({
    // 三层弥散阴影 — 遵循 shadow-system.md 规范
    shadow3: {
        marginBottom: 16,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: BASE_OPACITY * 0.3,   // 0.018
        shadowRadius: BASE_RADIUS * 2.5,     // 7.5
        elevation: 6,
    },
    shadow2: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: BASE_OPACITY * 0.4,   // 0.024
        shadowRadius: BASE_RADIUS * 1.2,     // 3.6
    },
    shadow1: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: BASE_OPACITY,          // 0.06
        shadowRadius: BASE_RADIUS,            // 3
    },
    card: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        // Rim Light — 边缘高光
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
        borderBottomColor: 'rgba(0,0,0,0.04)',
    },
    cardInner: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    cardAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
        elevation: 4,
    },
});

export default GlassCard;
