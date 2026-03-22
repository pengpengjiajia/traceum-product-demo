/**
 * TimeRiver — 时间河流（有机曲线 + 弹性河岸 + 生命纹理）
 *
 * 一个视图同时回答三个问题：
 *   1. 金色有机曲线 — 我的专注趋势在上升还是下降？
 *   2. 弹性河岸带 — 我的生活弹性（稳态变异度）如何？
 *   3. 纹理标记 — 生命的痕迹（想法♦ / 日记●）在时间中的分布
 *
 * 交互：
 *   - 点击日期区域 → 选中该天（onDayPress）
 *   - 长按整体 → 跳转详情（onPress）
 *   - 捏合缩放 → 切换 14 / 30 / 90 天视图
 *
 * Props:
 *   streamData       - Array<{ date, colorType, minutes }>  按灵魂色的每日数据
 *   focusDailyData   - Array<{ date, minutes }>             每日总专注
 *   moodDailyData    - Array<{ date, avgMood }>             每日情绪（调节曲线分段透明度）
 *   days             - number (default 30)  初始天数，可通过捏合缩放改变
 *   height           - number (default 140)
 *   onDayPress       - func(dateStr)
 *   onPress          - func() 整体按压回调
 */

import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Animated, LayoutAnimation } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Bounceable from '@shared/components/ui/Bounceable';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, {
    Rect, Path, Defs, Line, Circle, G, Text as SvgText,
    LinearGradient as SvgLinearGradient,
    RadialGradient as SvgRadialGradient,
    Stop,
} from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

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

// ── 缩放档位 ──
const ZOOM_LEVELS = [14, 30, 90];

