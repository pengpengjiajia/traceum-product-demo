/**
 * PileSpreadOverlay.js
 * 
 * Procreate-style 堆展开过渡动画：
 * 点击堆 → 堆叠的卡片扇形展开 → 自动导航进入堆
 * 返回时 → 卡片收回堆叠 → 完成返回
 * 
 * 这是一个 **过渡动画**，不是交互面板 — 用户只需点击一次。
 */

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import {
    View, Text, Animated, Dimensions, StyleSheet, Modal,
} from 'react-native';
import { BlurView } from 'expo-blur';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CARD_W = SCREEN_WIDTH * 0.38;
const CARD_H = 120;

const PileSpreadOverlay = ({
    visible,
    pile,
    childItems = [],
    sourceLayout,
    onTransitionEnd, // 展开动画结束后的回调（导航进入）
    onCollapseEnd,   // 收回动画结束后的回调
    mode = 'expand',  // 'expand' | 'collapse'
}) => {
    const progress = useRef(new Animated.Value(0)).current;
    const displayCount = Math.min(childItems.length, 5);
    const hasRun = useRef(false);

    // 计算每张卡片的目标散开位置（从堆中心扇形散开）
    const cardLayouts = useMemo(() => {
        if (!sourceLayout || displayCount === 0) return [];

        const cx = sourceLayout.x + sourceLayout.width / 2;
        const cy = sourceLayout.y + sourceLayout.height / 2;
        const layouts = [];

        // 扇形排布，中心点在堆位置
        const spreadRadius = 140; // 散开半径
        const angleStep = displayCount === 1 ? 0 : Math.PI * 0.8 / (displayCount - 1);
        const startAngle = -Math.PI * 0.4; // 从左上到右下

        for (let i = 0; i < displayCount; i++) {
            const angle = displayCount === 1 ? 0 : startAngle + i * angleStep;
            const tx = cx + Math.sin(angle) * spreadRadius - CARD_W / 2;
            const ty = cy + Math.cos(angle) * (spreadRadius * 0.6) - CARD_H / 2;

            // 堆叠时每张卡的初始偏移和旋转（模拟堆叠效果）
            const stackOffsetX = (i - displayCount / 2) * 3;
            const stackOffsetY = -i * 2;
            const stackRotate = ((i % 2 === 0 ? -1 : 1) * (3 + i * 2));

            layouts.push({
                // 堆叠态（初始）
                startX: cx - CARD_W / 2 + stackOffsetX,
                startY: cy - CARD_H / 2 + stackOffsetY,
                startRotate: stackRotate,
                startScale: 0.85 - i * 0.05,
                // 散开态（目标）
                endX: tx,
                endY: ty,
                endRotate: (i % 2 === 0 ? -1 : 1) * (2 + i),
                endScale: 1,
            });
        }
        return layouts;
    }, [sourceLayout, displayCount]);

    // ---- 展开动画 ----
    useEffect(() => {
        if (!visible || !sourceLayout || displayCount === 0) return;

        if (mode === 'expand' && !hasRun.current) {
            hasRun.current = true;
            progress.setValue(0);

            // 卡片从堆叠状态散开
            Animated.spring(progress, {
                toValue: 1,
                tension: 65,
                friction: 9,
                useNativeDriver: false,
            }).start(() => {
                // 散开动画完成 → 短暂停留让用户看到效果 → 触发导航
                setTimeout(() => {
                    onTransitionEnd?.();
                }, 200);
            });
        }

        if (mode === 'collapse') {
            hasRun.current = false;
            progress.setValue(1);

            Animated.timing(progress, {
                toValue: 0,
                duration: 300,
                useNativeDriver: false,
            }).start(() => {
                onCollapseEnd?.();
            });
        }
    }, [visible, mode, sourceLayout, displayCount]);

    if (!visible || !sourceLayout || cardLayouts.length === 0) return null;

    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
            {/* 半透明背景 */}
            <Animated.View style={[StyleSheet.absoluteFill, {
                opacity: progress.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, 0.6, 0.7],
                }),
            }]}>
                <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} />
            </Animated.View>

            {/* 堆标题 — 淡入 */}
            <Animated.View style={[
                styles.titleWrap,
                {
                    opacity: progress.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0, 0.5, 1],
                    }),
                    transform: [{
                        translateY: progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-30, 0],
                        }),
                    }],
                },
            ]}>
                <Text style={styles.titleText}>
                    {pile?.type === 'book' ? '📖 ' : ''}{pile?.title}
                </Text>
            </Animated.View>

            {/* 散开的卡片 */}
            {cardLayouts.map((layout, i) => {
                const item = childItems[i];
                if (!item) return null;

                return (
                    <Animated.View
                        key={item.id || i}
                        pointerEvents="none"
                        style={{
                            position: 'absolute',
                            width: CARD_W,
                            height: CARD_H,
                            left: progress.interpolate({
                                inputRange: [0, 1],
                                outputRange: [layout.startX, layout.endX],
                            }),
                            top: progress.interpolate({
                                inputRange: [0, 1],
                                outputRange: [layout.startY, layout.endY],
                            }),
                            opacity: progress.interpolate({
                                inputRange: [0, 0.15, 1],
                                outputRange: [0.3, 0.8, 1],
                            }),
                            transform: [
                                {
                                    scale: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [layout.startScale, layout.endScale],
                                    }),
                                },
                                {
                                    rotate: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [`${layout.startRotate}deg`, `${layout.endRotate}deg`],
                                    }),
                                },
                            ],
                            backgroundColor: '#FFF',
                            borderRadius: 14,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 6 },
                            shadowOpacity: 0.12,
                            shadowRadius: 16,
                            elevation: 6 + i,
                            overflow: 'hidden',
                        }}
                    >
                        {/* 颜色顶条 */}
                        {item.color && (
                            <View style={{
                                height: 3,
                                backgroundColor: item.color_hex || '#6366F1',
                            }} />
                        )}
                        <View style={{ padding: 10, flex: 1 }}>
                            <Text style={styles.cardTitle} numberOfLines={2}>
                                {item.title || '无题'}
                            </Text>
                            {item.content ? (
                                <Text style={styles.cardContent} numberOfLines={2}>
                                    {item.content}
                                </Text>
                            ) : null}
                        </View>
                    </Animated.View>
                );
            })}
        </Modal>
    );
};

const styles = StyleSheet.create({
    titleWrap: {
        position: 'absolute',
        top: SCREEN_HEIGHT * 0.08,
        left: 0, right: 0,
        alignItems: 'center',
        zIndex: 999,
    },
    titleText: {
        fontSize: 22,
        fontWeight: '700',
        color: '#FFF',
        textShadowColor: 'rgba(0,0,0,0.35)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    cardTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1C1C1E',
        lineHeight: 18,
        marginBottom: 3,
    },
    cardContent: {
        fontSize: 11,
        color: '#888',
        lineHeight: 15,
    },
});

export default PileSpreadOverlay;
