/**
 * EnergyArc — 能量弧线 (Animated Golden Dot Edition)
 *
 * 显示两条曲线：
 *   1. 蓝色弧线  — 当天的专注投入（分钟），从左到右逐渐绘出
 *   2. 虚线基线  — EMA 动态基线（你的「能力地板」）
 *   3. 金色光点  — 沿弧线从左到右攀爬，代表「自己」
 *
 * Props:
 *   focusDailyData  - Array<{ date, minutes }>  过去 N 天每日专注分钟
 *   focusEmaDailyData - Array<{ date, ema }>     EMA 基线
 *   days            - number   展示天数 (默认 14)
 *   height          - number   高度 (默认 76)
 *   color           - string   灵魂色 (默认 #007AFF)
 *   onDayPress      - func(dateStr) 可选
 */

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import Svg, {
    Path, Defs, LinearGradient as SvgLinearGradient, Stop,
    Circle, Line, Text as SvgText, ClipPath, Rect,
    RadialGradient as SvgRadialGradient,
} from 'react-native-svg';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

// ── Helpers ──
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtMinLabel = (m) => {
    if (m >= 60) {
        const h = Math.floor(m / 60);
        const r = m % 60;
        return r > 0 ? `${h}h${r}m` : `${h}h`;
    }
    return `${Math.round(m)}m`;
};

/**
 * Clamped Catmull-Rom computationally evaluated into high-resolution points.
 * This guarantees organic peaks without blocky plateaus, while preventing bottom overshoot.
 */
