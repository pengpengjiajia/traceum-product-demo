/**
 * PileDiffuserOverlay — 白板堆物理扩散器（重写）
 *
 * 长按白板缩略图后触发：
 * - 长按的白板（第0张）从原位飞出
 * - 其余白板从屏幕右侧飞入，依次叠在下方
 * - 顶部浮动「管理白板」胶囊
 * - 点击任意白板 → 跳转；点击蒙层 → 关闭
 *
 * 用法：
 *   <PileDiffuserOverlay
 *     visible={bool}
 *     piles={pinnedPiles}          // 完整 pile 对象数组，第0个 = 长按的那个
 *     onClose={fn}
 *     onPilePress={fn(pile)}
 *     onManagePiles={fn}
 *     isDark={bool}
 *     ac={adaptiveColors}
 *   />
 */

import React, { useEffect, useRef, useCallback } from 'react';
import {
    View, Text, Modal, Animated, StyleSheet, ScrollView,
    TouchableWithoutFeedback, Platform, Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Bounceable from '@shared/components/ui/Bounceable';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ── 迷你白板缩略图（内联，同 LinkedThoughtsSection 里的 MiniWhiteboard）──────
const THUMB_W = SCREEN_W - 64;
const THUMB_H = 170;
const MINI_CARD_W = 170;

const PileThumbnail = React.memo(({ pile, onPress, isDark }) => {
    const allCards = pile?.recentChildren || [];

    const cards = allCards.map((c, idx) => {
        const preview = (c.content || '').replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60);
        let rawX, rawY;
        if (c.board_x != null && c.board_y != null) {
            rawX = c.board_x; rawY = c.board_y;
        } else {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            rawX = col * 200; rawY = row * 180;
        }
        let h = 70;
        if (preview.length > 30) h += 18;
        if (preview.length > 60) h += 14;
        return { ...c, _x: rawX, _y: rawY, _h: h, _preview: preview };
    });

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of cards) {
        if (c._x < minX) minX = c._x;
        if (c._y < minY) minY = c._y;
        if (c._x + MINI_CARD_W > maxX) maxX = c._x + MINI_CARD_W;
        if (c._y + c._h > maxY) maxY = c._y + c._h;
    }
    const pad = 20;
    const contentW = (maxX - minX) + pad * 2;
    const contentH = (maxY - minY) + pad * 2;
    const scale = Math.min(THUMB_W / contentW, THUMB_H / contentH, 0.6);
    const offsetX = (THUMB_W - contentW * scale) / 2;
    const offsetY = (THUMB_H - contentH * scale) / 2;

    return (
        <Bounceable onPress={onPress} scaleTo={0.97}>
            {/* P0 Premium Float — 3层阴影 */}
            <View style={[s.thumbShadow3, isDark && { shadowOpacity: 0.09 }]}>
            <View style={[s.thumbShadow2, isDark && { shadowOpacity: 0.12 }]}>
            <View style={[s.thumbInner, isDark && s.thumbInnerDark]}>
                {/* Rim Light */}
                <View style={[StyleSheet.absoluteFill, s.rimLight, isDark && s.rimLightDark]} pointerEvents="none" />

                {/* 卡片散点 */}
                {cards.map(c => {
                    const sx = (c._x - minX + pad) * scale + offsetX;
                    const sy = (c._y - minY + pad) * scale + offsetY;
                    return (
                        <View key={c.id} style={{
                            position: 'absolute', left: sx, top: sy,
                            width: MINI_CARD_W * scale, height: c._h * scale,
                            backgroundColor: isDark ? '#3A3A3C' : '#FFFFFF',
                            borderRadius: 8 * scale,
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                            overflow: 'hidden', padding: 6 * scale,
                        }}>
                            <Text style={{
                                fontSize: 10 * scale, fontWeight: '700',
                                color: isDark ? '#E5E5EA' : '#1C1C1E',
                                letterSpacing: -0.2,
                            }} numberOfLines={2}>{c.title || '无标题'}</Text>
                            {c._preview ? (
                                <Text style={{
                                    fontSize: 8.5 * scale, color: isDark ? '#8E8E93' : '#636366',
                                    marginTop: 2 * scale,
                                }} numberOfLines={2}>{c._preview}</Text>
                            ) : null}
                        </View>
                    );
                })}

                {/* 左上角标题胶囊 */}
                <View style={s.titleCapsule}>
                    <Text style={[s.titleCapsuleText, isDark && { color: '#E5E5EA' }]} numberOfLines={1}>
                        {pile.title}
                    </Text>
                </View>

                {/* 右下角计数 */}
                <View style={s.countBadge}>
                    <Text style={[s.countText, isDark && { color: '#AEAEB2' }]}>
                        {allCards.length} 卡片
                    </Text>
                </View>
            </View>
            </View>
            </View>
        </Bounceable>
    );
});
PileThumbnail.displayName = 'PileThumbnail';

