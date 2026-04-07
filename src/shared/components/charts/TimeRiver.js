/**
 * TimeRiver — 时间河流（Skia GPU 渲染）
 *
 * 一个视图同时回答三个问题：
 *   1. 金色有机曲线 — 我的专注趋势在上升还是下降？（带辉光 + 渐变描边）
 *   2. 弹性河岸带 — 我的生活弹性（稳态变异度）如何？（柔化模糊边缘）
 *   3. 纹理标记 — 生命的痕迹（想法♦ / 日记●）在时间中的分布
 *
 * 交互：
 *   - Tap (轻触) → 穿透进入详情页（onPress）
 *   - 长按拖拽 → 探索模式（连续游标 + 数据同步）
 *   - 双指捏合 → 切换 14/30/90 天视图（仅全景页，首页禁用）
 *
 * 架构：
 *   - useTimeRiverData.js   → 数据计算层
 *   - useTimeRiverExplore.js → 探索交互层
 *   - TimeRiver.js (本文件)  → Skia 渲染层
 *
 * v2: SVG → @shopify/react-native-skia 迁移
 *   - GPU 加速渲染
 *   - 真正的高斯模糊辉光（BlurMask）
 *   - 渐变描边（LinearGradient）
 *   - 柔化河岸边缘
 */

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, LayoutAnimation } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Bounceable from '@shared/components/ui/Bounceable';
import * as Haptics from 'expo-haptics';
import Svg, {
    Path as SvgPath, Circle as SvgCircle,
    Line as SvgLine, Defs, LinearGradient as SvgGradient, Stop,
} from 'react-native-svg';

import useTimeRiverData, { interpolateYOnCurve, ZOOM_LEVELS } from './useTimeRiverData';
import useTimeRiverExplore from './useTimeRiverExplore';

const RIVER_COLOR = '#F5A623';
const CATMULL_ROM_T = 0.18;

/**
 * 坐标数组 → SVG path d 属性（Catmull-Rom 平滑曲线）
 */
const pointsToSvgPath = (points) => {
    if (!points || points.length < 2) return '';
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(i - 1, 0)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(i + 2, points.length - 1)];
        const cp1x = p1.x + (p2.x - p0.x) * CATMULL_ROM_T;
        const cp1y = p1.y + (p2.y - p0.y) * CATMULL_ROM_T;
        const cp2x = p2.x - (p3.x - p1.x) * CATMULL_ROM_T;
        const cp2y = p2.y - (p3.y - p1.y) * CATMULL_ROM_T;
        d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }
    return d;
};

/**
 * 上界+下界坐标 → SVG 闭合填充路径
 */
const bandToSvgPath = (upperPts, lowerPts) => {
    if (!upperPts || !lowerPts || upperPts.length < 2) return '';
    const upper = pointsToSvgPath(upperPts);
    const reversed = [...lowerPts].reverse();
    let lower = `L${reversed[0].x},${reversed[0].y}`;
    for (let i = 1; i < reversed.length; i++) {
        lower += ` L${reversed[i].x},${reversed[i].y}`;
    }
    return upper + lower + ' Z';
};