const TimeRiver = React.memo(({
    streamData = [],
    focusDailyData = [],
    moodDailyData = [],
    lifeTextureData = [],
    todayStats,
    compact = false,
    days: initialDays = 30,
    height = 110,
    onDayPress,
    onPress,
    onStatPress,
    onTexturePress,  // (date, type:'thought'|'diary') => void
    // ── weekNav 模式 props ──
    weekNav = false,
    selectedDate,
}) => {
    // ── 缩放状态 ──
    const [activeDays, setActiveDays] = useState(weekNav ? 7 : initialDays);
    const days = activeDays;
    const isWeekNavActive = weekNav && days <= 7;

    // ── 金色曲线默认色（未来可从设置页读取）──
    const RIVER_COLOR = '#F5A623';
    const [containerWidth, setContainerWidth] = useState(200);

    // ── 金色光点呼吸灯（useNativeDriver: true，不阻塞 JS 线程） ──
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

    // ── RNGH Gesture.Pinch — 真实数据缩放 + 时间节流 ──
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
            }),
    [weekNav]);

    // ── Date window ──
    const dateWindow = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (isWeekNavActive) {
            // weekNav: 最近 7 天（今天为终点）
            const win = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(today);
                d.setDate(today.getDate() - i);
                win.push({ date: fmtDate(d), isToday: i === 0, dayOfMonth: d.getDate() });
            }
            return win;
        }
        // overview: 过去 N 天
        const win = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            win.push({ date: fmtDate(d), isToday: i === 0 });
        }
        return win;
    }, [days, isWeekNavActive]);

    // ── Layout constants ──
    // ★ PAD_X 是“统一坐标原点”，SVG、星期标签、日期行必须共用同一值
    const PAD_X = 6;
    const PAD_TOP = 8;
    // weekNav 不再用负 margin hack，直接预留底部空间给日期行
    const PAD_BTM = isWeekNavActive ? 0 : 18;
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    
    const usableW = containerWidth - PAD_X * 2;
    const barWidth = Math.max(usableW / days * 0.7, 3);
    // ── 统一坐标系：weekNav 用 7 等宽列，overview 用 N-1 等分间距 ──
    const colW = isWeekNavActive ? usableW / 7 : 0;
    const stepX = isWeekNavActive ? colW : usableW / Math.max(days - 1, 1);
    // weekNav 每列中心点偏移（即 SVG 柱子、曲线点和日期标签共用的 X 坐标）
    const colOffset = isWeekNavActive ? colW / 2 : 0;

    // ── Aggregate stream + focus + mood data ──
    const { dayBars, realPts, realPath, bandPath, hasData } = useMemo(() => {
        // Stream data by date
        const streamByDate = {};
        streamData.forEach(({ date, colorType, minutes }) => {
            if (!streamByDate[date]) streamByDate[date] = [];
            streamByDate[date].push({ colorType, minutes });
        });

        // Mood by date
        const moodMap = {};
        moodDailyData.forEach(r => { moodMap[r.date] = r.avgMood; });

        // Build per-day bars
        const bars = dateWindow.map(({ date, isToday }) => {
            const entries = streamByDate[date] || [];
            const totalMin = entries.reduce((s, e) => s + e.minutes, 0);
            const mood = moodMap[date] ?? null;
            return { date, isToday, totalMin, entries, mood };
        });

        // Y 轴缩放
        let peak = 0;
        bars.forEach(b => {
            if (b.totalMin > peak) peak = b.totalMin;
        });
        const safePeak = Math.max(peak * 1.15, 1);
        const curveBaseY = BOTTOM_Y - (isWeekNavActive ? 8 : 0);
        const mapY = (v) => curveBaseY - (v / safePeak) * CHART_H * 0.85;

        const segments = days <= 14 ? 8 : days <= 30 ? 6 : 4;

        // Build real-value curve
        const sparseReal = bars.map((bar, i) => ({
            x: PAD_X + colOffset + i * stepX, y: mapY(bar.totalMin), v: bar.totalMin,
        }));
        const smoothReal = computeSmoothPoints(sparseReal, segments);
        const realPathStr = buildLinearPath(smoothReal);

        // ── 弹性河岸（滚动标准差）──
        // 计算每天偏差的滚动 σ，组成上下界
        const emaValues = bars.map(b => b.totalMin);
        const SIGMA_WINDOW = Math.min(7, bars.length);
        const sparseUpper = [];
        const sparseLower = [];
        for (let i = 0; i < bars.length; i++) {
            const windowStart = Math.max(0, i - SIGMA_WINDOW + 1);
            const windowSlice = emaValues.slice(windowStart, i + 1);
            const mean = windowSlice.reduce((s, v) => s + v, 0) / windowSlice.length;
            const variance = windowSlice.reduce((s, v) => s + (v - mean) ** 2, 0) / windowSlice.length;
            const sigma = Math.sqrt(variance);
            const baseY = mapY(bars[i].totalMin);
            const sigmaPixels = (sigma / safePeak) * CHART_H * 0.85;
            const x = PAD_X + colOffset + i * stepX;
            sparseUpper.push({ x, y: Math.max(baseY - sigmaPixels, PAD_TOP) });
            sparseLower.push({ x, y: Math.min(baseY + sigmaPixels, curveBaseY) });
        }
        const smoothUpper = computeSmoothPoints(sparseUpper, segments);
        const smoothLower = computeSmoothPoints(sparseLower, segments);
        const upperPath = buildLinearPath(smoothUpper);
        const lowerPath = smoothLower.length >= 2
            ? `L${smoothLower.map(p => `${p.x},${p.y}`).reverse().join(' L')}`
            : '';
        const bandPath = upperPath && lowerPath
            ? `${upperPath} ${lowerPath} Z`
            : '';

        const anyData = bars.some(b => b.totalMin > 0);

        return {
            dayBars: bars,
            realPts: smoothReal,
            realPath: realPathStr,
            bandPath,
            hasData: anyData,
        };
    }, [streamData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, stepX, days, PAD_X, colOffset, PAD_TOP]);

    // ── Trend micro-copy (趋势微文案) ──
    const trendText = useMemo(() => {
        if (!hasData || dayBars.length < 7) return null;

        // 近 7 天均值
        const recent = dayBars.slice(-7);
        const weekAvg = Math.round(
            recent.reduce((sum, b) => sum + b.totalMin, 0) / recent.length
        );

        // 连续上升/下降天数
        let streak = 0;
        let direction = null;
        for (let i = dayBars.length - 1; i > 0; i--) {
            const diff = dayBars[i].totalMin - dayBars[i - 1].totalMin;
            if (diff > 0.5) {
                if (direction === 'down') break;
                direction = 'up';
                streak++;
            } else if (diff < -0.5) {
                if (direction === 'up') break;
                direction = 'down';
                streak++;
            } else break;
        }

        if (streak >= 3 && direction === 'up') {
            return `连续 ${streak} 天上升 ↑`;
        } else if (streak >= 3 && direction === 'down') {
            return `近 ${streak} 天放缓`;
        } else if (weekAvg > 0) {
            return `近 7 天均值 ${weekAvg}m`;
        }
        return null;
    }, [dayBars, hasData]);

    // ── 情绪驱动的线段分割（每天一段，透明度反映情绪） ──
    const dayArcSegments = useMemo(() => {
        if (!realPts || realPts.length < 2) return [];
        const segments = [];
        const ptsPerDay = Math.round(realPts.length / Math.max(days, 1));

        // 情绪→opacity 映射（灵魂色呼吸）
        const moodToOpacity = (mood) => {
            if (mood == null) return 0.35; // 沉默也是表达
            if (mood >= 4) return 1.00;    // 🔥 花开
            if (mood >= 3) return 0.75;    // 😊 晴天
            if (mood >= 2) return 0.50;    // 😐 花落
            return 0.25;                   // 😣 霜降
        };

        for (let dayIdx = 0; dayIdx < days; dayIdx++) {
            const startPt = dayIdx * ptsPerDay;
            const endPt = Math.min((dayIdx + 1) * ptsPerDay + 1, realPts.length);
            const slice = realPts.slice(startPt, endPt);
            if (slice.length >= 2) {
                const bar = dayBars[dayIdx];
                segments.push({
                    path: buildLinearPath(slice),
                    opacity: moodToOpacity(bar?.mood),
                });
            }
        }
        return segments;
    }, [realPts, days, dayBars]);

    // ── Life texture markers ──
    const textureMap = useMemo(() => {
        const m = {};
        lifeTextureData.forEach(r => { m[r.date] = r; });
        return m;
    }, [lifeTextureData]);

    // ── 纹理标记的触控坐标（统一 Pressable 命中检测用） ──
    const textureHitTargets = useMemo(() => {
        const targets = [];
        dateWindow.forEach((dl, i) => {
            const tex = textureMap[dl.date];
            if (!tex) return;
            const cx = PAD_X + colOffset + i * stepX;

            if (tex.thoughts > 0) {
                const dotY = Math.max(BOTTOM_Y - 10, PAD_TOP + 4);
                targets.push({ date: dl.date, type: 'thought', x: cx, y: dotY });
            }
            if (tex.diaries > 0) {
                targets.push({ date: dl.date, type: 'diary', x: cx, y: BOTTOM_Y + 4 });
            }
        });
        return targets;
    }, [dateWindow, textureMap, stepX, PAD_X, colOffset, BOTTOM_Y, PAD_TOP]);

    // ── 金色光点位置（固定在最后一个真实值点） ──
    const lastDot = useMemo(() => {
        if (realPts.length < 2) return null;
        return realPts[realPts.length - 1];
    }, [realPts]);

    const dotGlowOpacity = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [1, 0.5],
    });
    const dotGlowScale = dotGlowAnim.interpolate({
        inputRange: [0, 1], outputRange: [1, 1.8],
    });

    // ── Visible day labels ──
    const visibleLabels = useMemo(() => {
        const set = new Set();
        dateWindow.forEach((d, i) => {
            if (d.isToday || i === 0 || i % 7 === 0) set.add(i);
        });
        return set;
    }, [dateWindow]);

    // ── 点击柱子区域选中日期 ──
    const handleBarPress = useCallback((dateStr) => {
        Haptics.selectionAsync();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        onDayPress?.(dateStr);
    }, [onDayPress]);



    return (
        <GestureDetector gesture={pinchGesture}>
        <View
            onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
            collapsable={false}
        >
                {/* ── Row 1: 今日统计数字（数字是主角） ── */}
                {!compact && todayStats && (
                    <View style={s.statsRow}>
                        {todayStats.focusDisplay ? (
                            <TouchableOpacity
                                onPress={() => onStatPress?.('focus')}
                                activeOpacity={0.7}
                                style={s.statItem}
                            >
                                <Ionicons name="timer-outline" size={14} color="#007AFF" />
                                <Text style={s.statVal}>{todayStats.focusDisplay}</Text>
                                <Text style={s.statLabel}>专注</Text>
                            </TouchableOpacity>
                        ) : null}
                        {todayStats.checkedCount > 0 ? (
                            <TouchableOpacity
                                onPress={() => onStatPress?.('action')}
                                activeOpacity={0.7}
                                style={s.statItem}
                            >
                                <Ionicons name="checkmark-done" size={14} color="#22C55E" />
                                <Text style={[s.statVal, { color: '#22C55E' }]}>{todayStats.checkedCount}</Text>
                                <Text style={s.statLabel}>行动</Text>
                            </TouchableOpacity>
                        ) : null}
                        {todayStats.thoughtCount > 0 ? (
                            <TouchableOpacity
                                onPress={() => onStatPress?.('thought')}
                                activeOpacity={0.7}
                                style={s.statItem}
                            >
                                <Ionicons name="bulb-outline" size={14} color="#F59E0B" />
                                <Text style={[s.statVal, { color: '#F59E0B' }]}>{todayStats.thoughtCount}</Text>
                                <Text style={s.statLabel}>想法</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                )}

                {/* ── Row 2: 趋势文案 + 缩放档位（compact 模式和 weekNav 模式隐藏） ── */}
                {!compact && !isWeekNavActive && (
                    <View style={s.subHeaderRow}>
                        <Text style={s.trendLabel}>
                            {trendText || ' '}
                        </Text>
                        <View style={s.zoomRow}>
                            {ZOOM_LEVELS.map(z => (
                                <TouchableOpacity
                                    key={z}
                                    onPress={() => {
                                        Haptics.selectionAsync();
                                        setActiveDays(z);
                                    }}
                                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                                    style={[s.zoomPill, z === days && s.zoomPillActive]}
                                >
                                    <Text style={[s.zoomText, z === days && s.zoomTextActive]}>{z}天</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}



                <Svg
                    width={containerWidth}
                    height={height}
                    viewBox={`0 0 ${containerWidth} ${height}`}
                    style={{ overflow: 'visible' }}
                >
                    <Defs>
                        {/* Golden wash for focus area */}
                        <SvgLinearGradient id="focusWash" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={RIVER_COLOR} stopOpacity="0.10" />
                            <Stop offset="100%" stopColor={RIVER_COLOR} stopOpacity="0.0" />
                        </SvgLinearGradient>
                        <SvgLinearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={RIVER_COLOR} stopOpacity="0.06" />
                            <Stop offset="50%" stopColor={RIVER_COLOR} stopOpacity="0.04" />
                            <Stop offset="100%" stopColor={RIVER_COLOR} stopOpacity="0.06" />
                        </SvgLinearGradient>
                    </Defs>

                    {/* ── 弹性河岸（变构稳态带） ── */}
                    {bandPath && hasData && (
                        <AnimatedPath
                            d={bandPath}
                            fill="url(#bandFill)"
                            opacity={entryAnim.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1] })}
                        />
                    )}

                    {/* ── 曲线下方淡影 ── */}
                    {realPath && hasData && (
                        <AnimatedPath
                            d={`${realPath} L${realPts[realPts.length - 1].x},${BOTTOM_Y} L${realPts[0].x},${BOTTOM_Y} Z`}
                            fill="url(#focusWash)"
                            opacity={entryAnim.interpolate({ inputRange: [0.5, 1], outputRange: [0, 1] })}
                        />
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

                    {/* ── 金色光点（“你在这里”） ── */}
                    {lastDot && hasData && (
                        <G>
                            <Circle cx={lastDot.x} cy={lastDot.y} r={5} fill={RIVER_COLOR} opacity={0.7} />
                            <Circle cx={lastDot.x} cy={lastDot.y} r={2.5} fill="#FFFFFF" />
                        </G>
                    )}

                    {/* ── Base Line ── */}
                    <Line
                        x1={PAD_X} y1={BOTTOM_Y}
                        x2={usableW + PAD_X} y2={BOTTOM_Y}
                        stroke="#000000" strokeWidth={0.5} opacity={0.03}
                    />

                    {/* ── weekNav 列对齐刻度线 ── */}
                    {isWeekNavActive && dateWindow.map((dl, i) => {
                        const cx = PAD_X + colOffset + i * stepX;
                        return (
                            <Line
                                key={`tick-${i}`}
                                x1={cx} y1={BOTTOM_Y}
                                x2={cx} y2={BOTTOM_Y + 6}
                                stroke="#000000" strokeWidth={0.5} opacity={0.04}
                            />
                        );
                    })}

                    {/* ── Life Texture markers ── */}
                    <G>
                    {dateWindow.map((dl, i) => {
                        const tex = textureMap[dl.date];
                        if (!tex) return null;
                        const cx = PAD_X + colOffset + i * stepX;
                        const elements = [];
                        if (tex.thoughts > 0) {
                            const dotY = Math.max(BOTTOM_Y - 12, PAD_TOP + 4);
                            const r = Math.min(4 + tex.thoughts * 0.5, 6);
                            const d = `M${cx},${dotY-r} L${cx+r*0.6},${dotY} L${cx},${dotY+r} L${cx-r*0.6},${dotY} Z`;
                            elements.push(<Path key={`t-${dl.date}`} d={d} fill="#5AC8FA" fillOpacity={0.85 + Math.min(tex.thoughts * 0.05, 0.15)} />);
                        }
                        if (tex.diaries > 0) {
                            elements.push(<Circle key={`d-${dl.date}`} cx={cx} cy={BOTTOM_Y + 5} r={3.5} fill="#FF9F0A" fillOpacity={0.85} />);
                        }
                        return elements;
                    })}
                    </G>
                </Svg>

                {/* ── 触控层：统一 Pressable — 先检查纹理命中，再fallback到日期选中 ── */}
                <Pressable
                    style={[s.touchLayer, { height, top: trendText ? 19 : 0 }]}
                    onPress={(e) => {
                        const touchX = e.nativeEvent.locationX;
                        const touchY = e.nativeEvent.locationY;

                        // ★ 先检查是否命中纹理标记（24×24 热区）
                        if (onTexturePress) {
                            for (const t of textureHitTargets) {
                                if (Math.abs(touchX - t.x) < 14 && Math.abs(touchY - t.y) < 14) {
                                    onTexturePress(t.date, t.type);
                                    return;
                                }
                            }
                        }

                        // ★ fallback: 选中日期
                        const idx = isWeekNavActive
                            ? Math.floor(touchX / colW)
                            : Math.round((touchX - PAD_X) / stepX);
                        const clamped = Math.min(Math.max(idx, 0), dateWindow.length - 1);
                        handleBarPress(dateWindow[clamped].date);
                    }}
                    onLongPress={() => onPress?.()}
                    delayLongPress={400}
                />

                {/* ── weekNav: 绝对定位日期药丸（与 SVG 共用同一坐标公式） ── */}
                {isWeekNavActive ? (
                    <View style={{ height: 32, overflow: 'visible', marginTop: -4 }}>
                        {dateWindow.map((dl, i) => {
                            const isSelected = dl.date === selectedDate;
                            const cx = PAD_X + colOffset + i * stepX;
                            return (
                                <Bounceable
                                    key={dl.date}
                                    onPress={() => handleBarPress(dl.date)}
                                    scaleTo={0.88}
                                    style={{
                                        position: 'absolute',
                                        left: cx - colW / 2,
                                        width: colW,
                                        top: 0,
                                        alignItems: 'center',
                                        overflow: 'visible',
                                    }}
                                    contentStyle={{ alignItems: 'center', overflow: 'visible' }}
                                >
                                    {/* 日期药丸 */}
                                    <View style={[
                                        s.weekDatePill,
                                        isSelected && s.weekDatePillSelected,
                                        !isSelected && dl.isToday && s.weekDatePillToday,
                                    ]}>
                                        <Text style={[
                                            s.weekDateTxt,
                                            isSelected && s.weekDateTxtSelected,
                                            !isSelected && dl.isToday && s.weekDateTxtToday,
                                        ]}>{dl.dayOfMonth}</Text>
                                    </View>
                                </Bounceable>
                            );
                        })}
                    </View>
                ) : (
                    <View style={s.labelsRow}>
                        {dateWindow.map((dl, i) => {
                            if (!visibleLabels.has(i)) return <View key={dl.date} style={{ width: stepX }} />;
                            const dayNum = parseInt(dl.date.split('-')[2], 10);
                            const monthNum = parseInt(dl.date.split('-')[1], 10);
                            const labelText = dayNum === 1 ? `${monthNum}月` : String(dayNum);
                            return (
                                <TouchableOpacity key={dl.date} onPress={() => handleBarPress(dl.date)} activeOpacity={0.6} style={[s.labelTouch, { width: stepX }]}>
                                    <Text style={[s.labelTxt, dl.isToday && s.labelToday]}>{labelText}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}

                {/* ── 金色光点呼吸灯（Animated.View 覆盖层，useNativeDriver: true） ── */}
                {lastDot && hasData && (
                    <Animated.View
                        pointerEvents="none"
                        style={{
                            position: 'absolute',
                            left: lastDot.x - 10,
                            top: lastDot.y - 10,
                            width: 20, height: 20,
                            borderRadius: 10,
                            backgroundColor: 'rgba(255,215,0,0.3)',
                            opacity: dotGlowOpacity,
                            transform: [{ scale: dotGlowScale }],
                        }}
                    />
                )}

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
    // ── Row 1: 统计数字行 ──
    statsRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 16,
        gap: 16,
        marginBottom: 2,
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    statVal: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111111',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.5,
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '500',
        color: '#AEAEB2',
        marginLeft: 1,
    },
    // ── Row 2: 趋势 + 缩放 ──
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
    labelsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        marginTop: -14,
    },
    labelTouch: { alignItems: 'center' },
    labelTxt: {
        fontSize: 8,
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
    touchLayer: {
        position: 'absolute',
        left: 14,
        right: 14,
        flexDirection: 'row',
    },
    zoomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    zoomPill: {
        paddingHorizontal: 6,
        paddingVertical: 4,
    },
    zoomPillActive: {},
    zoomText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#AEAEB2',
        letterSpacing: 0.5,
    },
    zoomTextActive: {
        color: '#111111',
        fontWeight: '800',
    },
    // ── weekNav 日期选择器 ──
    weekDatePill: {
        width: 28,
        height: 28,
        borderRadius: 6, // 圆角方形药丸
        alignItems: 'center',
        justifyContent: 'center',
    },
    weekDatePillSelected: {
        backgroundColor: '#007AFF',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 4,
    },
    weekDatePillToday: {
        backgroundColor: 'rgba(0,122,255,0.08)',
    },
    weekDateTxt: {
        fontSize: 13,
        fontWeight: '500',
        color: '#AEAEB2',
    },
    weekDateTxtSelected: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    weekDateTxtToday: {
        color: '#007AFF',
        fontWeight: '600',
    },
});

export default TimeRiver;
