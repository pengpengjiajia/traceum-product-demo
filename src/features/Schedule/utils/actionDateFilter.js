/**
 * actionDateFilter.js
 * 
 * 共享的行动日期过滤工具 — 所有视图必须统一使用此函数
 * 判断一个行动（habit）在指定日期是否应该显示
 * 
 * 检查逻辑（按顺序）：
 * 1. 日期范围：selectedDate 必须在 [start_date, end_date] 之间
 * 2. 频率匹配：daily / weekly / interval / one_time
 */

/**
 * 判断指定行动在给定日期是否应该显示
 * 
 * @param {Object} action - plans 表中的行动记录
 * @param {string} dateStr - 'YYYY-MM-DD' 格式日期字符串
 * @returns {boolean} 是否应该在该日期显示
 */
export function shouldShowActionOnDate(action, dateStr) {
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
    const freqType = action.frequency_type || 'daily';

    // 一次性待办（UI 选择器存 'none'，代码中也兼容 'one_time'）：
    // 在 [start_date, end_date] 范围内每天显示
    // 打卡后 status='done' → 被上方 L22 过滤掉 → 自动消失
    if (freqType === 'one_time' || freqType === 'none') {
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
