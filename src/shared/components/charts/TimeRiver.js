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
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, {
    Rect, Path, Defs, Line, Circle, G, Text as SvgText,
    LinearGradient as SvgLinearGradient,
    RadialGradient as SvgRadialGradient,
    Stop,
} from 'react-native-svg';
import { getSoulAttribute } from '@shared/theme/constants';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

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
}) => {
    // ── 缩放状态 ──
    const [activeDays, setActiveDays] = useState(initialDays);
    const days = activeDays;

    // ── 柱子高度上限：趋势线是主角，柱子是底部点缀 ──
    const RIVERBED_MAX_RATIO = 0.45;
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
                const newDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(MIN_DAYS, pinchRef.current.baseDays / e.scale))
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
                    setActiveDays(newDays);
                }
            })
            .onEnd((e) => {
                const finalDays = Math.round(
                    Math.min(MAX_DAYS, Math.max(MIN_DAYS, pinchRef.current.baseDays / e.scale))
                );
                if (finalDays !== activeDaysRef.current) {
                    setActiveDays(finalDays);
                }
            }),
    []);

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
    const { dayBars, realPts, realPath, hasData } = useMemo(() => {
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
            const mood = moodMap[date];
            const t = mood != null ? (mood - 1) / 3 : 0;
            const r = Math.round(174 + (255 - 174) * t);
            const g = Math.round(174 + (215 - 174) * t);
            const b = Math.round(178 + (0 - 178) * t);
            const moodColor = `rgb(${r},${g},${b})`;
            return { date, isToday, totalMin, entries, moodColor };
        });

        // ── Y 轴缩放 ──
        let peak = 0;
        bars.forEach(b => {
            if (b.totalMin > peak) peak = b.totalMin;
        });
        const safePeak = Math.max(peak * 1.15, 1);
        const mapY = (v) => BOTTOM_Y - (v / safePeak) * CHART_H * 0.88;

        // 动态调整插值密度
        const segments = days <= 14 ? 8 : days <= 30 ? 6 : 4;

        // Build real-value curve
        const sparseReal = bars.map((bar, i) => ({
            x: PAD_X + i * stepX, y: mapY(bar.totalMin), v: bar.totalMin,
        }));
        const smoothReal = computeSmoothPoints(sparseReal, segments);
        const realPathStr = buildLinearPath(smoothReal);

        // 河床纹理柱子
        const riverbedMax = CHART_H * RIVERBED_MAX_RATIO;
        const safeBarMax = Math.max(peak, 1);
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
            realPts: smoothReal,
            realPath: realPathStr,
            hasData: anyData,
        };
    }, [streamData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, barWidth, stepX, days]);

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

    // ── 情绪驱动的线段分割（每天一段，透明度反映情绪） ──
    const dayArcSegments = useMemo(() => {
        if (!realPts || realPts.length < 2) return [];
        const segments = [];
        const ptsPerDay = Math.round(realPts.length / Math.max(days, 1));
        for (let dayIdx = 0; dayIdx < days; dayIdx++) {
            const startPt = dayIdx * ptsPerDay;
            const endPt = Math.min((dayIdx + 1) * ptsPerDay + 1, realPts.length);
            const slice = realPts.slice(startPt, endPt);
            if (slice.length >= 2) {
                segments.push({
                    path: buildLinearPath(slice),
                    color: dayBars[dayIdx]?.moodColor ?? '#AEAEB2',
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

    // ── 纹理标记的触控坐标（用于叠加 TouchableOpacity） ──
    const textureHitTargets = useMemo(() => {
        const targets = [];
        dateWindow.forEach((dl, i) => {
            const tex = textureMap[dl.date];
            if (!tex) return;
            const cx = PAD_X + i * stepX;
            const bar = dayBars[i];

            if (tex.thoughts > 0) {
                const barTop = bar && bar.barH > 0
                    ? (BOTTOM_Y - bar.barH - 8)
                    : (BOTTOM_Y - 10);
                const dotY = Math.max(barTop, PAD_TOP + 4);
                targets.push({ date: dl.date, type: 'thought', x: cx, y: dotY });
            }
            if (tex.diaries > 0) {
                targets.push({ date: dl.date, type: 'diary', x: cx, y: BOTTOM_Y + 4 });
            }
        });
        return targets;
    }, [dateWindow, textureMap, dayBars, stepX, PAD_X, BOTTOM_Y, PAD_TOP]);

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
                        {/* Soft blue wash for active focus area */}
                        <SvgLinearGradient id="focusWash" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor="#007AFF" stopOpacity="0.08" />
                            <Stop offset="100%" stopColor="#007AFF" stopOpacity="0.0" />
                        </SvgLinearGradient>
                    </Defs>

                    {/* ── Real focus area (Fade in) ── */}
                    {realPath && hasData && (
                        <AnimatedPath
                            d={`${realPath} L${realPts[realPts.length - 1].x},${BOTTOM_Y} L${realPts[0].x},${BOTTOM_Y} Z`}
                            fill="url(#focusWash)"
                            opacity={entryAnim.interpolate({ inputRange: [0.5, 1], outputRange: [0, 1] })}
                        />
                    )}

                    {/* ── Minimalist Full-Rounded Pills ── */}
                    {hasData && dayBars.map((bar, i) => {
                        if (bar.barH === 0) return null;
                        // Find dominant color
                        let maxEntry = null;
                        let domMins = -1;
                        bar.entries.forEach(e => {
                            if (e.minutes > domMins) { domMins = e.minutes; maxEntry = e; }
                        });
                        const color = maxEntry ? getSoulAttribute(maxEntry.colorType).color : '#C7C7CC';
                        const w = Math.max(usableW / days * 0.45, 3);
                        const pillX = PAD_X + i * stepX - w / 2;
                        return (
                            <AnimatedRect
                                key={bar.date}
                                x={pillX}
                                y={BOTTOM_Y - bar.barH}
                                width={w}
                                height={bar.barH}
                                rx={w / 2}
                                ry={w / 2}
                                fill={color}
                                opacity={entryAnim.interpolate({ inputRange: [0.2, 0.8], outputRange: [0, 0.4] })}
                                style={{ transform: [{ translateY: entryAnim.interpolate({ inputRange: [0, 1], outputRange: [bar.barH, 0] }) }] }}
                            />
                        );
                    })}

                    {/* ── Smooth Animated Path Line ── */}
                    {realPath && hasData ? (
                        <AnimatedPath
                            d={realPath}
                            fill="none"
                            stroke="#007AFF"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeOpacity={entryAnim.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.8] })}
                            strokeDasharray={2000}
                            strokeDashoffset={entryAnim.interpolate({ inputRange: [0, 1], outputRange: [2000, 0] })}
                        />
                    ) : null}

                    {/* ── Subdued Golden Dot ── */}
                    {lastDot && hasData && (
                        <G>
                            <Circle cx={lastDot.x} cy={lastDot.y} r={5} fill="#007AFF" opacity={0.6} />
                            <Circle cx={lastDot.x} cy={lastDot.y} r={2.5} fill="#FFFFFF" />
                        </G>
                    )}

                    {/* ── Base Line ── */}
                    <Line
                        x1={PAD_X} y1={BOTTOM_Y}
                        x2={usableW + PAD_X} y2={BOTTOM_Y}
                        stroke="#000000" strokeWidth={0.5} opacity={0.03}
                    />

                    {/* ── Life Texture markers ── */}
                    <G>
                    {dateWindow.map((dl, i) => {
                        const tex = textureMap[dl.date];
                        if (!tex) return null;
                        const cx = PAD_X + i * stepX;
                        const bar = dayBars[i];
                        const elements = [];
                        if (tex.thoughts > 0) {
                            const barTop = bar && bar.barH > 0 ? (BOTTOM_Y - bar.barH - 8) : (BOTTOM_Y - 10);
                            const dotY = Math.max(barTop, PAD_TOP + 4);
                            const r = Math.min(2.5 + tex.thoughts * 0.4, 4);
                            const d = `M${cx},${dotY-r} L${cx+r*0.5},${dotY} L${cx},${dotY+r} L${cx-r*0.5},${dotY} Z`;
                            elements.push(<Path key={`t-${dl.date}`} d={d} fill="#5AC8FA" fillOpacity={0.6 + Math.min(tex.thoughts * 0.08, 0.25)} />);
                        }
                        if (tex.diaries > 0) {
                            elements.push(<Circle key={`d-${dl.date}`} cx={cx} cy={BOTTOM_Y + 4} r={2.5} fill="#FF9F0A" fillOpacity={0.6} />);
                        }
                        return elements;
                    })}
                    </G>
                </Svg>

                {/* ── 触控层：单个 Pressable 替代 N 个 TouchableOpacity，通过坐标计算命中日期 ── */}
                <Pressable
                    style={[s.touchLayer, { height, top: trendText ? 19 : 0 }]}
                    onPress={(e) => {
                        const idx = Math.floor((e.nativeEvent.locationX) / stepX);
                        const clamped = Math.min(Math.max(idx, 0), dateWindow.length - 1);
                        handleBarPress(dateWindow[clamped].date);
                    }}
                    onLongPress={() => onPress?.()}
                    delayLongPress={400}
                />

                {/* ── 纹理标记触控热区 ── */}
                {onTexturePress && textureHitTargets.map(t => (
                    <TouchableOpacity
                        key={`hit-${t.date}-${t.type}`}
                        activeOpacity={0.6}
                        onPress={() => onTexturePress(t.date, t.type)}
                        style={{
                            position: 'absolute',
                            left: t.x - 12,
                            top: (trendText ? 19 : 0) + t.y - 12,
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            zIndex: 10,
                        }}
                    />
                ))}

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
});

export default TimeRiver;