const computeSmoothPoints = (pts, segments = 20) => {
    if (!pts || pts.length < 2) return pts || [];
    const result = [pts[0]];
    const T = 0.15; // Lower tension = more organic/less loopy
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

        // Strict Clamping: prevents dipping below the bottom axis
        if (p1.v === 0 && p2.v === 0) { 
            cp1y = maxY; cp2y = maxY; 
        } else {
            cp1y = Math.min(Math.max(cp1y, minY), maxY); 
            cp2y = Math.min(Math.max(cp2y, minY), maxY); 
        }
        
        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const mt = 1 - t;
            const mt2 = mt * mt;
            const mt3 = mt2 * mt;
            const t2 = t * t;
            const t3 = t2 * t;
            
            const x = mt3 * p1.x + 3 * mt2 * t * cp1x + 3 * mt * t2 * cp2x + t3 * p2.x;
            const y = mt3 * p1.y + 3 * mt2 * t * cp1y + 3 * mt * t2 * cp2y + t3 * p2.y;
            
            result.push({ x, y, v: p1.v + (p2.v - p1.v) * t });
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

const EnergyArc = React.memo(({
    focusDailyData = [],
    focusEmaDailyData = [],
    moodDailyData = [],
    days = 14,
    height = 76,
    color = '#007AFF',
    mini = false,
    showYAxis = false,
    onDayPress,
}) => {
    const [containerWidth, setContainerWidth] = useState(200);
    const SVG_W = containerWidth; // 1:1 pixel mapping — no distortion

    const Y_AXIS_W = showYAxis ? 32 : 0;
    const PAD_X = mini ? 12 : 8; // Extra side room for golden dot glow
    const PAD_TOP = mini ? 8 : 14;
    const PAD_BTM = mini ? 16 : 24; // Extra bottom room for golden dot glow
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    const CHART_LEFT = PAD_X + Y_AXIS_W;
    const stepX = (SVG_W - CHART_LEFT - PAD_X) / Math.max(days - 1, 1);

    // ── Animation ──
    const revealAnim = useRef(new Animated.Value(0)).current;
    const dotGlowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        revealAnim.setValue(0);
        dotGlowAnim.setValue(0);

        Animated.sequence([
            // Slower, majestic climb
            Animated.timing(revealAnim, {
                toValue: 1,
                duration: 2000,
                // Using an ease-out curve so it starts fast and slows down gracefully
                useNativeDriver: false,
            }),
        ]).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(dotGlowAnim, {
                    toValue: 1,
                    duration: 1500,
                    useNativeDriver: false,
                }),
                Animated.timing(dotGlowAnim, {
                    toValue: 0,
                    duration: 1500,
                    useNativeDriver: false,
                }),
            ])
        ).start();
    }, [focusDailyData]);

    // ── Build the date window ──
    const dateWindow = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const win = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            win.push({
                date: fmtDate(d),
                day: d.getDate(),
                isToday: i === 0,
            });
        }
        return win;
    }, [days]);

    // ── Map DB rows to the window ──
    const { arcPts, basePts, maxMinutes } = useMemo(() => {
        const focusMap = {};
        focusDailyData.forEach(r => { focusMap[r.date] = r.minutes; });

        const ALPHA = 0.2;
        let ema = null;
        const emaByDate = {};
        dateWindow.forEach(({ date }) => {
            const v = focusMap[date] || 0;
            if (ema === null) { ema = v; } else { ema = ALPHA * v + (1 - ALPHA) * ema; }
            emaByDate[date] = ema;
        });

        const windowDates = dateWindow.map(d => d.date);
        const values = windowDates.map(dt => focusMap[dt] || 0);
        const emaValues = windowDates.map(dt => emaByDate[dt] || 0);

        // ── Center-anchored relative mapping ──
        // The EMA average maps to the vertical CENTER of the chart.
        // Both curves oscillate symmetrically above/below this center.
        const avgEma = emaValues.reduce((a, b) => a + b, 0) / emaValues.length;
        const allCombined = [...values, ...emaValues];
        const maxDev = Math.max(
            ...allCombined.map(v => Math.abs(v - avgEma)),
            1 // Minimum 1 to avoid division by zero
        );

        const MID_Y = PAD_TOP + CHART_H / 2;
        const HALF_H = CHART_H / 2 * 0.85; // 85% to leave breathing room at edges

        const mapY = (v) => MID_Y - ((v - avgEma) / maxDev) * HALF_H;

        const sparseArc = windowDates.map((dt, i) => {
            const v = focusMap[dt] || 0;
            return {
                x: CHART_LEFT + i * stepX,
                y: mapY(v),
                v,
            };
        });

        const sparseBase = windowDates.map((dt, i) => {
            const e = emaByDate[dt] ?? 0;
            return {
                x: CHART_LEFT + i * stepX,
                y: mapY(e),
                v: e,
            };
        });

        // Generate high-resolution curve points!
        return { 
            arcPts: computeSmoothPoints(sparseArc, 20),
            basePts: computeSmoothPoints(sparseBase, 10),
            maxMinutes: maxDev 
        };
    }, [focusDailyData, dateWindow, days, stepX, CHART_H]);

    // ── Mood → per-day opacity (灵魂色呼吸) ──
    const dayMoodOpacities = useMemo(() => {
        const moodMap = {};
        moodDailyData.forEach(r => { moodMap[r.date] = r.avgMood; });
        // mood 1→0.25, 2→0.5, 3→0.75, 4→1.0; null→0.3 (沉默)
        return dateWindow.map(({ date }) => {
            const mood = moodMap[date];
            if (mood == null) return 0.35; // 无数据 — 默认淡色
            return 0.25 + (mood - 1) * 0.25; // 线性映射 [1,4] → [0.25, 1.0]
        });
    }, [dateWindow, moodDailyData]);

    // ── Build SVG paths ──
    const linePath = useMemo(() => buildLinearPath(arcPts), [arcPts]);

    // ── Per-day arc segments for mood coloring ──
    const dayArcSegments = useMemo(() => {
        if (!arcPts || arcPts.length < 2) return [];
        const segments = [];
        const ptsPerDay = Math.round(arcPts.length / Math.max(days, 1));
        for (let dayIdx = 0; dayIdx < days; dayIdx++) {
            const startPt = dayIdx * ptsPerDay;
            // Include one extra overlap point to avoid gaps between segments
            const endPt = Math.min((dayIdx + 1) * ptsPerDay + 1, arcPts.length);
            const slice = arcPts.slice(startPt, endPt);
            if (slice.length >= 2) {
                segments.push({
                    path: buildLinearPath(slice),
                    opacity: dayMoodOpacities[dayIdx] ?? 0.35,
                });
            }
        }
        return segments;
    }, [arcPts, days, dayMoodOpacities]);
    const areaPath = useMemo(() => {
        if (!linePath) return '';
        const last = arcPts[arcPts.length - 1];
        const first = arcPts[0];
        return `${linePath} L${last.x},${BOTTOM_Y} L${first.x},${BOTTOM_Y} Z`;
    }, [linePath, arcPts]);

    const basePath = useMemo(() => buildLinearPath(basePts), [basePts]);
    const baseAreaPath = useMemo(() => {
        if (!basePath) return '';
        const last = basePts[basePts.length - 1];
        const first = basePts[0];
        return `${basePath} L${last.x},${BOTTOM_Y} L${first.x},${BOTTOM_Y} Z`;
    }, [basePath, basePts]);

    // ── Animated clip width (reveal left→right) ──
    const clipWidth = revealAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, SVG_W],
    });

    // ── Golden dot position tracking — synced with clip reveal ──
    // Both clipWidth and dot position must use the SAME coordinate space (0 → SVG_W).
    // clipWidth = revealAnim * SVG_W, so dot input must map arc x-positions into [0,1]
    // relative to SVG_W (not relative to arc x-span) to stay in sync.
    const dotInputRange = useMemo(() => {
        if (arcPts.length < 2) return [0, 1];
        // Map each arc point's x-position to a [0, 1] ratio relative to SVG_W,
        // matching exactly how clipWidth reveals pixels from left to right.
        return arcPts.map(p => Math.min(Math.max(p.x / SVG_W, 0), 1));
    }, [arcPts, SVG_W]);

    const dotCx = revealAnim.interpolate({
        inputRange: dotInputRange,
        outputRange: arcPts.map(p => p.x),
        extrapolate: 'clamp',
    });
    const dotCy = revealAnim.interpolate({
        inputRange: dotInputRange,
        outputRange: arcPts.map(p => p.y),
        extrapolate: 'clamp',
    });

    // ── Dot glow radius ──
    const dotGlowR = dotGlowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [10, 16],
    });
    const dotGlowOpacity = dotGlowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.35, 0.12],
    });

    // ── Day labels ──
    const visibleIdx = useMemo(() => {
        const indices = new Set();
        dateWindow.forEach((d, i) => { if (d.isToday || i % 3 === 0) indices.add(i); });
        return indices;
    }, [dateWindow]);

    return (
        <View onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
            <Svg
                width={SVG_W}
                height={height}
                viewBox={`0 0 ${SVG_W} ${height}`}
                style={{ overflow: 'visible' }}
            >
                <Defs>
                    {/* Clip mask for left-to-right reveal */}
                    <ClipPath id="revealClip">
                        <AnimatedRect x="0" y="0" width={clipWidth} height={height} />
                    </ClipPath>

                    {/* EMA 底部实心填充 */}
                    <SvgLinearGradient id="baseGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={color} stopOpacity="0.10" />
                        <Stop offset="100%" stopColor={color} stopOpacity="0.01" />
                    </SvgLinearGradient>

                    {/* 每日波涛渐变 */}
                    <SvgLinearGradient id="eg" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={color} stopOpacity="0.30" />
                        <Stop offset="100%" stopColor={color} stopOpacity="0.00" />
                    </SvgLinearGradient>

                    {/* 金色光点径向渐变 */}
                    <SvgRadialGradient id="dotGlow" cx="50%" cy="50%" r="50%">
                        <Stop offset="0%" stopColor="#FFD700" stopOpacity="0.9" />
                        <Stop offset="40%" stopColor="#FFA500" stopOpacity="0.5" />
                        <Stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
                    </SvgRadialGradient>
                </Defs>

                {/* 底部基准线 */}
                <Line
                    x1={CHART_LEFT} y1={BOTTOM_Y}
                    x2={SVG_W - PAD_X} y2={BOTTOM_Y}
                    stroke="#E5E5EA" strokeWidth={0.5}
                    strokeLinecap="round" opacity={0.4}
                />

                {/* Y轴刻度线 + 标签 */}
                {showYAxis && maxMinutes > 0 && [1, 0.5, 0].map((ratio) => {
                    const yPos = PAD_TOP + CHART_H * (1 - ratio);
                    const val = Math.round(maxMinutes * ratio);
                    return (
                        <React.Fragment key={`y-${ratio}`}>
                            {ratio > 0 && ratio < 1 && (
                                <Line
                                    x1={CHART_LEFT} y1={yPos}
                                    x2={SVG_W - PAD_X} y2={yPos}
                                    stroke="#E5E5EA" strokeWidth={0.5}
                                    strokeDasharray="4 4" opacity={0.4}
                                />
                            )}
                            <SvgText
                                x={CHART_LEFT - 4} y={yPos + 3}
                                textAnchor="end" fontSize={8}
                                fontWeight="500" fill="#AEAEB2"
                            >
                                {fmtMinLabel(val)}
                            </SvgText>
                        </React.Fragment>
                    );
                })}

                {/* ── Animated group (clipped left→right) ── */}
                {/* Base area fill */}
                {baseAreaPath ? <Path d={baseAreaPath} fill="url(#baseGrad)" clipPath="url(#revealClip)" /> : null}

                {/* Arc area fill */}
                {areaPath ? <Path d={areaPath} fill="url(#eg)" clipPath="url(#revealClip)" /> : null}

                {/* EMA baseline — elegant fine dots */}
                {basePath ? (
                    <Path
                        d={basePath}
                        fill="none"
                        stroke={color}
                        strokeWidth={1}
                        strokeOpacity={0.35}
                        strokeDasharray="1.5 5"
                        strokeLinecap="round"
                        clipPath="url(#revealClip)"
                    />
                ) : null}

                {/* Main energy arc — mood-colored segments (灵魂色呼吸) */}
                {dayArcSegments.length > 0 ? (
                    dayArcSegments.map((seg, i) => (
                        <Path
                            key={`arc-seg-${i}`}
                            d={seg.path}
                            fill="none"
                            stroke={color}
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeOpacity={seg.opacity}
                            clipPath="url(#revealClip)"
                        />
                    ))
                ) : linePath ? (
                    <Path
                        d={linePath}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={0.85}
                        clipPath="url(#revealClip)"
                    />
                ) : null}

                {/* ── Golden dot — "自己" 沿弧线攀爬 ── */}
                {arcPts.length > 1 && (
                    <>
                        {/* Outer glow (pulsing) */}
                        <AnimatedCircle
                            cx={dotCx}
                            cy={dotCy}
                            r={dotGlowR}
                            fill="url(#dotGlow)"
                            opacity={dotGlowOpacity}
                        />
                        {/* Golden ring */}
                        <AnimatedCircle
                            cx={dotCx}
                            cy={dotCy}
                            r={5}
                            fill="#FFD700"
                            opacity={0.85}
                        />
                        {/* Bright center */}
                        <AnimatedCircle
                            cx={dotCx}
                            cy={dotCy}
                            r={2.5}
                            fill="#FFFDF0"
                        />
                    </>
                )}
            </Svg>

            {/* Day labels */}
            {!mini && (
                <View style={s.labelsRow}>
                    {dateWindow.map((dl, i) => {
                        if (!visibleIdx.has(i)) return <View key={dl.date} style={{ width: stepX }} />;
                        return (
                            <Bounceable
                                key={dl.date}
                                onPress={() => onDayPress?.(dl.date)}
                               
                                style={[s.labelTouch, { width: stepX }]}
                            >
                                <Text style={[s.labelTxt, dl.isToday && { color, fontWeight: '700' }]}>
                                    {dl.isToday ? '今' : dl.day}
                                </Text>
                            </Bounceable>
                        );
                    })}
                </View>
            )}
        </View>
    );
});

const s = StyleSheet.create({
    labelsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
        marginTop: -14,
    },
    labelTouch: { alignItems: 'center' },
    labelTxt: {
        fontSize: 9,
        fontWeight: '500',
        color: '#AEAEB2',
        fontVariant: ['tabular-nums'],
    },
});

export default EnergyArc;
