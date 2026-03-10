/**
 * GlassCard - 毛玻璃卡片组件
 * 
 * iOS: 使用 BlurView 实现真实毛玻璃效果
 * Android: 使用半透明白色背景 + 阴影模拟
 * 
 * 使用方：DaseinView, VisionDetailModal, 以及需要毛玻璃卡片的任何组件
 */

import React from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useWallpaper } from '@shared/context/WallpaperContext';

const GlassCard = ({ children, style }) => {
    const { glassIntensity } = useWallpaper();

    if (Platform.OS === 'ios') {
        return (
            <View style={[glassStyles.shadowWrapper, style]}>
                <BlurView intensity={glassIntensity || 75} tint="light" style={glassStyles.card}>
                    <View style={glassStyles.cardInner}>
                        {children}
                    </View>
                </BlurView>
            </View>
        );
    }
    return (
        <View style={[glassStyles.shadowWrapper, style]}>
            <View style={[glassStyles.card, glassStyles.cardAndroid]}>
                {children}
            </View>
        </View>
    );
};

const glassStyles = StyleSheet.create({
    shadowWrapper: {
        marginBottom: 16,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05, // Dialed back from 0.1, but higher than original 0.04
        shadowRadius: 24, // Softer and more diffuse
        elevation: 4,
    },
    card: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth, // Back to subtle hairlineWidth
        borderColor: 'rgba(255, 255, 255, 0.7)', // Not pure white, but slightly prominent
    },
    cardInner: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.35)',
    },
    cardAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
});

export default GlassCard;
