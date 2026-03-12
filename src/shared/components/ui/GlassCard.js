/**
 * GlassCard - 毛玻璃卡片组件
 * 
 * iOS: 使用 BlurView 实现真实毛玻璃效果
 * Android: 使用半透明白色背景 + 阴影模拟
 * 
 * 使用方：DaseinView, VisionDetailModal, 以及需要毛玻璃卡片的任何组件
 */

import React, { useContext } from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { WallpaperContext } from '@shared/context/WallpaperContext';

const GlassCard = React.memo(({ children, style, allowOverflow = false }) => {
    // 防御性读取：直接使用 useContext，不会 throw
    const ctx = useContext(WallpaperContext);
    const glassIntensity = ctx?.glassIntensity ?? 85;
    const overflowStyle = allowOverflow ? { overflow: 'visible' } : {};

    if (Platform.OS === 'ios') {
        return (
            <View style={[glassStyles.shadowWrapper, overflowStyle, style]}>
                <BlurView intensity={glassIntensity || 85} tint="systemMaterialLight" style={[glassStyles.card, overflowStyle]}>
                    <View style={[glassStyles.cardInner, overflowStyle]}>
                        {children}
                    </View>
                </BlurView>
            </View>
        );
    }
    return (
        <View style={[glassStyles.shadowWrapper, overflowStyle, style]}>
            <View style={[glassStyles.card, glassStyles.cardAndroid, overflowStyle]}>
                {children}
            </View>
        </View>
    );
});

const glassStyles = StyleSheet.create({
    shadowWrapper: {
        marginBottom: 16,
        // Premium diffuse cold ambient shadow to lift the card
        shadowColor: '#002B5B',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.08,
        shadowRadius: 32,
        elevation: 6,
    },
    card: {
        flex: 1,
        borderRadius: 22,
        overflow: 'hidden',
        // Crisp, highly reflective rim light effect
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.95)',
    },
    cardInner: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 4,
        // Increased from 0.05 to 0.15 to ensure the card remains visible even against dark spots.
        // It provides a "milky-clear" frost without totally washing out the blur.
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    cardAndroid: {
        // Since Android lacks native real-time blur in expo-blur (in some configs), 
        // fallback to a very crisp, elevated white tile with the same premium shadow.
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 1)',
        shadowColor: '#002B5B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 4,
    },
});

export default GlassCard;
