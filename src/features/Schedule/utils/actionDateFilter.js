/**
 * actionDateFilter.js
 * 
 * 共享的行动日期过滤工具 — 所有视图必须统一使用此函数
 * 判断一个行动（habit）在指定日期是否应该显示
 * 
 * 检查逻辑（按顺序）：
 * 1. 日期范围：selectedDate 必须在 [start_date, end_date] 之间
 * 2. 频率匹配：daily / weekly / interval / none / one_time
 * 3. 无频率待办：范围内未完成前每天显示；完成一次后，后续日期不再显示
 */

const getFirstCompletionInRange = (completedDates, startDate, endDate) => {
    if (!completedDates || typeof completedDates.forEach !== 'function') {
        return null;
    }

    let firstCompletion = null;
    completedDates.forEach((completedDate) => {
        if (!completedDate) return;
        if (startDate && completedDate < startDate) return;
        if (endDate && completedDate > endDate) return;
        if (!firstCompletion || completedDate < firstCompletion) {
            firstCompletion = completedDate;
        }
    });

    return firstCompletion;
};

/**
 * 判断指定行动在给定日期是否应该显示
 * 
 * @param {Object} action - plans 表中的行动记录
 * @param {string} dateStr - 'YYYY-MM-DD' 格式日期字符串
 * @param {Set<string>} completedDates - 该行动已完成日期集合
 * @returns {boolean} 是否应该在该日期显示
 */
export function shouldShowActionOnDate(action, dateStr, completedDates) {
    if (!action || !dateStr) return false;
    if (action.type !== 'habit') return false;
    if (action.status === 'done' || action.status === 'farewell') return false;

    const checkDate = new Date(dateStr + 'T00:00:00');

    // ── 1. 日期范围检查 ──
    if (action.start_date) {
        const startD = new Date(action.start_date + 'T00:00:00');
        if (checkDate < startD) return false; // 还没开始
    }
    if (action.end_date) {
        const endD = new Date(action.end_date + 'T23:59:59');
        if (checkDate > endD) return false; // 已过期
    }

    // ── 2. 频率匹配 ──
    const freqType = action.frequency_type || 'none';

    // 一次性待办（UI 不显示“待办”选项；没有频率选中即存 'none'）：
    // 在 [start_date, end_date] 范围内未完成前每天显示；任意一天完成后，后续日期消失。
    if (freqType === 'one_time' || freqType === 'none') {
        const firstCompletion = getFirstCompletionInRange(
            completedDates,
            action.start_date || null,
            action.end_date || null,
        );
        if (firstCompletion && dateStr > firstCompletion) {
            return false;
        }
        return true; // 日期范围边界已在上方检查
    }

    // 每日：范围内每天都显示
    if (freqType === 'daily') return true;

    // 每周：检查星期几
    if (freqType === 'weekly') {
        if (!action.frequency_value) return true; // 未设具体星期 = 每天
        const dayOfWeek = checkDate.getDay(); // 0=周日
        return action.frequency_value.split(',').includes(String(dayOfWeek));
    }

    // 间隔：从 start_date 开始每 N 天一次
    if (freqType === 'interval') {
        const interval = parseInt(action.frequency_value);
        if (!interval || interval <= 0) return true;
        const startD = action.start_date
            ? new Date(action.start_date + 'T00:00:00')
            : new Date(action.created_at);
        startD.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((checkDate - startD) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return false;
        return diffDays % interval === 0;
    }

    return true;
}