// ── 主组件 ──────────────────────────────────────────────────────────────────
const PileDiffuserOverlay = ({
    visible,
    piles = [],
    originRect = null, // { x, y, width, height } — 被长按白板的屏幕坐标
    onClose,
    onPilePress,
    onManagePiles,
    isDark = false,
}) => {
    const backdropAnim = useRef(new Animated.Value(0)).current;
    const manageAnim   = useRef(new Animated.Value(0)).current;

    // 每个 pile: { x, y } — 两轴动画（card[0] 用全部，card[1+] 只用 x）
    const pileAnims = useRef([]);
    if (pileAnims.current.length !== piles.length) {
        pileAnims.current = piles.map(() => ({
            x: new Animated.Value(SCREEN_W),
            y: new Animated.Value(0),
            opacity: new Animated.Value(0),
        }));
    }

    // ── 入场 ──
    useEffect(() => {
        if (!visible) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        // 计算 card[0] 的初始偏移（从屏幕上的原始位置 → 列表中的自然位置）
        // 自然位置 ≈ paddingTop(60) + manage行高(~66+20) ≈ y = 146 on iOS
        // x 方向：list 居中对齐，起点 = 32px from left → 原始 x 差值
        const NATURAL_Y0 = (Platform.OS === 'ios' ? 60 : 40) + 86; // 容器顶 + manage区高度
        const NATURAL_X0 = (SCREEN_W - THUMB_W) / 2;               // 等于 32px

        const initX0 = originRect ? (originRect.x - NATURAL_X0) : SCREEN_W;
        const initY0 = originRect ? (originRect.y - NATURAL_Y0) : 0;

        // 重置所有动画值
        if (pileAnims.current[0]) {
            pileAnims.current[0].x.setValue(initX0);
            pileAnims.current[0].y.setValue(initY0);
            pileAnims.current[0].opacity.setValue(originRect ? 1 : 0); // 有原始位置则直接显示
        }
        pileAnims.current.slice(1).forEach(a => {
            a.x.setValue(SCREEN_W);
            a.y.setValue(0);
            a.opacity.setValue(0);
        });
        backdropAnim.setValue(0);
        manageAnim.setValue(0);

        // 蒙层
        Animated.timing(backdropAnim, { toValue: 1, duration: 220, useNativeDriver: true }).start();

        // 管理按钮从上飞入
        Animated.spring(manageAnim, {
            toValue: 1, tension: 140, friction: 9, delay: 60, useNativeDriver: true,
        }).start();

        // card[0]：从原始位置弹到自然位置（x + y 两轴）
        if (pileAnims.current[0]) {
            Animated.parallel([
                Animated.spring(pileAnims.current[0].x, {
                    toValue: 0, tension: 150, friction: 10, delay: 0, useNativeDriver: true,
                }),
                Animated.spring(pileAnims.current[0].y, {
                    toValue: 0, tension: 150, friction: 10, delay: 0, useNativeDriver: true,
                }),
                // 若无原始位置则做 opacity 动画
                ...(!originRect ? [Animated.timing(pileAnims.current[0].opacity, {
                    toValue: 1, duration: 200, useNativeDriver: true,
                })] : []),
            ]).start();
        }

        // card[1+]：依次从右飞入
        const otherAnims = pileAnims.current.slice(1).map((anim, i) =>
            Animated.parallel([
                Animated.spring(anim.x, {
                    toValue: 0, tension: 130, friction: 9,
                    delay: (i + 1) * 80,
                    useNativeDriver: true,
                }),
                Animated.timing(anim.opacity, {
                    toValue: 1, duration: 200,
                    delay: (i + 1) * 80,
                    useNativeDriver: true,
                }),
            ])
        );
        Animated.stagger(80, otherAnims).start();
    }, [visible]);

    // ── 退场 ──
    const handleClose = useCallback(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        const NATURAL_Y0 = (Platform.OS === 'ios' ? 60 : 40) + 86;
        const NATURAL_X0 = (SCREEN_W - THUMB_W) / 2;
        const exitX0 = originRect ? (originRect.x - NATURAL_X0) : SCREEN_W;
        const exitY0 = originRect ? (originRect.y - NATURAL_Y0) : 0;

        const closeAnims = pileAnims.current.map((anim, i) => {
            if (i === 0) {
                return Animated.parallel([
                    Animated.spring(anim.x, { toValue: exitX0, tension: 160, friction: 12, useNativeDriver: true }),
                    Animated.spring(anim.y, { toValue: exitY0, tension: 160, friction: 12, useNativeDriver: true }),
                    Animated.timing(anim.opacity, { toValue: originRect ? 1 : 0, duration: 150, useNativeDriver: true }),
                ]);
            }
            return Animated.parallel([
                Animated.spring(anim.x, { toValue: SCREEN_W, tension: 160, friction: 12, delay: i * 40, useNativeDriver: true }),
                Animated.timing(anim.opacity, { toValue: 0, duration: 150, delay: i * 40, useNativeDriver: true }),
            ]);
        });

        Animated.parallel([
            Animated.timing(backdropAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(manageAnim,   { toValue: 0, duration: 150, useNativeDriver: true }),
            Animated.stagger(40, closeAnims),
        ]).start(() => onClose?.());
    }, [onClose, originRect]);


    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            onRequestClose={handleClose}
        >
            {/* 蒙层 */}
            <TouchableWithoutFeedback onPress={handleClose}>
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropAnim }]}>
                    <BlurView
                        intensity={isDark ? 40 : 25}
                        tint={isDark ? 'dark' : 'light'}
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={[StyleSheet.absoluteFill, {
                        backgroundColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.18)',
                    }]} />
                </Animated.View>
            </TouchableWithoutFeedback>

            {/* 内容区 */}
            <View style={s.container} pointerEvents="box-none">

                {/* 顶部「管理白板」胶囊 */}
                <Animated.View style={[s.manageRow, {
                    opacity: manageAnim,
                    transform: [{
                        translateY: manageAnim.interpolate({
                            inputRange: [0, 1], outputRange: [-20, 0],
                        }),
                    }],
                }]}>
                    <Bounceable onPress={() => { handleClose(); setTimeout(() => onManagePiles?.(), 280); }}>
                        <View style={[s.managePill, isDark && s.managePillDark]}>
                            <Ionicons name="albums-outline" size={15} color={isDark ? '#E5E5EA' : '#3C3C43'} />
                            <Text style={[s.manageText, isDark && { color: '#E5E5EA' }]}>管理白板</Text>
                        </View>
                    </Bounceable>
                </Animated.View>

                {/* 白板缩略图列表（纵向，从右飞入） */}
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={s.listContent}
                    showsVerticalScrollIndicator={false}
                    bounces
                >
                    {piles.map((pile, i) => {
                        const anim = pileAnims.current[i];
                        if (!anim) return null;
                        return (
                            <Animated.View key={pile.id} style={{
                                opacity: anim.opacity,
                                transform: [
                                    { translateX: anim.x },
                                    // card[0] 也有 y 轴动画（从原始位置飞回）
                                    ...(i === 0 && anim.y ? [{ translateY: anim.y }] : []),
                                ],
                                marginBottom: 16,
                                width: THUMB_W,
                            }}>
                                <PileThumbnail
                                    pile={pile}
                                    onPress={() => { handleClose(); setTimeout(() => onPilePress?.(pile), 280); }}
                                    isDark={isDark}
                                />
                            </Animated.View>
                        );
                    })}
                    <View style={{ height: 60 }} />
                </ScrollView>
            </View>
        </Modal>
    );
};

