/**
 * actionHelpers.js
 * 
 * 共享的行动显示工具函数
 * 统一了 DaseinView 和 ScheduleView 中重复的映射/排序逻辑
 *
 * enrichActionForDisplay 为每个行动注入：
 *   _soul      灵魂色（来自 color_type）
 *   _isChecked 当日是否已打卡
 *   _streak    连续打卡天数
 *   _contextText 上下文文本（所属愿景/项目名）
 *   _visionId  所属愿景 ID（用于「朝向」视角分组）
 *   _visionTitle 所属愿景标题
 *   _mood      旧版当日打卡情绪值 1-4（第一版不参与 UI，仅保留数据兼容）
 *              数据来源：habitMoods[planId][dateStr]
 */

import { getColorLabelParts, getSoulAttribute } from '@shared/theme/constants';
import { formatLocalDate } from '@shared/utils/date';
import { extractMentionTitles } from '@shared/database/mentionParser';
import { getActionEndTime, getActionStartTime } from './actionTime';

/**
 * 计算连续打卡天数
 * P1: 原在 ../utils.js（孤立文件），已合并到此处。
 */
export const calculateStreak = (planId, habitLogs) => {
    if (!habitLogs[planId]) return 0;
    const dates = Array.from(habitLogs[planId]).sort((a, b) => new Date(b) - new Date(a));
    if (dates.length === 0) return 0;

    const today = new Date();
    const todayStr = formatLocalDate(today);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatLocalDate(yesterday);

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

const EMPTY_CTX = {
    contextText: null,
    projectId: null,
    projectTitle: null,
    visionId: null,
    visionTitle: null,
};

const normalizePreviewText = (value) => String(value || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^[\s>*-]+/gm, '')
    .replace(/[_*~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const pickActionBodyText = (action) => normalizePreviewText(
    action.content || action.description || action.note || action.notes || '',
);

const getMentionLabels = (action) => {
    const mentionSource = [
        action.content,
        action.description,
        action.note,
        action.notes,
    ].filter(Boolean).join('\n');
    return extractMentionTitles(mentionSource).slice(0, 3);
};

/**
 * 追溯行动的上下文文本（所属项目名）
 * 行动 → 项目(parent) → 目标(parent的parent)
 * 返回 { contextText, visionId, visionTitle }
 * 
 * contextText 显示直接所属的 **项目** 名（当下视角）
 * visionId/visionTitle 保留最顶层目标（朝向视角分组）
 */
function getContext(action, planMap) {
    if (!action.parent_id) return EMPTY_CTX;
    const parent = planMap.get(action.parent_id);
    if (!parent) return EMPTY_CTX;

    if (parent.type === 'project') {
        const grandParent = parent.parent_id ? planMap.get(parent.parent_id) : null;
        // ★ 当下视角: contextText 显示项目名（直接父级）
        //   朝向视角: visionId/visionTitle 仍指向顶层目标
        if (grandParent?.type === 'goal') {
            return {
                contextText: parent.title,
                projectId: parent.id,
                projectTitle: parent.title,
                visionId: grandParent.id,
                visionTitle: grandParent.title,
            };
        }
        return {
            contextText: parent.title,
            projectId: parent.id,
            projectTitle: parent.title,
            visionId: null,
            visionTitle: null,
        };
    }
    return EMPTY_CTX;
}

const getExplicitSoulType = (colorType) => {
    const parts = getColorLabelParts(colorType);
    return parts.color ? colorType : null;
};

function resolveActionSoul(action, planMap) {
    const ownColorType = getExplicitSoulType(action.color_type);
    if (ownColorType) return getSoulAttribute(ownColorType);

    const parent = action.parent_id ? planMap.get(action.parent_id) : null;
    if (parent?.type !== 'project') return getSoulAttribute(action.color_type);

    const parentColorType = getExplicitSoulType(parent?.color_type);
    if (parentColorType) return getSoulAttribute(parentColorType);

    const grandParent = parent?.parent_id ? planMap.get(parent.parent_id) : null;
    const grandParentColorType = getExplicitSoulType(grandParent?.color_type);
    if (grandParentColorType) return getSoulAttribute(grandParentColorType);

    return getSoulAttribute(action.color_type);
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
export function enrichActionForDisplay(action, plans, habitLogs, dateStr, habitMoods) {
    const planMap = getPlanMap(plans);
    const streak = calculateStreak(action.id, habitLogs);
    const soul = resolveActionSoul(action, planMap);
    const startTime = getActionStartTime(action);
    const endTime = getActionEndTime(action);

    // 频率文本
    const normalizedFreqType = action.frequency_type || 'none';
    const freqMap = {
        daily: '每日',
        weekly: '每周',
        interval: action.frequency_value ? `每${action.frequency_value}天` : '间隔',
        one_time: '',
        none: '',
    };
    const freqText = freqMap[normalizedFreqType] || '';
    const timeText = startTime && endTime
        ? `${startTime}-${endTime}`
        : '';
    const streakText = streak > 0 ? `连续 ${streak} 天 🔥` : '';
    const isTodo = normalizedFreqType === 'one_time' || normalizedFreqType === 'none';
    const deadlineText = isTodo && action.end_date
        ? `截止 ${action.end_date.substring(5).replace('-', '/')}`
        : '';
    const parts = [freqText, timeText].filter(Boolean).join(' ');
    const subtitle = [parts, deadlineText, streakText].filter(Boolean).join(' · ') || '加油，开始新的坚持！';

    const ctx = getContext(action, planMap);

    // 旧版情绪值：第一版不展示、不写入，仅保留历史数据兼容。
    const mood = habitMoods?.[action.id]?.[dateStr] ?? null;

    return {
        ...action,
        ...(startTime ? { start_time: startTime, _startTime: startTime } : {}),
        ...(endTime ? { end_time: endTime, _endTime: endTime } : {}),
        _class: 'habit',
        _soul: soul,
        _isChecked: habitLogs[action.id]?.has(dateStr) || false,
        _streak: streak,
        _subtitle: subtitle,
        _contextText: ctx.contextText,
        _projectId: ctx.projectId,
        _projectTitle: ctx.projectTitle,
        _visionId: ctx.visionId,
        _visionTitle: ctx.visionTitle,
        _bodyText: pickActionBodyText(action),
        _locationText: action.location || null,
        _mentionLabels: getMentionLabels(action),
        _mood: mood,
    };
}

/**
 * 按 start_time 排序行动列表
 * 有时间的在前（升序），无时间的在后
 */
export function sortActionsByTime(actions) {
    return actions.sort((a, b) => {
        const aStart = getActionStartTime(a);
        const bStart = getActionStartTime(b);
        if (aStart && bStart) return aStart.localeCompare(bStart);
        if (aStart && !bStart) return -1;
        if (!aStart && bStart) return 1;
        return 0;
    });
}
