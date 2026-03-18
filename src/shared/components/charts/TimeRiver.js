/**
 * TimeRiver — 时间河流（合并视图 + EMA 趋势线）
 *
 * 一个视图同时回答两个问题：
 *   1. 彩色堆叠柱（河床纹理） — 我的时间流向哪里？
 *   2. EMA 趋势实线 — 我在上升还是下降？
 *   3. 金色光点 — 「自己」沿趋势线攀爬
 *
 * 交互：
 *   - 点击柱子/标签 → 选中该天（onDayPress）
 *   - 点击整体 → 跳转详情（onPress）
 *   - 捏合缩放 → 切换 14 / 30 / 90 天视图
 *
 * Props:
 *   streamData       - Array<{ date, colorType, minutes }>  按灵魂色的每日数据
 *   focusDailyData   - Array<{ date, minutes }>             每日总专注（用于 EMA 计算）
 *   moodDailyData    - Array<{ date, avgMood }>             每日情绪（调节柱子明度）
 *   days             - number (default 30)  初始天数，可通过捏合缩放改变
 *   height           - number (default 140)
 *   onDayPress       - func(dateStr)
 *   onPress          - func() 整体按压回调
 */

import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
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
}) => {
    // ── 缩放状态 ──
    const [activeDays, setActiveDays] = useState(initialDays);
    const days = activeDays;

    // ── 柱子高度上限：趋势线是主角，柱子是底部点缀 ──
    const RIVERBED_MAX_RATIO = 0.45;
    const [containerWidth, setContainerWidth] = useState(200);
    const revealAnim = useRef(new Animated.Value(0)).current;
    const dotGlowAnim = useRef(new Animated.Value(0)).current;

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
                // 时间节流：每 150ms 最多一次 re-render（⁈6/秒）
                if (now - pinchRef.current.lastUpdateTs < 150) return;
                const newDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(MIN_DAYS, pinchRef.current.baseDays / e.scale))
                );
                if (newDays !== activeDaysRef.current) {
                    pinchRef.current.lastUpdateTs = now;
                    // haptic
                    const crossed = ZOOM_LEVELS.find(z =>
                        (z > Math.min(pinchRef.current.lastHapticDays, newDays)) &&
                        (z <= Math.max(pinchRef.current.lastHapticDays, newDays))
                    );
                    if (crossed) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        pinchRef.current.lastHapticDays = newDays;
                    }
                    setActiveDays(newDays);
                }
            })
            .onEnd((e) => {
                // 松手时确保最终值生效
                const finalDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(MIN_DAYS, pinchRef.current.baseDays / e.scale))
                );
                if (finalDays !== activeDaysRef.current) {
                    setActiveDays(finalDays);
                }
            }),
    []);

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
    const PAD_TOP = 6;
    const PAD_BTM = 18;
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    const usableW = containerWidth - PAD_X * 2;
    const barWidth = Math.max(usableW / days * 0.7, 3);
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

        // Build per-day bars
        const bars = dateWindow.map(({ date, isToday }) => {
            const entries = streamByDate[date] || [];
            const totalMin = entries.reduce((s, e) => s + e.minutes, 0);
            const emaVal = emaByDate[date] || 0;

            // Mood → opacity multiplier (1=low mood/dim, 4=high mood/bright)
            const mood = moodMap[date];
            const moodAlpha = mood != null ? 0.4 + (mood - 1) * 0.2 : 0.65;

            return { date, isToday, totalMin, emaVal, entries, moodAlpha };
        });

        // ── 分离 Y 轴缩放 ──
        // EMA 用自己的峰值填满图表，柱子用柱子峰值 + 限高
        let barPeak = 0;
        let emaPeak = 0;
        bars.forEach(b => {
            if (b.totalMin > barPeak) barPeak = b.totalMin;
            if (b.emaVal > emaPeak) emaPeak = b.emaVal;
        });
        const safeBarMax = Math.max(barPeak, 1);
        const safeEmaMax = Math.max(emaPeak * 1.15, 1); // 15% headroom

        // EMA Y-mapping: 填满图表高度（保留 12% 顶部留白）
        const mapEmaY = (v) => BOTTOM_Y - (v / safeEmaMax) * CHART_H * 0.88;

        // Build EMA curve points
        const sparseEma = bars.map((bar, i) => ({
            x: PAD_X + i * stepX,
            y: mapEmaY(bar.emaVal),
        }));
        const smoothEma = computeSmoothPoints(sparseEma, 10);
        const emaPathStr = buildLinearPath(smoothEma);

        // Attach Y mapping to bars
        // 河床纹理：柱子用自己的峰值缩放，再限高
        const riverbedMax = CHART_H * RIVERBED_MAX_RATIO;
        const enrichedBars = bars.map((bar, i) => ({
            ...bar,
            x: PAD_X + i * stepX - barWidth / 2,
            barH: bar.totalMin > 0
                ? Math.min(Math.max((bar.totalMin / safeBarMax) * CHART_H * 0.5, 3), riverbedMax)
                : 0,
        }));

        const anyData = bars.some(b => b.totalMin > 0);

        return {
            dayBars: enrichedBars,
            emaPts: smoothEma,
            emaPath: emaPathStr,
            maxVal: safeBarMax,
            hasData: anyData,
        };
    }, [streamData, focusDailyData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, barWidth, stepX]);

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
            const diff = dayBars[i].emaVal - dayBars[i - 1].emaVal;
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

    // ── 点击柱子区域选中日期 ──
    const handleBarPress = useCallback((dateStr) => {
        Haptics.selectionAsync();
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

                {/* ── Row 2: 趋势文案 + 缩放档位（compact 模式隐藏） ── */}
                {!compact && (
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
                        {/* Clip mask for left→right reveal */}
                        <ClipPath id="riverRevealClip">
                            <AnimatedRect x="0" y="0" width={clipWidth} height={height + 20} />
                        </ClipPath>

                        {/* EMA area gradient fill — 增强可见度 */}
                        <SvgLinearGradient id="emaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor="#FFD700" stopOpacity="0.18" />
                            <Stop offset="100%" stopColor="#FFD700" stopOpacity="0.02" />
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
                            // Single color bar — 河床纹理（无圆角）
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
                                    rx={1}
                                    ry={1}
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
                                    rx={isTop ? 1 : 0}
                                    ry={isTop ? 1 : 0}
                                    fill={segColor}
                                    opacity={Animated.multiply(fadeIn, bar.moodAlpha)}
                                />
                            );
                        });
                    })}

                    {/* ── EMA trend line — 主角：实线、加粗、高对比 ── */}
                    {emaPath && hasData ? (
                        <Path
                            d={emaPath}
                            fill="none"
                            stroke="#FFD700"
                            strokeWidth={2}
                            strokeOpacity={0.7}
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

                {/* ── 柱子触控层 — 透明覆盖，点击选中日期 ── */}
                <View style={[s.touchLayer, { height, top: trendText ? 19 : 0 }]} pointerEvents="box-none">
                    {dateWindow.map((dl, i) => (
                        <TouchableOpacity
                            key={dl.date}
                            onPress={() => handleBarPress(dl.date)}
                            onLongPress={() => onPress?.()}
                            delayLongPress={400}
                            activeOpacity={0.7}
                            style={{ width: stepX, height: '100%' }}
                        />
                    ))}
                </View>

                {/* ── Day labels（月初显示月份，消除跨月混乱） ── */}
                <View style={s.labelsRow}>
                    {dateWindow.map((dl, i) => {
                        if (!visibleLabels.has(i)) return <View key={dl.date} style={{ width: stepX }} />;
                        const dayNum = parseInt(dl.date.split('-')[2], 10);
                        const monthNum = parseInt(dl.date.split('-')[1], 10);
                        const labelText = dayNum === 1 ? `${monthNum}月`
                            : String(dayNum);
                        return (
                            <TouchableOpacity
                                key={dl.date}
                                onPress={() => handleBarPress(dl.date)}
                                activeOpacity={0.6}
                                style={[s.labelTouch, { width: stepX }]}
                            >
                                <Text style={[s.labelTxt, dl.isToday && s.labelToday]}>
                                    {labelText}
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
        paddingVertical: 2,
        borderRadius: 8,
    },
    zoomPillActive: {
        backgroundColor: 'rgba(0,122,255,0.08)',
    },
    zoomText: {
        fontSize: 9,
        fontWeight: '500',
        color: '#C7C7CC',
    },
    zoomTextActive: {
        color: '#007AFF',
        fontWeight: '600',
    },
});

export default TimeRiver;
