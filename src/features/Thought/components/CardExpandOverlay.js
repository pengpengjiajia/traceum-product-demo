/**
 * CardExpandOverlay — 想法卡片「景深拉近」过渡动画
 *
 * 设计理念：模拟「从墙上摘下一张便签，拉到眼前」
 *   1. 景深失焦 — 背景 BlurView + 变暗（单反 Bokeh 效果）
 *   2. 空间拉近 — 卡片从原位 spring 放大到全屏
 *   3. 阴影加深 — 卡片「脱离」背景，悬浮感
 *   4. 图钉隐退 — 展开时图钉淡出
 *
 * 技术说明：
 *   BlurView 的 intensity 不支持 Animated 驱动
 *   → 使用固定 intensity + 动画 opacity 实现渐进模糊效果
 */

import React, { useEffect, useRef, useMemo } from 'react';
import {
    View, Text, Animated, Easing,
    Dimensions, StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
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
    // 背景景深层 opacity（JS driver — 控制 blur 可见性）
    const bgOpacity = useRef(new Animated.Value(0)).current;

    // 预计算 transform 参数
    const transforms = useMemo(() => {
        if (!sourceRect) return null;

        const scaleX = sourceRect.width / SCREEN_W;
        const scaleY = sourceRect.height / SCREEN_H;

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
            bgOpacity.setValue(0);

            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            Animated.parallel([
                // 卡片展开 — 精密弹性
                Animated.spring(progress, {
                    toValue: 1,
                    damping: 26,
                    stiffness: 280,
                    mass: 0.75,
                    useNativeDriver: true,
                }),
                // 景深层渐入
                Animated.timing(bgOpacity, {
                    toValue: 1,
                    duration: 350,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: false,  // BlurView 子层需要 JS driver
                }),
            ]).start(({ finished }) => {
                if (finished) onExpandEnd?.();
            });
        } else {
            progress.setValue(1);
            bgOpacity.setValue(1);

            Animated.parallel([
                // 卡片收回
                Animated.spring(progress, {
                    toValue: 0,
                    damping: 28,
                    stiffness: 320,
                    mass: 0.7,
                    useNativeDriver: true,
                }),
                // 景深层渐出
                Animated.timing(bgOpacity, {
                    toValue: 0,
                    duration: 280,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: false,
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

    // 阴影深度：展开中段最深（脱离感），全屏时正常
    const shadowOpacity = progress.interpolate({
        inputRange: [0, 0.4, 1],
        outputRange: [0.08, 0.28, 0.12],
    });

    // 图钉在展开初期迅速淡出
    const pinOpacity = progress.interpolate({
        inputRange: [0, 0.15],
        outputRange: [1, 0],
        extrapolate: 'clamp',
    });

    // 内容在接近全屏时淡出
    const contentOpacity = progress.interpolate({
        inputRange: [0, 0.8, 1],
        outputRange: [1, 1, 0],
    });

    const CARD_RADIUS = 24;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* ── 景深层：毛玻璃 + 暗化叠加 ── */}
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: bgOpacity }]}>
                {/* 毛玻璃 — 固定 intensity，通过外层 opacity 控制 */}
                <BlurView
                    intensity={40}
                    tint="dark"
                    style={StyleSheet.absoluteFill}
                />
                {/* 额外暗化层 */}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} />
            </Animated.View>

            {/* ── 悬浮卡片 ── */}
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
                    // 动态阴影 — 展开中段最深，全屏回落
                    shadowColor: '#002B5B',
                    shadowOffset: { width: 0, height: 20 },
                    shadowOpacity,
                    shadowRadius: 48,
                    elevation: 24,
                }}
            >
                {/* 灵魂色顶条 */}
                {soulAttr && (
                    <View style={{
                        height: 4,
                        backgroundColor: soulAttr.color,
                    }} />
                )}

                {/* 内容区域 */}
                <Animated.View style={{
                    width: sourceRect.width,
                    padding: 16,
                    opacity: contentOpacity,
                }}>
                    {/* 图钉 — 展开时「拔出」淡出 */}
                    {item?.is_pinned === 1 && (
                        <Animated.View style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            opacity: pinOpacity,
                        }}>
                            <View style={{
                                width: 10, height: 10, borderRadius: 5,
                                backgroundColor: '#E53935',
                                shadowColor: '#E53935',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: 0.4,
                                shadowRadius: 3,
                            }} />
                        </Animated.View>
                    )}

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
