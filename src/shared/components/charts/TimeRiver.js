/**
 * TimeRiver — 时间河流（合并视图 + EMA 趋势线）
 *
 * 一个视图同时回答两个问题：
 *   1. 彩色堆叠柱 — 我的时间流向哪里？（灵魂色组成）
 *   2. EMA 趋势虚线 — 我在上升还是下降？（轨迹感知）
 *   3. 金色光点 — 「自己」沿趋势线攀爬
 *
 * Props:
 *   streamData       - Array<{ date, colorType, minutes }>  按灵魂色的每日数据
 *   focusDailyData   - Array<{ date, minutes }>             每日总专注（用于 EMA 计算）
 *   moodDailyData    - Array<{ date, avgMood }>             每日情绪（调节柱子明度）
 *   days             - number (default 30)
 *   height           - number (default 100)
 *   onDayPress       - func(dateStr)
 *   onPress          - func() 整体按压回调
 */

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import Svg, {
    Rect, Path, Defs, Line, Circle, G, Text as SvgText,
    LinearGradient as SvgLinearGradient,
    RadialGradient as SvgRadialGradient,
    Stop, ClipPath,
} from 'react-native-svg';
import { getSoulAttribute } from '@shared/theme/constants';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ── Helpers ──
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Catmull-Rom → 高精度平滑曲线
 * 从 EnergyArc 移植，保证有机的曲线感
 */
const computeSmoothPoints = (pts, segments = 12) => {
    if (!pts || pts.length < 2) return pts || [];
    const result = [pts[0]];
    const T = 0.18;
    const maxY = Math.max(...pts.map(p => p.y));
    const minY = Math.min(...pts.map(p => p.y));

    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(i - 1, 0)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(i + 2, pts.length - 1)];

        const cp1x = p1.x + (p2.x - p0.x) * T;
        let cp1y = p1.y + (p2.y - p0.y) * T;
        const cp2x = p2.x - (p3.x - p1.x) * T;
        let cp2y = p2.y - (p3.y - p1.y) * T;

        cp1y = Math.min(Math.max(cp1y, minY), maxY);
        cp2y = Math.min(Math.max(cp2y, minY), maxY);

        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const mt = 1 - t;
            const x = mt * mt * mt * p1.x + 3 * mt * mt * t * cp1x + 3 * mt * t * t * cp2x + t * t * t * p2.x;
            const y = mt * mt * mt * p1.y + 3 * mt * mt * t * cp1y + 3 * mt * t * t * cp2y + t * t * t * p2.y;
            result.push({ x, y });
        }
    }
    return result;
};

const buildLinearPath = (pts) => {
    if (!pts || pts.length < 2) return '';
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
        d += ` L${pts[i].x},${pts[i].y}`;
    }
    return d;
};

