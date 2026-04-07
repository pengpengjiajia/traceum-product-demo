/**
 * timeMapping.js — 时间↔坐标 纯函数映射
 *
 * 零 React 依赖。仅接收参数，返回结果。
 * timeToY 和 yToTime 互为精确逆函数（二分搜索保证）。
 *
 * 用法：
 *   const anchors = buildAnchors(timedActions, actionLayouts);
 *   const y = timeToY(mins, anchors, containerH, nowMins);
 *   const mins = yToTime(y, anchors, containerH, nowMins);
 */

import { ACTION_DOT_CENTER, toMins, getEndMins } from './BreathingTimeline.constants';

/**
 * 构建映射锚点（从行动列表 + 布局数据）
 * @returns {Array|null} 锚点数组，或 null（布局未就绪）
 */
export function buildAnchors(timedActions, actionLayouts) {
    if (!timedActions || timedActions.length === 0) return null;

    const anchors = [];
    for (const a of timedActions) {
        const layout = actionLayouts[a.id];
        if (!layout) return null;  // 任一布局缺失 → 整体不就绪
        anchors.push({
            startMins: toMins(a.start_time),
            endMins: getEndMins(a),
            y: layout.y,
            h: Math.max(layout.height, 1),
        });
    }
    return anchors;
}

/**
 * 时间(mins) → Y 坐标(px)
 *
 * 分段线性映射：pre-zone → 行动内 → 间隙 → post-zone
 * 唯一的「非直觉」设计：行动内的起始 Y = anchor.y + DOT（圆点中心）
 */
export function timeToY(mins, anchors, containerH, nowMins = 0) {
    if (!anchors || anchors.length === 0) return 0;

    const DOT = ACTION_DOT_CENTER;
    const first = anchors[0];
    const last = anchors[anchors.length - 1];

    // Pre-zone: [0, firstStart] → [0, first.y + DOT]
    if (mins <= first.startMins) {
        const dotY = first.y + DOT;
        if (first.startMins <= 0 || dotY <= 0) return dotY;
        return (mins / first.startMins) * dotY;
    }

    // Post-zone: [lastEnd, 23:59] → [last.y+last.h, containerH]
    if (mins >= last.endMins) {
        const postEndMins = 1439;
        const gapMins = Math.max(1, postEndMins - last.endMins);
        const postZoneH = Math.max(containerH - (last.y + last.h), 1);
        const progress = Math.min(1, (mins - last.endMins) / gapMins);
        return (last.y + last.h) + progress * postZoneH;
    }

    // 行动内: [anchor.start, anchor.end] → [anchor.y + DOT, anchor.y + anchor.h]
    for (const anchor of anchors) {
        if (mins >= anchor.startMins && mins < anchor.endMins) {
            const dotY = anchor.y + DOT;
            const range = Math.max(anchor.h - DOT, 1);
            const progress = (mins - anchor.startMins) / Math.max(anchor.endMins - anchor.startMins, 1);
            return dotY + progress * range;
        }
    }

    // 间隙: [a.end, b.start] → [a.y+a.h, b.y+DOT]
    for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        if (mins >= a.endMins && mins < b.startMins) {
            const fromY = a.y + a.h;
            const toY = b.y + DOT;
            const progress = (mins - a.endMins) / Math.max(b.startMins - a.endMins, 1);
            return fromY + progress * (toY - fromY);
        }
    }

    return 0;
}

/**
 * Y 坐标(px) → 时间(mins)
 *
 * timeToY 的精确逆函数（二分搜索，15次迭代，精度 ~0.05min）
 * 不单独实现逆映射逻辑 → 不可能和 timeToY 不一致
 */
export function yToTime(targetY, anchors, containerH, nowMins = 0) {
    if (!anchors || anchors.length === 0) return 0;
    let lo = 0, hi = 1439;
    for (let i = 0; i < 15; i++) {
        const mid = (lo + hi) / 2;
        if (timeToY(mid, anchors, containerH, nowMins) < targetY) lo = mid;
        else hi = mid;
    }
    return Math.round((lo + hi) / 2);
}
