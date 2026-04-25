/**
 * timeMapping.js — 清醒日时间河床映射
 *
 * Rail 是底层时间结构，不由行动行撑开。主轴从日出前短缓冲开始，
 * 不让凌晨睡眠时间占掉主视觉空间；行动、自然标记、Moment、意识指针都投影到同一条河床上。
 */

import {
    DAY_CANVAS_BOTTOM_INSET,
    DAY_CANVAS_TOP_INSET,
    DAY_END_MINS,
    DAY_PRE_SUNRISE_BUFFER_MINS,
    DAY_START_MINS,
    toMins,
    getEndMins,
} from './BreathingTimeline.constants';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function getAwakeDayTimeRange(sunriseMins = 360) {
    return {
        startMins: clamp(
            sunriseMins - DAY_PRE_SUNRISE_BUFFER_MINS,
            DAY_START_MINS,
            DAY_END_MINS - 1,
        ),
        endMins: DAY_END_MINS,
    };
}

export function getDayCanvasRange(containerH) {
    const height = Math.max(containerH || 0, DAY_CANVAS_TOP_INSET + DAY_CANVAS_BOTTOM_INSET + 1);
    const startY = DAY_CANVAS_TOP_INSET;
    const endY = Math.max(startY + 1, height - DAY_CANVAS_BOTTOM_INSET);
    return { startY, endY, height };
}

/**
 * 分钟 → Rail Y。唯一清醒日映射真相源。
 */
export function dayTimeToY(mins, containerH, timeRange = null) {
    const { startY, endY } = getDayCanvasRange(containerH);
    const rangeStart = timeRange?.startMins ?? DAY_START_MINS;
    const rangeEnd = timeRange?.endMins ?? DAY_END_MINS;
    const boundedMins = clamp(mins || 0, rangeStart, rangeEnd);
    const progress = (boundedMins - rangeStart) / Math.max(rangeEnd - rangeStart, 1);
    return startY + progress * (endY - startY);
}

/**
 * Rail Y → 分钟。dayTimeToY 的直接逆映射。
 */
export function dayYToTime(targetY, containerH, timeRange = null) {
    const { startY, endY } = getDayCanvasRange(containerH);
    const rangeStart = timeRange?.startMins ?? DAY_START_MINS;
    const rangeEnd = timeRange?.endMins ?? DAY_END_MINS;
    const boundedY = clamp(targetY || 0, startY, endY);
    const progress = (boundedY - startY) / Math.max(endY - startY, 1);
    return Math.round(rangeStart + progress * (rangeEnd - rangeStart));
}

/**
 * 构建行动锚点（仅用于跨越行动边界的触感，不再作为坐标真相源）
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
