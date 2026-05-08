/**
 * diaryHintEngine.js — 日记提示语情境感知引擎
 *
 * 纯函数，零副作用。根据当前上下文生成提示语。
 * 模块化设计：便于独立修改/替换/删除。
 *
 * 哲学根基：§3.4 ❸ —— 提示语不是 UI 文案，是被调整过角度的镜子。
 *   沉默 → 开放（不预设）
 *   低情绪 → 温柔（第一版不传 avgMood，作为未来兼容分支保留）
 *   沉浸后 → 具名（不问做了什么，问下面还有什么）
 *   深夜 → 简短（不打扰）
 */

/**
 * @param {object} ctx
 * @param {number} ctx.hour           - 当前小时 (0-23)
 * @param {number} ctx.checkedCount   - 今日已打卡行动数
 * @param {number} ctx.focusMinutes   - 今日累计专注分钟数
 * @param {string} [ctx.currentActionTitle] - 当前行动的标题（仅今日、有当前行动时）
 * @param {number} [ctx.avgMood]      - 今日已打卡行动的平均 mood（1-4，无数据时为 null）
 * @param {number} [ctx.thoughtCount] - 今日关联想法数
 * @param {(key: string, fallback: string, params?: object) => string} [ctx.t]
 * @returns {string} 提示语
 */
export function getDiaryHint(ctx) {
    const {
        hour = new Date().getHours(),
        checkedCount = 0,
        focusMinutes = 0,
        currentActionTitle = null,
        avgMood = null,
        t = (_key, fallback, params) => {
            let text = fallback;
            Object.entries(params || {}).forEach(([name, value]) => {
                text = text.replace(new RegExp(`{{${name}}}`, 'g'), String(value));
            });
            return text;
        },
    } = ctx;

    // ── 1. 深度沉浸后 + 有当前行动名 → 具名邀请 ──
    if (focusMinutes >= 180 && currentActionTitle) {
        return t('schedule.diaryHints.afterAction', '在{{title}}之后，浮现了什么', {
            title: currentActionTitle,
        });
    }

    // ── 2. 深度沉浸后（无当前行动名）── 
    if (focusMinutes >= 180) {
        return t('schedule.diaryHints.afterFocus', '沉浸之后，浮现了什么');
    }

    // ── 3. 情绪偏低 → 温柔，不加问号（§3.4 ❸ 明确要求）──
    if (avgMood !== null && avgMood > 0 && avgMood <= 1.5) {
        return t('schedule.diaryHints.lowMood', '今天经历了什么');
    }

    // ── 4. 沉默天（无打卡 & 无专注）──
    if (checkedCount === 0 && focusMinutes === 0) {
        if (hour >= 18) return t('schedule.diaryHints.quietDay', '安静的一天');
        return t('schedule.diaryHints.dayStart', '今天从什么开始');
    }

    // ── 5. 高活跃 ──
    if (checkedCount >= 3) {
        return t('schedule.diaryHints.activeDay', '做了这么多，有什么浮上来');
    }

    // ── 6. 深夜 ──
    if (hour >= 23 || hour < 5) {
        return t('schedule.diaryHints.lateNight', '夜深了');
    }

    // ── 7. 晚间 ──
    if (hour >= 20) {
        return t('schedule.diaryHints.evening', '今天，有什么想留下的');
    }

    // ── 8. 默认 ──
    return t('schedule.diaryHints.default', '记录此刻');
}
