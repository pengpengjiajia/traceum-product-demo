/**
 * useTimeRiverData — 时间河流数据计算层
 *
 * 从 TimeRiver.js 抽离：
 *   - 日期窗口 (dateWindow)
 *   - 曲线坐标 (dayBars → realPts → realPath)
 *   - 弹性河岸 (EMA → bandPath)
 *   - 情绪分段 (moodMap → dayArcSegments)
 *   - 寄生珠 (textureDetailedData → textureHitTargets)
 *   - 呼吸光点 (activeDot)
 *   - 趋势文案 (trendText)
 */

import { useMemo } from 'react';

// ── Helpers ──
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Catmull-Rom → 高精度平滑曲线
 */
const computeBezierPath = (pts, segments = 12) => {
    if (!pts || pts.length < 2) return { path: '', pts: pts || [], segs: [] };
    const resultPts = [pts[0]];
    const T = 0.18;
    const maxY = Math.max(...pts.map(p => p.y));
    const minY = Math.min(...pts.map(p => p.y));

    let fullPath = `M${pts[0].x},${pts[0].y}`;
    const bezierSegs = [];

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

        const segmentPath = `M${p1.x},${p1.y} C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
        fullPath += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;

        bezierSegs.push({
            startIdx: i,
            path: segmentPath,
        });

        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const mt = 1 - t;
            const x = mt * mt * mt * p1.x + 3 * mt * mt * t * cp1x + 3 * mt * t * t * cp2x + t * t * t * p2.x;
            const y = mt * mt * mt * p1.y + 3 * mt * mt * t * cp1y + 3 * mt * t * t * cp2y + t * t * t * p2.y;
            resultPts.push({ x, y });
        }
    }
    return { path: fullPath, pts: resultPts, segs: bezierSegs };
};

const buildLinearPath = (pts) => {
    if (!pts || pts.length < 2) return '';
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
        d += ` L${pts[i].x},${pts[i].y}`;
    }
    return d;
};

/**
 * 共享工具：在曲线上插值 Y 坐标
 * 消除 TimeRiver 中三处重复的插值逻辑
 */
export const interpolateYOnCurve = (pts, x) => {
    if (!pts || pts.length < 2) return null;
    // Clamp x to curve bounds
    const clampedX = Math.max(pts[0].x, Math.min(x, pts[pts.length - 1].x));
    for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i].x <= clampedX && pts[i + 1].x >= clampedX) {
            const t = (clampedX - pts[i].x) / Math.max(pts[i + 1].x - pts[i].x, 0.01);
            return pts[i].y + t * (pts[i + 1].y - pts[i].y);
        }
    }
    return pts[pts.length - 1].y;
};

// ── 缩放档位（仅用于 Pinch 吸附触觉反馈）──
export const ZOOM_LEVELS = [14, 30, 90];

/**
 * useTimeRiverData — 核心数据 Hook
 */
export default function useTimeRiverData({
    streamData = [],
    moodDailyData = [],
    textureDetailedData = [],
    days,
    weekNav = false,
    isWeekNavActive,
    containerWidth,
    height,
    timeProgress = null,
}) {
    // ── Layout constants ──
    const PAD_X = 6;
    const PAD_TOP = 8;
    const PAD_BTM = isWeekNavActive ? 0 : 18;
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    const usableW = containerWidth - PAD_X * 2;
    const colW = isWeekNavActive ? usableW / 7 : 0;
    const stepX = isWeekNavActive ? colW : usableW / Math.max(days - 1, 1);
    const colOffset = isWeekNavActive ? colW / 2 : 0;

    const coords = { PAD_X, PAD_TOP, CHART_H, BOTTOM_Y, usableW, colW, stepX, colOffset };

    // ── Date window ──
    const dateWindow = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (isWeekNavActive) {
            const win = [];
            for (let i = -4; i <= 2; i++) {
                const d = new Date(today);
                d.setDate(today.getDate() + i);
                win.push({ date: fmtDate(d), isToday: i === 0, dayOfMonth: d.getDate(), isFuture: i > 0 });
            }
            return win;
        }
        const win = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            win.push({ date: fmtDate(d), isToday: i === 0 });
        }
        return win;
    }, [days, isWeekNavActive]);

    // ── Aggregate stream + mood data → curves ──
    const {
        dayBars, realPts, realPath, bezierSegs,
        bandPath, upperStrokePath, lowerStrokePath,
        hasData, leftEmaValue, leftEmaY,
    } = useMemo(() => {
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
        const bars = dateWindow.map(({ date, isToday, isFuture }) => {
            let totalMin = 0;
            let entries = [];
            if (!isFuture) {
                entries = streamByDate[date] || [];
                totalMin = entries.reduce((s, e) => s + e.minutes, 0);
            }
            const mood = moodMap[date] ?? null;
            return { date, isToday, isFuture, totalMin, entries, mood };
        });

        // Y 轴缩放：包容数据峰值 AND 弹性河岸上限
        let dataPeak = 0;
        bars.forEach(b => {
            if (b.totalMin > dataPeak) dataPeak = b.totalMin;
        });

        // 预扫描 upperEma 最大投影值
        const globalMeanPre = bars.reduce((s, b) => s + b.totalMin, 0) / bars.length || 0;
        let preUpperEma = globalMeanPre;
        const preEnvAlpha = 0.3;
        let maxUpperProjection = dataPeak;
        const PRE_WINDOW = Math.min(7, bars.length);
        const preMins = bars.map(b => b.totalMin);
        for (let i = 0; i < bars.length; i++) {
            const ws = Math.max(0, i - PRE_WINDOW + 1);
            const rMax = Math.max(...preMins.slice(ws, i + 1));
            preUpperEma = (rMax * preEnvAlpha) + (preUpperEma * (1 - preEnvAlpha));
            if (preUpperEma > maxUpperProjection) maxUpperProjection = preUpperEma;
        }

        const peak = Math.max(dataPeak, maxUpperProjection);
        const safePeak = Math.max(peak * 1.15, 1);

        // ★ 相对坐标系：0 值不沉底
        const bottomReserve = height <= 120 ? 0.22 : 0.25;
        const BASELINE_Y = BOTTOM_Y - CHART_H * bottomReserve;
        const maxUpward = BASELINE_Y - PAD_TOP;
        const mapY = (v) => BASELINE_Y - (v / safePeak) * maxUpward * 0.9;

        const segments = days <= 14 ? 8 : days <= 30 ? 6 : 4;

        // Build real-value curve
        const pastBars = bars.filter(b => !b.isFuture);
        const sparseReal = pastBars.map((bar, i) => {
            let cx = PAD_X + colOffset + i * stepX;
            if (isWeekNavActive && bar.isToday && timeProgress !== null) {
                cx = PAD_X + i * colW + Math.min(Math.max(timeProgress, 0), 1) * colW;
            }
            return { x: cx, y: mapY(bar.totalMin), v: bar.totalMin };
        });
        const bezierReal = computeBezierPath(sparseReal, segments);

        // ── 弹性河岸 ──
        const globalMean = bars.reduce((s, b) => s + b.totalMin, 0) / bars.length || 0;
        let ema = globalMean;
        const alpha = 2 / (7 + 1);
        const emaValues = bars.map(b => {
            ema = (b.totalMin * alpha) + (ema * (1 - alpha));
            return ema;
        });

        const pureTotalMins = bars.map(b => b.totalMin);
        const ENVELOPE_WINDOW = Math.min(7, bars.length);
        const WARMUP_DAYS = 3;
        const MIN_HALF_WIDTH = 15;
        let upperEma = globalMean;
        let lowerEma = globalMean;
        const envAlpha = 0.3;

        const sparseUpper = [];
        const sparseLower = [];

        for (let i = 0; i < bars.length; i++) {
            const windowStart = Math.max(0, i - ENVELOPE_WINDOW + 1);
            const windowSlice = pureTotalMins.slice(windowStart, i + 1);
            const rollingMax = Math.max(...windowSlice);
            const rollingMin = Math.min(...windowSlice);

            upperEma = (rollingMax * envAlpha) + (upperEma * (1 - envAlpha));
            lowerEma = (rollingMin * envAlpha) + (lowerEma * (1 - envAlpha));

            const centerEma = emaValues[i];
            const upperMins = Math.max(upperEma, centerEma + MIN_HALF_WIDTH);
            const lowerMins = Math.min(lowerEma, Math.max(centerEma - MIN_HALF_WIDTH, 0));

            const warmupScale = Math.min(1, i / WARMUP_DAYS);
            const finalUpper = centerEma + (upperMins - centerEma) * warmupScale;
            const finalLower = centerEma + (lowerMins - centerEma) * warmupScale;

            const x = PAD_X + colOffset + i * stepX;
            sparseUpper.push({ x, y: Math.max(mapY(finalUpper), PAD_TOP) });
            sparseLower.push({ x, y: Math.min(mapY(finalLower), BOTTOM_Y) });
        }
        const bezierUpper = computeBezierPath(sparseUpper, segments);
        const bezierLower = computeBezierPath(sparseLower, segments);
        const smoothUpper = bezierUpper.pts;
        const smoothLower = bezierLower.pts;

        const upperPolyPath = buildLinearPath(smoothUpper);
        const lowerPolyPath = smoothLower.length >= 2
            ? `L${smoothLower.map(p => `${p.x},${p.y}`).reverse().join(' L')}`
            : '';
        const bandPathStr = upperPolyPath && lowerPolyPath
            ? `${upperPolyPath} ${lowerPolyPath} Z`
            : '';

        const upperStrokePathStr = upperPolyPath;
        const lowerStrokePathStr = buildLinearPath(smoothLower);

        const anyData = bars.some(b => b.totalMin > 0);

        return {
            dayBars: bars,
            realPts: bezierReal.pts,
            realPath: bezierReal.path,
            bezierSegs: bezierReal.segs,
            bandPath: bandPathStr,
            upperStrokePath: upperStrokePathStr,
            lowerStrokePath: lowerStrokePathStr,
            hasData: anyData,
            leftEmaValue: emaValues.length > 0 ? emaValues[0] : 0,
            leftEmaY: emaValues.length > 0 ? mapY(emaValues[0]) : BASELINE_Y,
        };
    }, [streamData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, stepX, days, PAD_X, colOffset, PAD_TOP, height, timeProgress, colW, isWeekNavActive]);

    // ── 情绪驱动的线段分割 ──
    const dayArcSegments = useMemo(() => {
        if (!bezierSegs || bezierSegs.length === 0) return [];

        const moodToOpacity = (mood) => {
            if (mood == null) return 0.35;
            if (mood >= 4) return 1.00;
            if (mood >= 3) return 0.75;
            if (mood >= 2) return 0.50;
            return 0.25;
        };

        return bezierSegs.map((seg) => {
            const pastBars = dayBars.filter(b => !b.isFuture);
            const bar = pastBars[seg.startIdx + 1] || pastBars[seg.startIdx];
            return {
                path: seg.path,
                opacity: moodToOpacity(bar?.mood),
            };
        });
    }, [bezierSegs, dayBars]);

    // ── 寄生珠 ──
    const textureHitTargets = useMemo(() => {
        if (!textureDetailedData || textureDetailedData.length === 0) return [];

        const targets = [];
        const firstDayStr = dateWindow[0].date;
        const lastDayStr = dateWindow[dateWindow.length - 1].date;
        const startOfWindow = new Date(firstDayStr + 'T00:00:00').getTime();
        const endOfWindow = new Date(lastDayStr + 'T23:59:59.999').getTime();

        textureDetailedData.forEach(item => {
            if (item.created_at < startOfWindow || item.created_at > endOfWindow) return;

            const progress = (item.created_at - startOfWindow) / (endOfWindow - startOfWindow);
            const totalW = (dateWindow.length - 1) * stepX;
            const cx = PAD_X + colOffset + progress * totalW;

            // 寄生珠：通过 interpolateYOnCurve 找到曲线在该 X 处的 Y
            const cy = interpolateYOnCurve(realPts, cx) ?? BOTTOM_Y;
            targets.push({ ...item, x: cx, y: cy });
        });
        return targets;
    }, [dateWindow, textureDetailedData, stepX, PAD_X, colOffset, BOTTOM_Y, realPts]);

    // ── 金色光点位置 ──
    const activeDot = useMemo(() => {
        if (realPts.length < 1) return null;
        return realPts[realPts.length - 1];
    }, [realPts]);

    // ── 趋势文案 ──
    const trendText = useMemo(() => {
        if (!hasData || dayBars.length < 7) return null;

        const recent = dayBars.slice(-7);
        const weekAvg = Math.round(
            recent.reduce((sum, b) => sum + b.totalMin, 0) / recent.length
        );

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

    return {
        coords,
        dateWindow,
        dayBars,
        realPts,
        realPath,
        bezierSegs,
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
    };
}
