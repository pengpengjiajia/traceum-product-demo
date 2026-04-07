import React, { useRef, useEffect } from 'react';
import { View, Text, Animated, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
    RAIL_DOT_CENTER_X,
    NOW_CONTAINER_H,
    NOW_MARGIN_TOP,
} from './BreathingTimeline.constants';

/**
 * NowPointerOverlay — 意识指针覆盖层（三层针线 v3 — 串联版）
 *
 * ★ 布局架构：三元素串联，不割裂
 *
 *   x=0~40     x=40                x=40+capsule             →right
 *   [Rail区]   [刻痕]—[02:34胶囊]—[~~~针线淡出~~~]
 *
 *   - 刻痕：竖向痕迹，x=RAIL_DOT_CENTER_X，标记"针插入Rail"
 *   - 胶囊：紧接刻痕，左侧无边框（融入刻痕），右侧无边框（融入针线）
 *   - 针线：从胶囊右侧延伸，由亮金渐变为透明
 *
 * ★ 实现方式：
 *   - 刻痕：position absolute，钉在 NOTCH_LEFT
 *   - 胶囊 + 针线：flex row，从 RAIL_DOT_CENTER_X 开始铺满至右侧
 *
 * ★ 交互：Pressable 在胶囊区域，上下文状态机决定行为（记录/查看想法/记录行动/安排行动），长按→强制新建
 */

// ── 颜色 ──
const GOLD_FULL        = 'rgba(240, 184, 64, 1.0)';
const GOLD_MID         = 'rgba(240, 184, 64, 0.55)';
const GOLD_FADE        = 'rgba(240, 184, 64, 0.18)';
const GOLD_TRANSPARENT = 'rgba(240, 184, 64, 0.0)';

// ── 刻痕（Rail 交汇，x 中心=RAIL_DOT_CENTER_X）──
const NOTCH_W = 1.5;
const NOTCH_H = 10;
const NOTCH_LEFT = RAIL_DOT_CENTER_X - NOTCH_W / 2;   // = 39.25

// ── 内容行（胶囊+针线）起点 = Rail 右侧 ──
const CONTENT_START = RAIL_DOT_CENTER_X + 6;           // = 46，刻痕右侧 6px