const s = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
    },
    manageRow: {
        alignItems: 'center',
        marginBottom: 20,
        paddingHorizontal: 24,
    },
    managePill: {
        flexDirection: 'row', alignItems: 'center', gap: 7,
        backgroundColor: 'rgba(255,255,255,0.92)',
        paddingHorizontal: 22, paddingVertical: 13,
        borderRadius: 999,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.15)',
        shadowColor: '#1C1C1E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
    },
    managePillDark: {
        backgroundColor: 'rgba(44,44,46,0.88)',
        borderColor: 'rgba(255,255,255,0.12)',
    },
    manageText: {
        fontSize: 15, fontWeight: '600', color: '#3C3C43', letterSpacing: 0.1,
    },
    listContent: {
        paddingHorizontal: 32,
        alignItems: 'center',
    },

    // Pile thumbnail — 3层弥散阴影
    thumbShadow3: {
        borderRadius: 20, borderCurve: 'continuous',
        width: THUMB_W, height: THUMB_H,
        shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.018, shadowRadius: 7.5, elevation: 1,
    },
    thumbShadow2: {
        flex: 1, borderRadius: 20, borderCurve: 'continuous',
        shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.024, shadowRadius: 3.6, elevation: 2,
    },
    thumbInner: {
        flex: 1, borderRadius: 20, borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
        shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    thumbInnerDark: { backgroundColor: '#2C2C2E', borderColor: 'rgba(255,255,255,0.08)' },
    rimLight: {
        borderTopWidth: StyleSheet.hairlineWidth * 2,
        borderTopColor: 'rgba(255,255,255,0.8)',
        zIndex: 99,
    },
    rimLightDark: { borderTopColor: 'rgba(255,255,255,0.15)' },

    // 标题胶囊
    titleCapsule: {
        position: 'absolute', top: 10, left: 12, zIndex: 10,
        backgroundColor: 'rgba(255,255,255,0.94)',
        borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(0,0,0,0.06)',
        shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    },
    titleCapsuleText: {
        fontSize: 11, fontWeight: '600', color: '#2C2C2E', letterSpacing: 0.1,
    },
    countBadge: {
        position: 'absolute', bottom: 10, right: 12,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
    },
    countText: { fontSize: 10, color: '#3A3A3C', fontWeight: '600', letterSpacing: 0.2 },
});

export default PileDiffuserOverlay;
