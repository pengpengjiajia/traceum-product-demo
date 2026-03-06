/**
 * BookOpenOverlay.js
 * 
 * 想法册打开动画 — 带弯折的翻页（Page Curl 模拟）
 * 
 * 原理：封面从右到左逐渐被"卷走"
 * - 封面宽度从 100% → 0%（右侧裁剪，左边缘固定 = 书脊）
 * - 折线位置有一条窄的"卷曲边"：带 rotateY + 阴影，模拟纸张弯折
 * - 折线右侧显示出底层的"书页"
 * - 翻完后书页展开为全屏
 */

import React, { useEffect, useRef, useMemo } from 'react';
import {
    View, Text, Image, Animated, Dimensions, StyleSheet, Modal, Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SW, height: SH } = Dimensions.get('window');

// 卷曲边宽度
const CURL_W = 24;

const BookOpenOverlay = ({
    visible,
    book,
    sourceLayout,
    onTransitionEnd,
    onCollapseEnd,
    mode = 'expand',
}) => {
    const flip = useRef(new Animated.Value(0)).current;   // 0→1 翻页（from right to left）
    const spread = useRef(new Animated.Value(0)).current; // 0→1 书页展开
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

            // ① 翻页（800ms，慢慢翻开）
            Animated.timing(flip, {
                toValue: 1,
                duration: 800,
                easing: Easing.bezier(0.4, 0.0, 0.2, 1),
                useNativeDriver: false,
            }).start(() => {
                // ② 书页展开
                Animated.spring(spread, {
                    toValue: 1,
                    tension: 50,
                    friction: 13,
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
                toValue: 0, duration: 250,
                useNativeDriver: false,
            }).start(() => {
                Animated.timing(flip, {
                    toValue: 0, duration: 500,
                    easing: Easing.bezier(0.4, 0.0, 0.2, 1),
                    useNativeDriver: false,
                }).start(() => cbCollapse.current?.());
            });
        }
    }, [visible, mode, sourceLayout]);

    if (!visible || !sourceLayout) return null;

    const { x, y, width, height } = sourceLayout;

    // 标题位置
    const titleEndX = 20 + 36;
    const titleEndY = insets.top + 12;
    const hasImage = bookImages.length > 0;
    const titleStartX = x + 16;
    const titleStartY = y + (hasImage ? 100 : 0) + 16;

    // 折线位置：从右边（width）往左移到 0
    // flip=0 → 折线在 x+width（未翻）
    // flip=1 → 折线在 x（全翻完）
    const foldX = flip.interpolate({
        inputRange: [0, 1],
        outputRange: [x + width, x],
    });

    // 封面可见宽度：从 width → 0
    const coverVisibleW = flip.interpolate({
        inputRange: [0, 1],
        outputRange: [width, 0],
    });

    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent>

            {/* 背景遮罩 */}
            <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, {
                    backgroundColor: '#000',
                    opacity: flip.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0, 0.08, 0.12],
                    }),
                }]}
            />

            {/* ---- 底层书页 — 折线右侧逐渐露出 → 翻完后展开全屏 ---- */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [x, 0],
                    }),
                    top: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [y, 0],
                    }),
                    width: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [width, SW],
                    }),
                    height: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [height, SH],
                    }),
                    borderRadius: spread.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [24, 10, 0],
                    }),
                    backgroundColor: '#F5F5F7',
                    overflow: 'hidden',
                }}
            >
                {/* 书页纹理 */}
                <Animated.View style={{
                    opacity: spread.interpolate({
                        inputRange: [0, 0.3, 0.8],
                        outputRange: [0.5, 0.3, 0],
                        extrapolate: 'clamp',
                    }),
                    paddingTop: 35, paddingHorizontal: 18,
                }}>
                    {[0, 1, 2, 3, 4, 5, 6].map(i => (
                        <View key={i} style={{
                            height: StyleSheet.hairlineWidth,
                            backgroundColor: 'rgba(0,0,0,0.06)',
                            marginBottom: 14,
                        }} />
                    ))}
                </Animated.View>
            </Animated.View>

            {/* ★★★ 封面 — 从右到左裁剪（模拟翻页） ★★★ */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: coverVisibleW,
                    height: height,
                    overflow: 'hidden', // 右侧裁剪
                    borderTopLeftRadius: 24,
                    borderBottomLeftRadius: 24,
                    borderTopRightRadius: flip.interpolate({
                        inputRange: [0, 0.1],
                        outputRange: [24, 0],
                        extrapolate: 'clamp',
                    }),
                    borderBottomRightRadius: flip.interpolate({
                        inputRange: [0, 0.1],
                        outputRange: [24, 0],
                        extrapolate: 'clamp',
                    }),
                }}
            >
                {/* 封面内容（定宽，不随裁剪缩放） */}
                <View style={{
                    width: width, // 固定为原始卡片宽度
                    height: height,
                    backgroundColor: '#FFF',
                    borderRadius: 24,
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.03)',
                    overflow: 'hidden',
                }}>
                    {hasImage && (
                        <Image
                            source={{ uri: bookImages[0] }}
                            style={{ width: '100%', height: 100, backgroundColor: '#F0F0F0' }}
                            resizeMode="cover"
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
                </View>
            </Animated.View>

            {/* ★ 卷曲边 — 在折线位置，模拟纸张弯折 ★ */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: Animated.subtract(foldX, CURL_W),
                    top: y + 4,
                    width: CURL_W,
                    height: height - 8,
                    // 翻开前不显示，翻到一定程度出现，翻完消失
                    opacity: flip.interpolate({
                        inputRange: [0, 0.05, 0.9, 1],
                        outputRange: [0, 0.9, 0.7, 0],
                    }),
                    transform: [
                        { perspective: 200 },
                        {
                            rotateY: flip.interpolate({
                                inputRange: [0, 0.5, 1],
                                outputRange: ['0deg', '35deg', '20deg'],
                            }),
                        },
                    ],
                }}
            >
                {/* 卷曲部分的渐变 — 左侧亮（纸面），右侧暗（阴影） */}
                <LinearGradient
                    colors={['rgba(255,255,255,0.9)', 'rgba(200,200,200,0.7)', 'rgba(180,180,180,0.4)']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{ flex: 1, borderRadius: 2 }}
                />
            </Animated.View>

            {/* 折线阴影 — 在卷曲边左侧（落在书页上的阴影） */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: Animated.subtract(foldX, CURL_W - 4),
                    top: y + 2,
                    width: 12,
                    height: height - 4,
                    opacity: flip.interpolate({
                        inputRange: [0, 0.05, 0.85, 1],
                        outputRange: [0, 0.5, 0.3, 0],
                    }),
                }}
            >
                <LinearGradient
                    colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0)']}
                    start={{ x: 1, y: 0.5 }}
                    end={{ x: 0, y: 0.5 }}
                    style={{ flex: 1 }}
                />
            </Animated.View>

            {/* 标题飘到左上角 */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [titleStartX, titleEndX],
                    }),
                    top: spread.interpolate({
                        inputRange: [0, 1],
                        outputRange: [titleStartY, titleEndY],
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
                            inputRange: [0, 1],
                            outputRange: [18, 22],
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
