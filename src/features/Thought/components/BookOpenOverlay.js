/**
 * BookOpenOverlay.js
 *
 * 想法册打开动画 — 3D Book-Reveal (精简版)
 *
 * 两阶段：
 *   flip   (0→1, 600ms)  — 封面以左侧为轴 3D 翻开 + 高光扫过
 *   spread (0→1, spring)  — 书页展开全屏 + 标题飘移
 */

import React, { useEffect, useRef, useMemo } from 'react';
import {
    View, Text, Animated, Dimensions, StyleSheet, Modal, Easing,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

const { width: SW, height: SH } = Dimensions.get('window');

const BookOpenOverlay = ({
    visible,
    book,
    sourceLayout,
    onTransitionEnd,
    onCollapseEnd,
    mode = 'expand',
}) => {
    const flip = useRef(new Animated.Value(0)).current;
    const spread = useRef(new Animated.Value(0)).current;
    const hasRun = useRef(false);
    const insets = useSafeAreaInsets();

    const cbEnd = useRef(onTransitionEnd);
    const cbCollapse = useRef(onCollapseEnd);
    cbEnd.current = onTransitionEnd;
    cbCollapse.current = onCollapseEnd;

    const bookImages = useMemo(() => {
        if (!book?.images) return [];
        if (typeof book.images === 'string') {
            try { return JSON.parse(book.images); } catch { return []; }
        }
        return book.images;
    }, [book?.images]);

    useEffect(() => { if (!visible) hasRun.current = false; }, [visible]);

    useEffect(() => {
        if (!visible || !sourceLayout) return;

        if (mode === 'expand' && !hasRun.current) {
            hasRun.current = true;
            flip.setValue(0);
            spread.setValue(0);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            // ① 翻页 600ms
            Animated.timing(flip, {
                toValue: 1,
                duration: 600,
                easing: Easing.bezier(0.4, 0.0, 0.2, 1),
                useNativeDriver: false,
            }).start(() => {
                // ② 书页展开
                Animated.spring(spread, {
                    toValue: 1,
                    damping: 20,
                    stiffness: 180,
                    mass: 0.8,
                    useNativeDriver: false,
                }).start(({ finished }) => {
                    if (finished) setTimeout(() => cbEnd.current?.(), 30);
                });
            });
        }

        if (mode === 'collapse') {
            hasRun.current = false;
            flip.setValue(1);
            spread.setValue(1);

            Animated.timing(spread, {
                toValue: 0, duration: 200,
                useNativeDriver: false,
            }).start(() => {
                Animated.timing(flip, {
                    toValue: 0, duration: 400,
                    easing: Easing.bezier(0.4, 0.0, 0.2, 1),
                    useNativeDriver: false,
                }).start(() => cbCollapse.current?.());
            });
        }
    }, [visible, mode, sourceLayout]);

    if (!visible || !sourceLayout) return null;

    const { x, y, width, height } = sourceLayout;
    const hasImage = bookImages.length > 0;

    // ── flip 插值 ──
    const flipRotateY = flip.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '-90deg'],
    });
    const flipOpacity = flip.interpolate({
        inputRange: [0, 0.6, 0.85, 1],
        outputRange: [1, 1, 0.3, 0],
    });
    const flipShadow = flip.interpolate({
        inputRange: [0, 0.3, 0.7, 1],
        outputRange: [0, 0.25, 0.1, 0],
    });
    // 高光扫过（复用 flip 值，无额外动画值）
    const highlightX = flip.interpolate({
        inputRange: [0, 0.4],
        outputRange: [-width * 0.3, width * 1.2],
        extrapolate: 'clamp',
    });
    const highlightOpacity = flip.interpolate({
        inputRange: [0, 0.1, 0.35, 0.45],
        outputRange: [0, 0.35, 0.2, 0],
        extrapolate: 'clamp',
    });

    // ── spread 插值 ──
    const pageLeft = spread.interpolate({
        inputRange: [0, 1], outputRange: [x, 0],
    });
    const pageTop = spread.interpolate({
        inputRange: [0, 1], outputRange: [y, 0],
    });
    const pageW = spread.interpolate({
        inputRange: [0, 1], outputRange: [width, SW],
    });
    const pageH = spread.interpolate({
        inputRange: [0, 1], outputRange: [height, SH],
    });
    const pageRadius = spread.interpolate({
        inputRange: [0, 0.5, 1], outputRange: [24, 10, 0],
    });
    const overlayBg = flip.interpolate({
        inputRange: [0, 0.5, 1], outputRange: [0, 0.06, 0.12],
    });

    // 标题
    const titleEndX = 20 + 36;
    const titleEndY = insets.top + 12;
    const titleStartX = x + 16;
    const titleStartY = y + (hasImage ? 100 : 0) + 16;

    // 书页纹理：交错出现
    const makeLineStyle = (i) => ({
        opacity: spread.interpolate({
            inputRange: [0, 0.2 + i * 0.06, 0.5 + i * 0.05],
            outputRange: [0, 0, 0.4],
            extrapolate: 'clamp',
        }),
        transform: [{
            translateY: spread.interpolate({
                inputRange: [0, 0.2 + i * 0.06, 0.6 + i * 0.04],
                outputRange: [12, 12, 0],
                extrapolate: 'clamp',
            }),
        }],
    });

    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent>

            {/* 遮罩 */}
            <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: overlayBg }]}
            />

            {/* 底层书页 */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: pageLeft, top: pageTop,
                    width: pageW, height: pageH,
                    borderRadius: pageRadius,
                    backgroundColor: '#F5F5F7',
                    overflow: 'hidden',
                }}
            >
                <Animated.View style={{ paddingTop: 35, paddingHorizontal: 18 }}>
                    {[0, 1, 2, 3, 4, 5, 6].map(i => (
                        <Animated.View
                            key={i}
                            style={[{
                                height: StyleSheet.hairlineWidth * 2,
                                backgroundColor: 'rgba(0,0,0,0.06)',
                                marginBottom: 14,
                            }, makeLineStyle(i)]}
                        />
                    ))}
                </Animated.View>
            </Animated.View>

            {/* ★ 封面 — 3D 透视翻转 ★ */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: x, top: y,
                    width: width, height: height,
                    opacity: flipOpacity,
                    transform: [
                        { perspective: 800 },
                        { translateX: -width / 2 },
                        { rotateY: flipRotateY },
                        { translateX: width / 2 },
                    ],
                }}
            >
                <View style={{
                    flex: 1, borderRadius: 24,
                    backgroundColor: '#FFF',
                    borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)',
                    overflow: 'hidden',
                }}>
                    {hasImage && (
                        <Image
                            source={bookImages[0]}
                            style={{ width: '100%', height: 100, backgroundColor: '#F0F0F0' }}
                            contentFit="cover"
                        />
                    )}
                    <View style={{ padding: 16, flex: 1, justifyContent: 'space-between' }}>
                        <Text style={styles.coverTitle} numberOfLines={2}>
                            {book?.title}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <View style={styles.coverIcon}>
                                <Ionicons name="book-outline" size={14} color="#D97706" />
                            </View>
                            {(book?.child_count || 0) > 0 && (
                                <View style={{ paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#F0F0F0', borderRadius: 8 }}>
                                    <Text style={{ fontSize: 11, color: '#8E8E93' }}>
                                        {book.child_count} 项
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* 高光扫过 */}
                    <Animated.View
                        pointerEvents="none"
                        style={{
                            ...StyleSheet.absoluteFillObject,
                            opacity: highlightOpacity,
                            transform: [{ translateX: highlightX }],
                        }}
                    >
                        <LinearGradient
                            colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']}
                            start={{ x: 0, y: 0.3 }}
                            end={{ x: 1, y: 0.7 }}
                            style={{ flex: 1, width: width * 0.35 }}
                        />
                    </Animated.View>
                </View>

                {/* 翻页投影 */}
                <Animated.View
                    style={{
                        position: 'absolute', right: -6, top: 4,
                        width: 12, height: height - 8,
                        opacity: flipShadow,
                    }}
                >
                    <LinearGradient
                        colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0)']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={{ flex: 1 }}
                    />
                </Animated.View>
            </Animated.View>

            {/* 标题飘到左上角 */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: spread.interpolate({
                        inputRange: [0, 1], outputRange: [titleStartX, titleEndX],
                    }),
                    top: spread.interpolate({
                        inputRange: [0, 1], outputRange: [titleStartY, titleEndY],
                    }),
                    opacity: flip.interpolate({
                        inputRange: [0, 0.7, 1],
                        outputRange: [0, 0, 1],
                        extrapolate: 'clamp',
                    }),
                }}
            >
                <Animated.Text
                    style={{
                        fontSize: spread.interpolate({
                            inputRange: [0, 1], outputRange: [18, 22],
                        }),
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: '#1C1C1E',
                        letterSpacing: -0.5,
                    }}
                    numberOfLines={1}
                >
                    📖 {book?.title}
                </Animated.Text>
            </Animated.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    coverTitle: {
        fontSize: 18,
        fontFamily: 'NotoSerifSC_700Bold',
        color: '#1C1C1E',
        lineHeight: 26,
    },
    coverIcon: {
        width: 28, height: 28, borderRadius: 8,
        backgroundColor: 'rgba(217,119,6,0.08)',
        alignItems: 'center', justifyContent: 'center',
    },
});

export default BookOpenOverlay;