const TimeRiver = React.memo(({
    streamData = [],
    focusDailyData = [],
    moodDailyData = [],
    lifeTextureData = [],
    textureDetailedData = [],
    todayStats,
    compact = false,
    days: initialDays = 30,
    height = 110,
    onDayPress,
    onPress,
    onPearlPress,
    onScrollLock,
    onExploreTime,
    // ── weekNav 模式 props ──
    weekNav = false,
    selectedDate,
    // ── 时间指针同步 ──
    timeProgress = null,
}) => {
    // ── 缩放状态 ──
    const [activeDays, setActiveDays] = useState(weekNav ? 7 : initialDays);
    const days = activeDays;
    const isWeekNavActive = weekNav && days <= 7;

    const [containerWidth, setContainerWidth] = useState(200);

    // ── 金色光点呼吸灯 ──
    const dotGlowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(dotGlowAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
                Animated.timing(dotGlowAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, []);

    // ── Pinch 手势（仅全景页） ──
    const MIN_DAYS = 5;
    const MAX_DAYS = 90;
    const pinchRef = useRef({ baseDays: days, lastHapticDays: days, lastUpdateTs: 0 });
    const activeDaysRef = useRef(days);
    activeDaysRef.current = days;

    const pinchGesture = useMemo(() =>
        Gesture.Pinch()
            .onStart(() => {
                pinchRef.current.baseDays = activeDaysRef.current;
                pinchRef.current.lastHapticDays = activeDaysRef.current;
                pinchRef.current.lastUpdateTs = 0;
            })
            .onUpdate((e) => {
                const now = Date.now();
                if (now - pinchRef.current.lastUpdateTs < 150) return;
                const minDays = weekNav ? 7 : MIN_DAYS;
                const newDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(minDays, pinchRef.current.baseDays / e.scale))
                );
                if (newDays !== activeDaysRef.current) {
                    pinchRef.current.lastUpdateTs = now;
                    const crossed = ZOOM_LEVELS.find(z =>
                        (z > Math.min(pinchRef.current.lastHapticDays, newDays)) &&
                        (z <= Math.max(pinchRef.current.lastHapticDays, newDays))
                    );
                    if (crossed) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        pinchRef.current.lastHapticDays = newDays;
                    }
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setActiveDays(newDays);
                }
            })
            .onEnd((e) => {
                const minDays = weekNav ? 7 : MIN_DAYS;
                const finalDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(minDays, pinchRef.current.baseDays / e.scale))
                );
                if (finalDays !== activeDaysRef.current) {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setActiveDays(finalDays);
                }
            })
            .enabled(!weekNav),
    [weekNav]);

    // ════════════════════════════════════════
    // Hook 1: 数据计算层
    // ════════════════════════════════════════
    const {
        coords,
        dateWindow,
        dayBars,
        curvePoints,
        realPts,
        upperPts,
        lowerPts,
        hasData,
        leftEmaValue,
        leftEmaY,
        textureHitTargets,
        activeDot,
        trendText,
    } = useTimeRiverData({
        streamData,
        moodDailyData,
        textureDetailedData,
        days,
        weekNav,
        isWeekNavActive,
        containerWidth,
        height,
        timeProgress,
    });

    const { PAD_X, PAD_TOP, BOTTOM_Y, usableW, colW } = coords;

    // ════════════════════════════════════════
    // Hook 2: 探索交互层
    // ════════════════════════════════════════
    const {
        isExploring,
        exploreX,
        exploreDate,
        explorePearl,
        exploreOpacityAnim,
        explorePanResponder,
        formatExploreDate,
        xToDateInfo,
        handlePearlCardPress,
    } = useTimeRiverExplore({
        realPts,
        textureHitTargets,
        dateWindow,
        coords,
        isWeekNavActive,
        onPress,
        onDayPress,
        onScrollLock,
        onExploreTime,
        onPearlPress,
    });

    // ── realPtsRef: 渲染层查询曲线 Y 坐标 ──
    const realPtsRef = useRef(realPts);
    useEffect(() => { realPtsRef.current = realPts; }, [realPts]);

    const dotGlowOpacity = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [1, 0.5],
    });
    const dotGlowScale = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [1, 1.8],
    });

    // ════════════════════════════════════════
    // 渲染
    // ════════════════════════════════════════
    return (
        <GestureDetector gesture={pinchGesture}>
        <View
            onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
            collapsable={false}
        >
                {/* ── 趋势文案（compact 和 weekNav 隐藏） ── */}
                {!compact && !isWeekNavActive && (
                    <View style={s.subHeaderRow}>
                        <Text style={s.trendLabel}>
                            {trendText || ' '}
                        </Text>
                    </View>
                )}

                {/* ── 定位基准容器 ── */}
                <View style={{ position: 'relative', height }}>

                    {/* ══ SVG 渲染 ══ */}
                    <Svg
                        width={containerWidth}
                        height={height}
                        style={{ position: 'absolute', top: 0, left: 0 }}
                    >
                        <Defs>
                            <SvgGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
                                <Stop offset="0" stopColor="#E8963C" />
                                <Stop offset="0.5" stopColor="#F5A623" />
                                <Stop offset="1" stopColor="#FFD700" />
                            </SvgGradient>
                        </Defs>

                        {/* ── 弹性河岸带填充 ── */}
                        {hasData && upperPts?.length >= 2 && lowerPts?.length >= 2 && (
                            <SvgPath
                                d={bandToSvgPath(upperPts, lowerPts)}
                                fill="rgba(245, 166, 35, 0.06)"
                                stroke="none"
                            />
                        )}

                        {/* ── 辉光底层（宽半透明描边模拟） ── */}
                        {hasData && curvePoints?.length >= 2 && (
                            <SvgPath
                                d={pointsToSvgPath(curvePoints)}
                                fill="none"
                                stroke="rgba(245, 166, 35, 0.15)"
                                strokeWidth={8}
                                strokeLinecap="round"
                            />
                        )}

                        {/* ── 金色主曲线（渐变描边） ── */}
                        {hasData && curvePoints?.length >= 2 && (
                            <SvgPath
                                d={pointsToSvgPath(curvePoints)}
                                fill="none"
                                stroke="url(#riverGrad)"
                                strokeWidth={2.5}
                                strokeLinecap="round"
                            />
                        )}

                        {/* ── 底线 ── */}
                        <SvgLine
                            x1={PAD_X} y1={BOTTOM_Y}
                            x2={usableW + PAD_X} y2={BOTTOM_Y}
                            stroke="rgba(0, 0, 0, 0.03)"
                            strokeWidth={0.5}
                        />

                        {/* ── weekNav 刻度线 ── */}
                        {isWeekNavActive && dateWindow.map((dl, i) => (
                            <SvgLine
                                key={`tick-${i}`}
                                x1={PAD_X + i * colW} y1={BOTTOM_Y}
                                x2={PAD_X + i * colW} y2={BOTTOM_Y + 6}
                                stroke="rgba(0, 0, 0, 0.04)"
                                strokeWidth={0.5}
                            />
                        ))}

                        {/* ── 寄生珠 ── */}
                        {textureHitTargets.map((t) => (
                            <SvgCircle
                                key={`pearl-${t.id}`}
                                cx={t.x} cy={t.y} r={2}
                                fill={RIVER_COLOR}
                                opacity={0.65}
                            />
                        ))}

                        {/* ── 金色光点 ── */}
                        {activeDot && hasData && !isExploring && (
                            <>
                                <SvgCircle cx={activeDot.x} cy={activeDot.y} r={6} fill="rgba(245, 166, 35, 0.25)" />
                                <SvgCircle cx={activeDot.x} cy={activeDot.y} r={5} fill={RIVER_COLOR} opacity={0.7} />
                                <SvgCircle cx={activeDot.x} cy={activeDot.y} r={2.5} fill="#FFFFFF" />
                            </>
                        )}
                    </Svg>

                    {/* ── EMA 基数值（RN Text overlay） ── */}
                    {hasData && leftEmaValue > 0 && (
                        <View style={[s.emaLabel, { left: PAD_X + 2, top: leftEmaY - 14 }]} pointerEvents="none">
                            <Text style={s.emaValue}>{Math.round(leftEmaValue)}</Text>
                            <Text style={s.emaUnit}>min</Text>
                        </View>
                    )}

                    {/* ── 触控层 ── */}
                    <View
                        style={[s.touchLayer, { height, top: 0, left: PAD_X, right: PAD_X }]}
                        {...explorePanResponder.panHandlers}
                    />

                    {/* ── 探索覆盖层：竖线 + 光点 + 时间标签 ── */}
                    <Animated.View
                        pointerEvents="none"
                        style={[StyleSheet.absoluteFill, {
                            opacity: exploreOpacityAnim
                        }]}
                    >
                        {(() => {
                            const visualX = exploreX + PAD_X;
                            const pts = realPtsRef.current;
                            let clampedX = visualX;
                            let dotY = null;

                            if (pts && pts.length >= 2) {
                                clampedX = Math.max(pts[0].x, Math.min(visualX, pts[pts.length - 1].x));
                                dotY = interpolateYOnCurve(pts, clampedX);
                            }

                            return (
                                <>
                                    {/* 竖直高亮线 */}
                                    <View style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: PAD_TOP,
                                        transform: [{ translateX: clampedX - 0.5 }],
                                        width: 1,
                                        height: Math.max(0, BOTTOM_Y - PAD_TOP),
                                        backgroundColor: RIVER_COLOR,
                                        opacity: 0.6,
                                    }} />

                                    {/* 探索光点 */}
                                    {dotY !== null && (
                                        <View style={{
                                            position: 'absolute',
                                            left: 0,
                                            top: 0,
                                            transform: [
                                                { translateX: clampedX - 6 },
                                                { translateY: dotY - 6 }
                                            ],
                                            width: 12, height: 12,
                                            borderRadius: 6,
                                            backgroundColor: RIVER_COLOR,
                                            opacity: 0.85,
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            shadowColor: '#F5A623',
                                            shadowOffset: { width: 0, height: 0 },
                                            shadowOpacity: 0.8,
                                            shadowRadius: 6,
                                        }}>
                                            <View style={{
                                                width: 5, height: 5,
                                                borderRadius: 2.5,
                                                backgroundColor: '#FFFFFF',
                                            }} />
                                        </View>
                                    )}

                                    {/* 探索浮动标签 */}
                                    <View style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: -18,
                                        transform: [{ translateX: Math.max(0, Math.min(visualX - 40, containerWidth - 80)) }],
                                        backgroundColor: 'rgba(245,166,35,0.12)',
                                        borderRadius: 8,
                                        paddingHorizontal: 8,
                                        paddingVertical: 3,
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 6,
                                    }}>
                                        <Text style={{
                                            fontSize: 11,
                                            fontWeight: '600',
                                            color: RIVER_COLOR,
                                            letterSpacing: -0.2,
                                        }}>
                                            {(() => {
                                                let timeStr = '';
                                                if (xToDateInfo) {
                                                    const info = xToDateInfo(exploreX);
                                                    const mins = Math.max(0, Math.min(1439, Math.round(info.dayProgress * 1440)));
                                                    const h = Math.floor(mins / 60);
                                                    const m = Math.floor(mins % 60);
                                                    timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}  `;
                                                }
                                                return `${timeStr}${formatExploreDate(exploreDate)}`;
                                            })()}
                                        </Text>
                                    </View>
                                </>
                            );
                        })()}
                    </Animated.View>

                    {/* ── 想法悬浮卡片 ── */}
                    {isExploring && explorePearl && (() => {
                        const pts = realPtsRef.current;
                        const visualX = exploreX + PAD_X;
                        let clampedX2 = visualX;
                        let dotY2 = null;
                        if (pts && pts.length >= 2) {
                            clampedX2 = Math.max(pts[0].x, Math.min(visualX, pts[pts.length - 1].x));
                            dotY2 = interpolateYOnCurve(pts, clampedX2);
                        }
                        if (dotY2 === null) return null;
                        const pearlTime = new Date(explorePearl.created_at);
                        const pearlH = String(pearlTime.getHours()).padStart(2, '0');
                        const pearlM = String(pearlTime.getMinutes()).padStart(2, '0');
                        const CARD_W = 180;
                        const cardX = Math.max(4, Math.min(clampedX2 - CARD_W / 2, containerWidth - CARD_W - 4));
                        const cardY = dotY2 - (explorePearl.snippet ? 84 : 58);
                        return (
                            <Animated.View
                                pointerEvents="box-none"
                                style={[StyleSheet.absoluteFill, { opacity: exploreOpacityAnim }]}
                            >
                                <Bounceable
                                    onPress={handlePearlCardPress}
                                    style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        transform: [
                                            { translateX: cardX },
                                            { translateY: Math.max(0, cardY) },
                                        ],
                                        width: CARD_W,
                                        backgroundColor: 'rgba(255,255,255,0.92)',
                                        borderRadius: 20,
                                        paddingHorizontal: 10,
                                        paddingVertical: 8,
                                        shadowColor: '#F5A623',
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.15,
                                        shadowRadius: 8,
                                        elevation: 4,
                                        borderWidth: 0.5,
                                        borderColor: 'rgba(245,166,35,0.2)',
                                    }}
                                >
                                    <Text
                                        numberOfLines={1}
                                        style={{
                                            fontSize: 13,
                                            fontWeight: '600',
                                            color: '#1A1A1A',
                                            lineHeight: 16,
                                            letterSpacing: -0.2,
                                        }}
                                    >
                                        {explorePearl.title}
                                    </Text>
                                    {explorePearl.snippet ? (
                                        <Text
                                            numberOfLines={2}
                                            style={{
                                                fontSize: 11,
                                                fontWeight: '400',
                                                color: 'rgba(0,0,0,0.45)',
                                                lineHeight: 15,
                                                marginTop: 3,
                                            }}
                                        >
                                            {explorePearl.snippet}
                                        </Text>
                                    ) : null}
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                                        <View style={{
                                            width: 4, height: 4,
                                            borderRadius: 2,
                                            backgroundColor: RIVER_COLOR,
                                            opacity: 0.6,
                                        }} />
                                        <Text style={{
                                            fontSize: 10,
                                            fontWeight: '500',
                                            color: 'rgba(0,0,0,0.35)',
                                            letterSpacing: -0.1,
                                        }}>
                                            {`${pearlH}:${pearlM}`}
                                            {`  ${explorePearl.source === 'diary' ? '日记' : '想法'}`}
                                        </Text>
                                    </View>
                                </Bounceable>
                            </Animated.View>
                        );
                    })()}

                    {/* ── 金色光点呼吸灯（RN Animated overlay） ── */}
                    {activeDot && hasData && !isExploring && (
                        <Animated.View
                            pointerEvents="none"
                            style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                transform: [
                                    { translateX: activeDot.x - 10 },
                                    { translateY: activeDot.y - 10 },
                                    { scale: dotGlowScale }
                                ],
                                width: 20, height: 20,
                                borderRadius: 10,
                                backgroundColor: 'rgba(255,215,0,0.3)',
                                opacity: dotGlowOpacity,
                            }}
                        />
                    )}

                {/* ── 闭合定位基准容器 ── */}
                </View>

                {/* ── Empty state ── */}
                {!hasData && (
                    <View style={s.emptyOverlay}>
                        <Text style={s.emptyText}>等待第一滴水</Text>
                    </View>
                )}
            </View>
        </GestureDetector>
    );
});

const s = StyleSheet.create({
    subHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginBottom: 2,
    },
    trendLabel: {
        fontSize: 10,
        fontWeight: '500',
        color: '#AEAEB2',
    },
    emptyOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 13,
        color: '#C7C7CC',
        textAlign: 'center',
        lineHeight: 18,
    },
    touchLayer: {
        position: 'absolute',
        flexDirection: 'row',
    },
    emaLabel: {
        position: 'absolute',
        opacity: 0.6,
    },
    emaValue: {
        fontSize: 10,
        fontWeight: '800',
        color: RIVER_COLOR,
    },
    emaUnit: {
        fontSize: 7,
        fontWeight: '500',
        color: RIVER_COLOR,
        opacity: 0.5,
    },
});

export default TimeRiver;
