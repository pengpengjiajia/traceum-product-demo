/**
 * useTimeRiverData — 时间河流数据计算层
 *
 * 从 TimeRiver.js 抽离：
 *   - 日期窗口 (dateWindow)
 *   - 曲线坐标 (dayBars → curvePoints → realPts)
 *   - 弹性河岸 (EMA → upperPts / lowerPts)
 *   - 寄生珠 (textureDetailedData → textureHitTargets)
 *   - 呼吸光点 (activeDot)
 *   - 趋势文案 (trendText)
 *
 * v2: Skia 迁移 — 移除 SVG path string 生成，改为输出坐标数组
 */

import { useMemo } from 'react';

// ── Helpers ──
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * 从稀疏控制点 → 密集插值点（Catmull-Rom → Cubic Bezier 插值）
 * 用于探索游标 Y 坐标查询、寄生珠 Y 坐标计算
 */
const interpolatePoints = (pts, segments = 12) => {
    if (!pts || pts.length < 2) return pts || [];
    const result = [pts[0]];
    const T = 0.18;

    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(i - 1, 0)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(i + 2, pts.length - 1)];

        const cp1x = p1.x + (p2.x - p0.x) * T;
        const cp1y = p1.y + (p2.y - p0.y) * T;
        const cp2x = p2.x - (p3.x - p1.x) * T;
        const cp2y = p2.y - (p3.y - p1.y) * T;

        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const mt = 1 - t;
            const x = mt*mt*mt*p1.x + 3*mt*mt*t*cp1x + 3*mt*t*t*cp2x + t*t*t*p2.x;
            const y = mt*mt*mt*p1.y + 3*mt*mt*t*cp1y + 3*mt*t*t*cp2y + t*t*t*p2.y;
            result.push({ x, y });
        }
    }
    return result;
};

/**
 * 共享工具：在曲线上插值 Y 坐标
 */
export const interpolateYOnCurve = (pts, x) => {
    if (!pts || pts.length < 2) return null;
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
    const PAD_X = isWeekNavActive ? 18 : 16;
    const PAD_TOP = 14;
    const PAD_BTM = isWeekNavActive ? 16 : 20;
    const CHART_H = height - PAD_TOP - PAD_BTM;
    const BOTTOM_Y = PAD_TOP + CHART_H;
    const usableW = Math.max(containerWidth - PAD_X * 2, 1);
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
        dayBars, curvePoints, realPts,
        upperPts, lowerPts,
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

        // Build curve control points (sparse)
        // 铁律：河岸与金线共享同一时间地平线。
        // 首页 7 天视图包含未来两天占位，但曲线和河岸都必须止于今天，
        // 否则会出现“右侧空河道继续延伸、金线却已经结束”的视觉分裂。
        const visibleRiverBars = bars.filter(b => !b.isFuture);
        const sparse = visibleRiverBars.map((bar, i) => {
            let cx = PAD_X + colOffset + i * stepX;
            if (isWeekNavActive && bar.isToday && timeProgress !== null) {
                cx = PAD_X + i * colW + Math.min(Math.max(timeProgress, 0), 1) * colW;
            }
            return { x: cx, y: mapY(bar.totalMin), v: bar.totalMin };
        });

        // Dense interpolated points (for explore Y lookup + pearl positioning)
        const dense = interpolatePoints(sparse, segments);

        // ── 弹性河岸 ──
        const globalMean = visibleRiverBars.reduce((s, b) => s + b.totalMin, 0) / visibleRiverBars.length || 0;
        let ema = globalMean;
        const alpha = 2 / (7 + 1);
        const emaValues = visibleRiverBars.map(b => {
            ema = (b.totalMin * alpha) + (ema * (1 - alpha));
            return ema;
        });

        const pureTotalMins = visibleRiverBars.map(b => b.totalMin);
        const ENVELOPE_WINDOW = Math.min(7, bars.length);
        const WARMUP_DAYS = 3;
        const MIN_HALF_WIDTH = 15;
        let upperEma = globalMean;
        let lowerEma = globalMean;
        const envAlpha = 0.3;

        const sparseUpper = [];
        const sparseLower = [];

        for (let i = 0; i < visibleRiverBars.length; i++) {
            const bar = visibleRiverBars[i];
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

            // 河岸表达“稳态范围”，但视觉上仍必须包裹金线本身。
            const wrappedUpper = Math.max(finalUpper, bar.totalMin + MIN_HALF_WIDTH);
            const wrappedLower = Math.min(finalLower, Math.max(bar.totalMin - MIN_HALF_WIDTH, 0));

            let x = PAD_X + colOffset + i * stepX;
            if (isWeekNavActive && bar.isToday && timeProgress !== null) {
                x = PAD_X + i * colW + Math.min(Math.max(timeProgress, 0), 1) * colW;
            }

            sparseUpper.push({ x, y: Math.max(mapY(wrappedUpper), PAD_TOP) });
            sparseLower.push({ x, y: Math.min(mapY(wrappedLower), BOTTOM_Y) });
        }

        const denseUpper = interpolatePoints(sparseUpper, segments).map((point) => {
            const curveY = interpolateYOnCurve(dense, point.x);
            if (curveY == null) return point;
            return {
                ...point,
                y: Math.max(PAD_TOP, Math.min(point.y, curveY - 12)),
            };
        });

        const denseLower = interpolatePoints(sparseLower, segments).map((point) => {
            const curveY = interpolateYOnCurve(dense, point.x);
            if (curveY == null) return point;
            return {
                ...point,
                y: Math.min(BOTTOM_Y, Math.max(point.y, curveY + 12)),
            };
        });

        const anyData = visibleRiverBars.some(b => b.totalMin > 0);

        return {
            dayBars: bars,
            curvePoints: sparse,
            realPts: dense,
            upperPts: denseUpper,
            lowerPts: denseLower,
            hasData: anyData,
            leftEmaValue: emaValues.length > 0 ? emaValues[0] : 0,
            leftEmaY: emaValues.length > 0 ? mapY(emaValues[0]) : BASELINE_Y,
        };
    }, [streamData, moodDailyData, dateWindow, CHART_H, BOTTOM_Y, stepX, days, PAD_X, colOffset, PAD_TOP, height, timeProgress, colW, isWeekNavActive]);

    // ── 寄生珠 ──
    const textureHitTargets = useMemo(() => {
        if (!textureDetailedData || textureDetailedData.length === 0) return [];

        const targets = [];
        textureDetailedData.forEach(item => {
            const createdAt = new Date(item.created_at);
            const itemDate = fmtDate(createdAt);
            const dayIdx = dateWindow.findIndex((d) => d.date === itemDate);
            if (dayIdx < 0 || dateWindow[dayIdx]?.isFuture) return;

            const mins = createdAt.getHours() * 60 + createdAt.getMinutes();
            const dayProgress = Math.max(0, Math.min(1, mins / 1440));
            const cx = isWeekNavActive
                ? PAD_X + dayIdx * colW + dayProgress * colW
                : PAD_X + Math.min(dayIdx + dayProgress, dateWindow.length - 1) * stepX;

            const cy = interpolateYOnCurve(realPts, cx) ?? BOTTOM_Y;
            targets.push({ ...item, x: cx, y: cy });
        });
        return targets;
    }, [dateWindow, textureDetailedData, stepX, PAD_X, BOTTOM_Y, realPts, isWeekNavActive, colW]);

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
    };
}