const TimeRiver = React.memo(({
    streamData = [],
    focusDailyData = [],
    moodDailyData = [],
    lifeTextureData = [],
    days = 30,
    height = 100,
    onDayPress,
    onPress,
}) => {
    const [containerWidth, setContainerWidth] = useState(200);
    const revealAnim = useRef(new Animated.Value(0)).current;
    const dotGlowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        revealAnim.setValue(0);
        dotGlowAnim.setValue(0);

        Animated.timing(revealAnim, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: false,
        }).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(dotGlowAnim, {
                    toValue: 1, duration: 1500, useNativeDriver: false,
                }),
                Animated.timing(dotGlowAnim, {
                    toValue: 0, duration: 1500, useNativeDriver: false,
                }),
            ])
        ).start();
    }, [streamData, focusDailyData]);

    // ── Date window (past N days) ──
    const dateWindow = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const win = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            win.push({ date: fmtDate(d), isToday: i === 0 });
        }
        return win;
    }, [days]);

    // ── Layout constants ──
    const PAD_X = 14;
    const PAD_TOP = 14;
    const PAD_BTM = 24;
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    const usableW = containerWidth - PAD_X * 2;
    const barWidth = Math.max(usableW / days * 0.55, 2);
    const stepX = usableW / Math.max(days - 1, 1);

    // ── Aggregate stream + focus + mood data ──
    const { dayBars, emaPts, emaPath, maxVal, hasData } = useMemo(() => {
        // Stream data by date
        const streamByDate = {};
        streamData.forEach(({ date, colorType, minutes }) => {
            if (!streamByDate[date]) streamByDate[date] = [];
            streamByDate[date].push({ colorType, minutes });
        });

        // Focus totals + EMA
        const focusMap = {};
        focusDailyData.forEach(r => { focusMap[r.date] = r.minutes || 0; });

        // Mood by date
        const moodMap = {};
        moodDailyData.forEach(r => { moodMap[r.date] = r.avgMood; });

        // Compute EMA across date window
        const ALPHA = 0.2;
        let ema = null;
        const emaByDate = {};
        dateWindow.forEach(({ date }) => {
            const v = focusMap[date] || 0;
            if (ema === null) { ema = v; } else { ema = ALPHA * v + (1 - ALPHA) * ema; }
            emaByDate[date] = ema;
        });

        // Find peaks for Y-scaling
        let peak = 0;
        const bars = dateWindow.map(({ date, isToday }) => {
            const entries = streamByDate[date] || [];
            const totalMin = entries.reduce((s, e) => s + e.minutes, 0);
            const emaVal = emaByDate[date] || 0;
            const dayMax = Math.max(totalMin, emaVal);
            if (dayMax > peak) peak = dayMax;

            // Mood → opacity multiplier (1=low mood/dim, 4=high mood/bright)
            const mood = moodMap[date];
            const moodAlpha = mood != null ? 0.4 + (mood - 1) * 0.2 : 0.65;

            return { date, isToday, totalMin, emaVal, entries, moodAlpha };
        });

        const safeMax = Math.max(peak, 1);

        // Map Y: value → pixel (higher value = taller bar = lower Y)
        const mapY = (v) => BOTTOM_Y - (v / safeMax) * CHART_H * 0.9;

        // Build EMA curve points
        const sparseEma = bars.map((bar, i) => ({
            x: PAD_X + i * stepX,
            y: mapY(bar.emaVal),
        }));
        const smoothEma = computeSmoothPoints(sparseEma, 10);
        const emaPathStr = buildLinearPath(smoothEma);

        // Attach Y mapping to bars
        const enrichedBars = bars.map((bar, i) => ({
            ...bar,
            x: PAD_X + i * stepX - barWidth / 2,
            barH: bar.totalMin > 0
                ? Math.max((bar.totalMin / safeMax) * CHART_H * 0.9, 3)
                : 0,
        }));

        const anyData = bars.some(b => b.totalMin > 0);

        return {
            dayBars: enrichedBars,
            emaPts: smoothEma,
            emaPath: emaPathStr,
            maxVal: safeMax,
            hasData: anyData,
        };
    }, [streamData, focusDailyData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, barWidth, stepX]);

    // ── Life texture markers ──
    const textureMap = useMemo(() => {
        const m = {};
        lifeTextureData.forEach(r => { m[r.date] = r; });
        return m;
    }, [lifeTextureData]);

    // ── Animated clip for reveal ──
    const clipWidth = revealAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, containerWidth],
    });

    // ── Golden dot tracking along EMA curve ──
    const dotInputRange = useMemo(() => {
        if (emaPts.length < 2) return [0, 1];
        return emaPts.map(p => Math.min(Math.max(p.x / (containerWidth || 1), 0), 1));
    }, [emaPts, containerWidth]);

    const dotCx = emaPts.length > 1
        ? revealAnim.interpolate({ inputRange: dotInputRange, outputRange: emaPts.map(p => p.x), extrapolate: 'clamp' })
        : 0;
    const dotCy = emaPts.length > 1
        ? revealAnim.interpolate({ inputRange: dotInputRange, outputRange: emaPts.map(p => p.y), extrapolate: 'clamp' })
        : 0;

    const dotGlowR = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [8, 14],
    });
    const dotGlowOpacity = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [0.35, 0.12],
    });

    // ── Visible day labels ──
    const visibleLabels = useMemo(() => {
        const set = new Set();
        dateWindow.forEach((d, i) => {
            if (d.isToday || i === 0 || i % 7 === 0) set.add(i);
        });
        return set;
    }, [dateWindow]);

    return (
        <TouchableOpacity activeOpacity={0.8} onPress={onPress} disabled={!onPress}>
            <View onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
                <Svg
                    width={containerWidth}
                    height={height}
                    viewBox={`0 0 ${containerWidth} ${height}`}
                    style={{ overflow: 'visible' }}
                >
                    <Defs>
                        {/* Clip mask for left→right reveal */}
                        <ClipPath id="riverRevealClip">
                            <AnimatedRect x="0" y="0" width={clipWidth} height={height + 20} />
                        </ClipPath>

                        {/* EMA area gradient fill */}
                        <SvgLinearGradient id="emaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor="#FFD700" stopOpacity="0.12" />
                            <Stop offset="100%" stopColor="#FFD700" stopOpacity="0.01" />
                        </SvgLinearGradient>

                        {/* Golden dot radial glow */}
                        <SvgRadialGradient id="riverDotGlow" cx="50%" cy="50%" r="50%">
                            <Stop offset="0%" stopColor="#FFD700" stopOpacity="0.9" />
                            <Stop offset="40%" stopColor="#FFA500" stopOpacity="0.5" />
                            <Stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
                        </SvgRadialGradient>

                        {/* Water surface gradient — 柔和的水面过渡 */}
                        <SvgLinearGradient id="waterSurfaceGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor="#C7C7CC" stopOpacity="0.15" />
                            <Stop offset="100%" stopColor="#C7C7CC" stopOpacity="0" />
                        </SvgLinearGradient>
                    </Defs>

                    {/* ── Water surface — 柔和的水面过渡，不是硬线 ── */}
                    <Rect
                        x={PAD_X} y={BOTTOM_Y - 1}
                        width={usableW} height={6}
                        fill="url(#waterSurfaceGrad)"
                        rx={1}
                    />

                    {/* ── EMA area fill (subtle golden wash) ── */}
                    {emaPath && hasData ? (
                        <Path
                            d={`${emaPath} L${emaPts[emaPts.length - 1].x},${BOTTOM_Y} L${emaPts[0].x},${BOTTOM_Y} Z`}
                            fill="url(#emaAreaGrad)"
                            clipPath="url(#riverRevealClip)"
                        />
                    ) : null}

                    {/* ── Colored bar columns (river streams) ── */}
                    {hasData && dayBars.map((bar, i) => {
                        if (bar.barH === 0) return null;

                        const barX = bar.x;
                        const barY = BOTTOM_Y - bar.barH;

                        // Staggered opacity reveal
                        const fadeIn = revealAnim.interpolate({
                            inputRange: [
                                Math.max((i - 1) / days, 0),
                                Math.min((i + 2) / days, 1),
                            ],
                            outputRange: [0, 1],
                            extrapolate: 'clamp',
                        });

                        if (bar.entries.length <= 1) {
                            // Single color bar
                            const color = bar.entries.length === 1
                                ? getSoulAttribute(bar.entries[0].colorType).color
                                : '#C7C7CC';
                            return (
                                <AnimatedRect
                                    key={bar.date}
                                    x={barX}
                                    y={barY}
                                    width={barWidth}
                                    height={bar.barH}
                                    rx={barWidth / 2}
                                    ry={barWidth / 2}
                                    fill={color}
                                    opacity={Animated.multiply(fadeIn, bar.moodAlpha)}
                                />
                            );
                        }

                        // Multi-color stacked bar
                        let yOffset = 0;
                        return bar.entries.map((entry, j) => {
                            const segRatio = bar.totalMin > 0 ? entry.minutes / bar.totalMin : 0;
                            const segH = Math.max(segRatio * bar.barH, 1);
                            const segY = BOTTOM_Y - yOffset - segH;
                            yOffset += segH;
                            const segColor = getSoulAttribute(entry.colorType).color;
                            const isTop = j === bar.entries.length - 1;
                            return (
                                <AnimatedRect
                                    key={`${bar.date}-${entry.colorType}`}
                                    x={barX}
                                    y={segY}
                                    width={barWidth}
                                    height={segH}
                                    rx={isTop ? barWidth / 2 : 0}
                                    ry={isTop ? barWidth / 2 : 0}
                                    fill={segColor}
                                    opacity={Animated.multiply(fadeIn, bar.moodAlpha)}
                                />
                            );
                        });
                    })}

                    {/* ── EMA trend line (elegant dots) ── */}
                    {emaPath && hasData ? (
                        <Path
                            d={emaPath}
                            fill="none"
                            stroke="#FFD700"
                            strokeWidth={1.5}
                            strokeOpacity={0.5}
                            strokeDasharray="2 4"
                            strokeLinecap="round"
                            clipPath="url(#riverRevealClip)"
                        />
                    ) : null}

                    {/* ── Golden dot — 「自己」沿趋势线攀爬 ── */}
                    {emaPts.length > 1 && hasData && (
                        <>
                            {/* Outer glow (pulsing) */}
                            <AnimatedCircle
                                cx={dotCx}
                                cy={dotCy}
                                r={dotGlowR}
                                fill="url(#riverDotGlow)"
                                opacity={dotGlowOpacity}
                            />
                            {/* Golden ring */}
                            <AnimatedCircle
                                cx={dotCx}
                                cy={dotCy}
                                r={4}
                                fill="#FFD700"
                                opacity={0.85}
                            />
                            {/* Bright center */}
                            <AnimatedCircle
                                cx={dotCx}
                                cy={dotCy}
                                r={2}
                                fill="#FFFDF0"
                            />
                        </>
                    )}

                    {/* ── Today marker — subtle vertical hint ── */}
                    {hasData && (() => {
                        const todayX = PAD_X + (days - 1) * stepX;
                        return (
                            <Line
                                x1={todayX} y1={PAD_TOP}
                                x2={todayX} y2={BOTTOM_Y + 2}
                                stroke="#FF3B30" strokeWidth={0.5}
                                strokeDasharray="2 4" opacity={0.25}
                            />
                        );
                    })()}

                    {/* ── Life Texture — 想法如晨露，日记如水中倒影 ── */}
                    <G clipPath="url(#riverRevealClip)">
                    {dateWindow.map((dl, i) => {
                        const tex = textureMap[dl.date];
                        if (!tex) return null;
                        const cx = PAD_X + i * stepX;
                        const bar = dayBars[i];
                        const elements = [];
                        const isRecent = i >= days - 7;

                        // 想法：柱顶菱形光点 ✧
                        if (tex.thoughts > 0) {
                            const barTop = bar && bar.barH > 0
                                ? (BOTTOM_Y - bar.barH - 8)
                                : (BOTTOM_Y - 10);
                            const dotY = Math.max(barTop, PAD_TOP + 4);
                            const r = Math.min(2 + tex.thoughts * 0.4, 3);
                            const d = `M${cx},${dotY-r} L${cx+r*0.45},${dotY} L${cx},${dotY+r} L${cx-r*0.45},${dotY} Z`;
                            const baseOpacity = 0.5 + Math.min(tex.thoughts * 0.08, 0.25);
                            elements.push(
                                <Path
                                    key={`t-${dl.date}`}
                                    d={d}
                                    fill="#5AC8FA"
                                    fillOpacity={isRecent ? undefined : baseOpacity}
                                    opacity={isRecent ? dotGlowAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [baseOpacity * 0.65, baseOpacity],
                                    }) : undefined}
                                />
                            );
                        }

                        // 日记：基线下方暖色微光
                        if (tex.diaries > 0) {
                            elements.push(
                                <Circle
                                    key={`d-${dl.date}`}
                                    cx={cx} cy={BOTTOM_Y + 3}
                                    r={1.8}
                                    fill="#FF9F0A"
                                    fillOpacity={isRecent ? undefined : 0.5}
                                    opacity={isRecent ? dotGlowAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.35, 0.6],
                                    }) : undefined}
                                />
                            );
                        }

                        return elements;
                    })}
                    </G>
                </Svg>

                {/* ── Day labels ── */}
                <View style={s.labelsRow}>
                    {dateWindow.map((dl, i) => {
                        if (!visibleLabels.has(i)) return <View key={dl.date} style={{ width: stepX }} />;
                        const dayNum = parseInt(dl.date.split('-')[2], 10);
                        return (
                            <TouchableOpacity
                                key={dl.date}
                                onPress={() => onDayPress?.(dl.date)}
                                activeOpacity={0.6}
                                style={[s.labelTouch, { width: stepX }]}
                            >
                                <Text style={[s.labelTxt, dl.isToday && s.labelToday]}>
                                    {dl.isToday ? '今' : dayNum}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* ── Empty state ── */}
                {!hasData && (
                    <View style={s.emptyOverlay}>
                        <Text style={s.emptyText}>等待第一滴水</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
});

const s = StyleSheet.create({
    labelsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        marginTop: -18,
    },
    labelTouch: { alignItems: 'center' },
    labelTxt: {
        fontSize: 9,
        fontWeight: '500',
        color: '#AEAEB2',
        fontVariant: ['tabular-nums'],
    },
    labelToday: {
        color: '#FF3B30',
        fontWeight: '700',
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
});

export default TimeRiver;
