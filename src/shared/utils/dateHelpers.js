/**
 * dateHelpers - 日期/时间相关的纯工具函数
 *
 * 使用方：DaseinView, 以及需要相对时间展示的任意组件
 */

/**
 * 将时间戳转为"刚刚"/"X分钟前"等相对时间文本
 * @param {number|string} timestamp 时间戳（毫秒）或 ISO 字符串
 * @returns {string} 中文相对时间
 */
export const getRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const now = Date.now();
    const ts = typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime();
    const diff = Math.max(0, now - ts);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}天前`;
    if (days < 30) return `${Math.floor(days / 7)}周前`;
    return `${Math.floor(days / 30)}月前`;
};
