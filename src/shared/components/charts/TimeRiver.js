/**
 * TimeRiver — 时间河流（有机曲线 + 弹性河岸 + 生命纹理）
 *
 * 一个视图同时回答三个问题：
 *   1. 金色有机曲线 — 我的专注趋势在上升还是下降？
 *   2. 弹性河岸带 — 我的生活弹性（稳态变异度）如何？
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
 *   - TimeRiver.js (本文件)  → 渲染层
 */

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, LayoutAnimation } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Bounceable from '@shared/components/ui/Bounceable';
import * as Haptics from 'expo-haptics';
import Svg, {
    Path, Defs, Line, Circle, G, Text as SvgText,
    LinearGradient as SvgLinearGradient,
    Stop,
} from 'react-native-svg';

import useTimeRiverData, { interpolateYOnCurve, ZOOM_LEVELS } from './useTimeRiverData';
import useTimeRiverExplore from './useTimeRiverExplore';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const RIVER_COLOR = '#F5A623';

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
    const entryAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(dotGlowAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
                Animated.timing(dotGlowAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
            ])
        );
        loop.start();

        Animated.timing(entryAnim, {
            toValue: 1,
            duration: 1400,
            delay: 150,
            useNativeDriver: true,
        }).start();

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
        realPts,
        realPath,
        bandPath,
        upperStrokePath,
        lowerStrokePath,
        hasData,
        leftEmaValue,
        leftEmaY,
        dayArcSegments,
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
                    <Svg
                        width={containerWidth}
                        height={height}
                        viewBox={`0 0 ${containerWidth} ${height}`}
                        style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}
                    >
                    <Defs>
                        {/* 弹性河岸填充渐变 */}
                        <SvgLinearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={RIVER_COLOR} stopOpacity="0.15" />
                            <Stop offset="50%" stopColor={RIVER_COLOR} stopOpacity="0.06" />
                            <Stop offset="100%" stopColor={RIVER_COLOR} stopOpacity="0.15" />
                        </SvgLinearGradient>
                    </Defs>

                    {/* ── 稳态基线动态读数 ── */}
                    {hasData && leftEmaValue > 0 && (
                        <G opacity={0.6}>
                            <SvgText
                                x={PAD_X + 2}
                                y={leftEmaY - 4}
                                fill={RIVER_COLOR}
                                fontSize={10}
                                fontWeight="800"
                            >
                                {Math.round(leftEmaValue)}
                            </SvgText>
                            <SvgText
                                x={PAD_X + 2}
                                y={leftEmaY + 7}
                                fill={RIVER_COLOR}
                                fontSize={7}
                                fontWeight="500"
                                opacity={0.5}
                            >
                                min
                            </SvgText>
                        </G>
                    )}

                    {/* ── 弹性河岸 ── */}
                    {bandPath && hasData && (
                        <G opacity={0.9}>
                            <Path d={bandPath} fill="url(#bandFill)" />
                            {upperStrokePath && <Path d={upperStrokePath} stroke={RIVER_COLOR} strokeWidth={0.5} strokeOpacity={0.15} strokeDasharray="3 4" fill="none" />}
                            {lowerStrokePath && <Path d={lowerStrokePath} stroke={RIVER_COLOR} strokeWidth={0.5} strokeOpacity={0.15} strokeDasharray="3 4" fill="none" />}
                        </G>
                    )}

                    {/* ── 金色主曲线（每天一段，情绪呼吸透明度） ── */}
                    {hasData && dayArcSegments.length > 0 ? (
                        dayArcSegments.map((seg, i) => (
                            <Path
                                key={`arc-${i}`}
                                d={seg.path}
                                fill="none"
                                stroke={RIVER_COLOR}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeOpacity={seg.opacity}
                            />
                        ))
                    ) : realPath && hasData ? (
                        <AnimatedPath
                            d={realPath}
                            fill="none"
                            stroke={RIVER_COLOR}
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeOpacity={entryAnim.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.85] })}
                            strokeDasharray={2000}
                            strokeDashoffset={entryAnim.interpolate({ inputRange: [0, 1], outputRange: [2000, 0] })}
                        />
                    ) : null}

                    {/* ── 金色光点 ── */}
                    {activeDot && hasData && !isExploring && (
                        <G>
                            <Circle cx={activeDot.x} cy={activeDot.y} r={5} fill={RIVER_COLOR} opacity={0.7} />
                            <Circle cx={activeDot.x} cy={activeDot.y} r={2.5} fill="#FFFFFF" />
                        </G>
                    )}

                    {/* ── Base Line ── */}
                    <Line
                        x1={PAD_X} y1={BOTTOM_Y}
                        x2={usableW + PAD_X} y2={BOTTOM_Y}
                        stroke="#000000" strokeWidth={0.5} opacity={0.03}
                    />

                    {/* ── weekNav 刻度线 ── */}
                    {isWeekNavActive && dateWindow.map((dl, i) => {
                        const tx = PAD_X + i * colW;
                        return (
                            <Line
                                key={`tick-${i}`}
                                x1={tx} y1={BOTTOM_Y}
                                x2={tx} y2={BOTTOM_Y + 6}
                                stroke="#000000" strokeWidth={0.5} opacity={0.04}
                            />
                        );
                    })}
                    {isWeekNavActive && (
                        <Line
                            x1={PAD_X + 7 * colW} y1={BOTTOM_Y}
                            x2={PAD_X + 7 * colW} y2={BOTTOM_Y + 6}
                            stroke="#000000" strokeWidth={0.5} opacity={0.04}
                        />
                    )}

                    {/* ── 寄生珠 ── */}
                    <G>
                    {textureHitTargets.map((t) => (
                        <Circle
                            key={`pearl-${t.id}`}
                            cx={t.x} cy={t.y}
                            r={2}
                            fill={RIVER_COLOR}
                            fillOpacity={0.65}
                        />
                    ))}
                    </G>
                </Svg>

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
                                    borderRadius: 12,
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
                                        fontSize: 12,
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

                {/* ── 金色光点呼吸灯 ── */}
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
        fontSize: 12,
        color: '#C7C7CC',
        textAlign: 'center',
        lineHeight: 18,
    },
    touchLayer: {
        position: 'absolute',
        flexDirection: 'row',
    },
});

export default TimeRiver;
