/**
 * actionHelpers.js
 * 
 * 共享的行动显示工具函数
 * 统一了 DaseinView 和 ScheduleView 中重复的映射/排序逻辑
 */

import { getSoulAttribute } from '@shared/theme/constants';

/**
 * 计算连续打卡天数
 * P1: 原在 ../utils.js（孤立文件），已合并到此处。
 */
export const calculateStreak = (planId, habitLogs) => {
    if (!habitLogs[planId]) return 0;
    const dates = Array.from(habitLogs[planId]).sort((a, b) => new Date(b) - new Date(a));
    if (dates.length === 0) return 0;

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) return 0;

    let streak = 0;
    let currentDate = new Date(dates[0]);
    for (let i = 0; i < dates.length; i++) {
        const d = new Date(dates[i]);
        if (i === 0) { streak = 1; currentDate = d; continue; }
        const diff = (currentDate - d) / (1000 * 60 * 60 * 24);
        if (diff === 1) { streak++; currentDate = d; } else break;
    }
    return streak;
};

/**
 * 构建 planMap 用于 O(1) 查找，避免 O(n) find()
 * 缓存引用，只在 plans 数组变更时重建
 */
let _cachedPlans = null;
let _planMap = new Map();

function getPlanMap(plans) {
    if (plans === _cachedPlans) return _planMap;
    _cachedPlans = plans;
    _planMap = new Map(plans.map(p => [p.id, p]));
    return _planMap;
}

const EMPTY_CTX = { contextText: null, visionId: null, visionTitle: null };

/**
 * 追溯行动的上下文文本（所属目标/项目名）
 * 行动 → 项目(parent) → 目标(parent的parent)
 * 行动 → 目标(parent)
 * 返回 { contextText, visionId, visionTitle }
 */
function getContext(action, planMap) {
    if (!action.parent_id) return EMPTY_CTX;
    const parent = planMap.get(action.parent_id);
    if (!parent) return EMPTY_CTX;

    if (parent.type === 'goal') {
        return { contextText: `🎯${parent.title}`, visionId: parent.id, visionTitle: parent.title };
    }
    if (parent.type === 'project') {
        const grandParent = parent.parent_id ? planMap.get(parent.parent_id) : null;
        if (grandParent?.type === 'goal') {
            return { contextText: `🎯${grandParent.title}`, visionId: grandParent.id, visionTitle: grandParent.title };
        }
        return { contextText: `📂${parent.title}`, visionId: null, visionTitle: null };
    }
    return EMPTY_CTX;
}

/**
 * 为行动添加显示所需的附加字段
 * 
 * @param {Object} action - plans 表中的行动记录
 * @param {Array} plans - 完整 plans 列表（用于追溯上下文）
 * @param {Object} habitLogs - { planId: Set<dateStr> }
 * @param {string} dateStr - 'YYYY-MM-DD' 当前/选中日期
 * @returns {Object} 带有 _soul, _streak, _isChecked, _contextText, _visionId, _visionTitle, _subtitle, _class 的增强行动对象
 */
export function enrichActionForDisplay(action, plans, habitLogs, dateStr) {
    const planMap = getPlanMap(plans);
    const streak = calculateStreak(action.id, habitLogs);
    const soul = getSoulAttribute(action.color_type);

    // 频率文本
    const freqMap = {
        daily: '每日',
        weekly: '每周',
        interval: action.frequency_value ? `每${action.frequency_value}天` : '间隔',
    };
    const freqText = freqMap[action.frequency_type] || '每日';
    const timeText = action.start_time && action.end_time
        ? `${action.start_time}-${action.end_time}`
        : '';
    const streakText = streak > 0 ? `连续 ${streak} 天 🔥` : '';
    const parts = [freqText, timeText].filter(Boolean).join(' ');
    const subtitle = [parts, streakText].filter(Boolean).join(' · ') || '加油，开始新的坚持！';

    const ctx = getContext(action, planMap);

    return {
        ...action,
        _class: 'habit',
        _soul: soul,
        _isChecked: habitLogs[action.id]?.has(dateStr) || false,
        _streak: streak,
        _subtitle: subtitle,
        _contextText: ctx.contextText,
        _visionId: ctx.visionId,
        _visionTitle: ctx.visionTitle,
    };
}

/**
 * 按 start_time 排序行动列表
 * 有时间的在前（升序），无时间的在后
 */
export function sortActionsByTime(actions) {
    return actions.sort((a, b) => {
        if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time);
        if (a.start_time && !b.start_time) return -1;
        if (!a.start_time && b.start_time) return 1;
        return 0;
    });
}
