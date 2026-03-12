/**
 * CardExpandOverlay — 想法/日记卡片展开/收缩全屏过渡动画
 *
 * 优化版：全部使用 transform (translate + scale) 实现
 * → useNativeDriver: true → 原生线程 60fps，零 JS 卡顿
 *
 * 原理：
 *   卡片始终渲染为「全屏尺寸 (SCREEN_W × SCREEN_H)」
 *   初始状态通过 translateX/Y + scaleX/Y 把它缩至原始卡片的位置和大小
 *   展开 = 把 translate → 0, scale → 1
 */

import React, { useEffect, useRef, useMemo } from 'react';
import {
    View, Text, Animated, Easing,
    Dimensions, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { getSoulAttribute } from '@shared/theme/constants';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const CardExpandOverlay = ({
    visible,
    sourceRect,          // { x, y, width, height }
    item,                // 想法数据
    mode = 'expand',     // 'expand' | 'collapse'
    onExpandEnd,
    onCollapseEnd,
}) => {
    const insets = useSafeAreaInsets();

    // 单一进度值 0 → 1 (collapsed → expanded)
    const progress = useRef(new Animated.Value(0)).current;
    // 遮罩不透明度 (native driver)
    const overlayAnim = useRef(new Animated.Value(0)).current;

    // 预计算 transform 参数
    const transforms = useMemo(() => {
        if (!sourceRect) return null;

        const scaleX = sourceRect.width / SCREEN_W;
        const scaleY = sourceRect.height / SCREEN_H;

        // 缩放锚点修正：scale 以 center 为基准
        // 卡片全屏时 center = (SCREEN_W/2, SCREEN_H/2)
        // 目标位置 center = (sourceRect.x + sourceRect.width/2, sourceRect.y + sourceRect.height/2)
        const targetCenterX = sourceRect.x + sourceRect.width / 2;
        const targetCenterY = sourceRect.y + sourceRect.height / 2;
        const translateX = targetCenterX - SCREEN_W / 2;
        const translateY = targetCenterY - SCREEN_H / 2;

        return { scaleX, scaleY, translateX, translateY };
    }, [sourceRect]);

    useEffect(() => {
        if (!visible || !sourceRect || !transforms) return;

        if (mode === 'expand') {
            progress.setValue(0);
            overlayAnim.setValue(0);

            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            // 一次 spring 完成全部展开
            Animated.parallel([
                Animated.spring(progress, {
                    toValue: 1,
                    damping: 28,
                    stiffness: 300,
                    mass: 0.8,
                    useNativeDriver: true,
                }),
                Animated.timing(overlayAnim, {
                    toValue: 0.3,
                    duration: 300,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
            ]).start(({ finished }) => {
                if (finished) onExpandEnd?.();
            });
        } else {
            progress.setValue(1);
            overlayAnim.setValue(0.3);

            Animated.parallel([
                Animated.spring(progress, {
                    toValue: 0,
                    damping: 30,
                    stiffness: 340,
                    mass: 0.7,
                    useNativeDriver: true,
                }),
                Animated.timing(overlayAnim, {
                    toValue: 0,
                    duration: 250,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                }),
            ]).start(({ finished }) => {
                if (finished) onCollapseEnd?.();
            });
        }
    }, [visible, mode]);

    if (!visible || !sourceRect || !transforms) return null;

    const soulAttr = item?.color ? getSoulAttribute(item.color) : null;
    const contentText = item?.content?.replace(/<[^>]*>/g, '').substring(0, 150) || '';

    // === Transform 插值 ===
    const animTranslateX = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [transforms.translateX, 0],
    });
    const animTranslateY = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [transforms.translateY, 0],
    });
    const animScaleX = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [transforms.scaleX, 1],
    });
    const animScaleY = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [transforms.scaleY, 1],
    });

    // 圆角不支持 native driver，但我们可以用 borderRadius 常量 + opacity 模拟
    // 实际上 borderRadius 不影响流畅度，可以接受固定值
    const CARD_RADIUS = 24;

    // 内容透明度：展开到 85% 时开始渐隐
    const contentOpacity = progress.interpolate({
        inputRange: [0, 0.8, 1],
        outputRange: [1, 1, 0],
    });

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* 半透明背景遮罩 */}
            <Animated.View
                style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: '#000', opacity: overlayAnim },
                ]}
            />

            {/* 展开的卡片 — 始终全屏尺寸，通过 transform 缩至原位 */}
            <Animated.View
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: SCREEN_W,
                    height: SCREEN_H,
                    backgroundColor: '#FFFFFF',
                    borderRadius: CARD_RADIUS,
                    overflow: 'hidden',
                    transform: [
                        { translateX: animTranslateX },
                        { translateY: animTranslateY },
                        { scaleX: animScaleX },
                        { scaleY: animScaleY },
                    ],
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 16 },
                    shadowOpacity: 0.15,
                    shadowRadius: 40,
                    elevation: 16,
                }}
            >
                {/* 灵魂属性色条 */}
                {soulAttr && (
                    <View style={{
                        height: 4,
                        backgroundColor: soulAttr.color,
                    }} />
                )}

                {/* 内容区域 — 固定在原始卡片宽度内，防止缩放时文字变形 */}
                <Animated.View style={{
                    width: sourceRect.width,
                    padding: 16,
                    opacity: contentOpacity,
                }}>
                    {/* 灵魂标签 */}
                    {soulAttr && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                            <View style={{
                                width: 8, height: 8, borderRadius: 4,
                                backgroundColor: soulAttr.color, marginRight: 6,
                            }} />
                            <Text style={{ fontSize: 11, color: soulAttr.color }}>
                                {soulAttr.label}
                            </Text>
                        </View>
                    )}

                    {/* 标题 */}
                    <Text style={{
                        fontSize: 18,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: '#1A1A1A',
                        lineHeight: 26,
                        letterSpacing: 0.2,
                        marginBottom: 10,
                    }}>
                        {item?.title || '无题'}
                    </Text>

                    {/* 内容预览 */}
                    {contentText ? (
                        <Text
                            style={{
                                fontSize: 14,
                                color: '#4A4A4A',
                                lineHeight: 22,
                                marginBottom: 14,
                            }}
                            numberOfLines={6}
                        >
                            {contentText}
                        </Text>
                    ) : null}

                    {/* 日期 */}
                    <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        opacity: 0.7,
                    }}>
                        <Ionicons name="time-outline" size={12} color="#8E8E93" />
                        <Text style={{ fontSize: 11, color: '#8E8E93', marginLeft: 6, letterSpacing: 0.5 }}>
                            {item?.date || ''}
                        </Text>
                    </View>
                </Animated.View>
            </Animated.View>
        </View>
    );
};

export default CardExpandOverlay;