const NowPointerOverlay = React.memo(({
    pointerY,
    pointerDragY,
    displayTime,
    capsuleLabel,
    capsuleHasDot,
    onCapsulePress,
    onCapture,
    panHandlers,
    shouldHint = false,
}) => {
    // ── hintBounce 动画（内聚：仅在 shouldHint 首次为 true 时触发一次）──
    const hintBounce = useRef(new Animated.Value(0)).current;
    const hintPlayed = useRef(false);
    useEffect(() => {
        if (shouldHint && !hintPlayed.current) {
            hintPlayed.current = true;
            const timer = setTimeout(() => {
                Animated.sequence([
                    Animated.timing(hintBounce, { toValue: -6, duration: 150, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: 0, duration: 150, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: -4, duration: 120, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: 0, duration: 120, useNativeDriver: true }),
                ]).start();
            }, 800);
            return () => clearTimeout(timer);
        }
    }, [shouldHint]);

    const pointerTranslateY = useRef(Animated.add(pointerDragY, hintBounce)).current;

    if (pointerY === null) return null;

    const hasLabel = !!capsuleLabel;

    return (
        <Animated.View
            style={[styles.container, {
                top: pointerY,
                transform: [{ translateY: pointerTranslateY }],
            }]}
            {...panHandlers}
        >
            {/* ══════════════════════════════════════════
                刻痕：竖向，钉在 RAIL_DOT_CENTER_X
                「针刺入 Rail 的痕迹」，这是左侧的自然收尾
                ══════════════════════════════════════════ */}
            <LinearGradient
                colors={[GOLD_TRANSPARENT, GOLD_FULL, GOLD_FULL, GOLD_TRANSPARENT]}
                locations={[0, 0.25, 0.75, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.notch}
            />

            {/* ══════════════════════════════════════════
                内容行：胶囊 + 针线，从 CONTENT_START 水平铺开
                flex row，两者串联不割裂
                ══════════════════════════════════════════ */}
            <View style={styles.contentRow}>

                {/* 针线：从 Rail 出发，flex:1 填满左侧空间，向右稍淡 */}
                <LinearGradient
                    colors={[GOLD_FULL, GOLD_FULL, GOLD_MID, GOLD_FADE]}
                    locations={[0, 0.3, 0.7, 1]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.needleLine}
                />

                {/* 胶囊：时间 + 上下文标签（记录 / 想法摘要 / 记录行动 / 安排行动） */}
                <Pressable
                    onPress={onCapsulePress}
                    onLongPress={onCapture}
                    delayLongPress={500}
                    style={[styles.capsule, capsuleHasDot && styles.capsuleActive]}
                    hitSlop={{ top: 10, bottom: 10, left: 4, right: 8 }}
                >
                    <Text style={styles.timeText}>{displayTime}</Text>

                    {hasLabel && (
                        <>
                            <View style={styles.divider} />
                            {capsuleHasDot && <View style={styles.momentDot} />}
                            <Text style={[
                                styles.momentText,
                                !capsuleHasDot && styles.actionLabel,
                            ]} numberOfLines={1}>
                                {capsuleLabel}
                            </Text>
                        </>
                    )}
                </Pressable>

            </View>
        </Animated.View>
    );
});

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: NOW_CONTAINER_H,   // = 36
        marginTop: NOW_MARGIN_TOP, // = -18
        zIndex: 20,
        overflow: 'visible',
        // 水平方向不用 flex，内容靠绝对定位 + contentRow 来控制
    },

    // ── 刻痕：绝对定位，钉在 Rail ──
    notch: {
        position: 'absolute',
        left: NOTCH_LEFT,
        width: NOTCH_W,
        height: NOTCH_H,
        top: (NOW_CONTAINER_H - NOTCH_H) / 2,   // = 13，垂直居中
        shadowColor: 'rgba(240,184,64,1)',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 2,
    },

    // ── 内容行：从 Rail 右侧开始，flex row ──
    contentRow: {
        position: 'absolute',
        left: CONTENT_START,
        right: 0,
        top: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
    },

    // ── 胶囊（右端，时间 + 想法入口）──
    capsule: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        backgroundColor: 'rgba(240, 184, 64, 0.11)',
        // 右/上/下有边框，左侧开放（针线从这里流入）
        borderTopWidth: 0.5,
        borderBottomWidth: 0.5,
        borderLeftWidth: 0,
        borderRightWidth: 0.5,
        borderColor: 'rgba(240, 184, 64, 0.38)',
        shadowColor: '#F0B840',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.18,
        shadowRadius: 4,
        alignSelf: 'center',
    },

    capsuleActive: {
        backgroundColor: 'rgba(240, 184, 64, 0.18)',
        borderColor: 'rgba(240, 184, 64, 0.5)',
        shadowOpacity: 0.30,
    },

    // ── 针线：flex:1 填满胶囊右侧 ──
    needleLine: {
        flex: 1,
        height: 1,
        alignSelf: 'center',
        // 针线辉光
        shadowColor: '#F0B840',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.55,
        shadowRadius: 3,
    },

    // ── 文字 ──
    timeText: {
        fontSize: 11,
        fontWeight: '700',
        color: 'rgba(212, 150, 10, 0.92)',
        fontVariant: ['tabular-nums'],
        letterSpacing: 0.3,
        includeFontPadding: false,
    },

    divider: {
        width: 0.5,
        height: 10,
        backgroundColor: 'rgba(212, 150, 10, 0.35)',
        marginHorizontal: 5,
    },

    momentDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#D4960A',
        marginRight: 4,
    },

    momentText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#D4960A',
        maxWidth: 100,
    },

    // ── 行动标签（记录行动/安排行动）──
    actionLabel: {
        color: 'rgba(212, 150, 10, 0.72)',
        fontWeight: '500',
    },
});

export default NowPointerOverlay;
