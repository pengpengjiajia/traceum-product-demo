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

const GlassCard = ({ children, style }) => {
    if (Platform.OS === 'ios') {
        return (
            <BlurView intensity={60} tint="light" style={[glassStyles.card, style]}>
                <View style={glassStyles.cardInner}>
                    {children}
                </View>
            </BlurView>
        );
    }
    return (
        <View style={[glassStyles.card, glassStyles.cardAndroid, style]}>
            {children}
        </View>
    );
};

const glassStyles = StyleSheet.create({
    card: {
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.7)',
    },
    cardInner: {
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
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
