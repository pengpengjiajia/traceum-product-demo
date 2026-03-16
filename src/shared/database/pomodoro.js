/**
 * pomodoro.js
 * 
 * 专注系统数据操作 (Focus Sessions)
 * 记录行动的专注时长，支持正计时（stopwatch）和倒计时（countdown）两种模式
 */

import { db } from "./core";

/**
 * 保存一次专注记录
 * @param {string} planId - 行动 ID
 * @param {number} duration - 实际专注时长（秒）
 * @param {number|null} targetDuration - 目标时长（秒），正计时模式为 null
 * @param {string} mode - 'stopwatch' | 'countdown'
 * @param {string|null} note - 可选感悟
 */
export const saveFocusSession = async (
    planId,
    duration,
    targetDuration = null,
    mode = "stopwatch",
    note = null,
    overrideDate = null,
) => {
    try {
        const id =
            "focus_" +
            Date.now().toString(36) +
            Math.random().toString(36).substring(2, 6);
        const date = overrideDate || new Date().toISOString().split("T")[0];
        const now = Date.now();

        await db.runAsync(
            `INSERT INTO focus_sessions (id, plan_id, date, duration, target_duration, mode, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            id,
            planId,
            date,
            duration,
            targetDuration,
            mode,
            note,
            now,
        );
        return { id, plan_id: planId, date, duration, target_duration: targetDuration, mode, note, created_at: now };
    } catch (e) {
        console.error("saveFocusSession failed:", e);
        return null;
    }
};

/**
 * 获取某行动某天的专注记录
 */
export const getFocusSessionsByDate = async (planId, date) => {
    try {
        return await db.getAllAsync(
            "SELECT * FROM focus_sessions WHERE plan_id = ? AND date = ? ORDER BY created_at DESC",
            planId,
            date,
        );
    } catch (e) {
        console.error("getFocusSessionsByDate failed:", e);
        return [];
    }
};

/**
 * 获取某行动的所有专注记录
 */
export const getFocusSessionsByPlan = async (planId) => {
    try {
        return await db.getAllAsync(
            "SELECT * FROM focus_sessions WHERE plan_id = ? ORDER BY created_at DESC",
            planId,
        );
    } catch (e) {
        console.error("getFocusSessionsByPlan failed:", e);
        return [];
    }
};

/**
 * 获取今日专注统计
 * @returns {{ count: number, totalMinutes: number }}
 */
export const getTodayFocusStats = async (planId) => {
    try {
        const today = new Date().toISOString().split("T")[0];
        const result = await db.getFirstAsync(
            "SELECT COUNT(*) as count, COALESCE(SUM(duration), 0) as totalSeconds FROM focus_sessions WHERE plan_id = ? AND date = ?",
            planId,
            today,
        );
        return {
            count: result?.count || 0,
            totalMinutes: Math.round((result?.totalSeconds || 0) / 60),
        };
    } catch (e) {
        console.error("getTodayFocusStats failed:", e);
        return { count: 0, totalMinutes: 0 };
    }
};

/**
 * 获取今日全局专注统计（所有行动合计）
 * @returns {{ count: number, totalMinutes: number }}
 */
export const getTodayFocusStatsGlobal = async () => {
    try {
        const today = new Date().toISOString().split("T")[0];
        const result = await db.getFirstAsync(
            "SELECT COUNT(*) as count, COALESCE(SUM(duration), 0) as totalSeconds FROM focus_sessions WHERE date = ?",
            today,
        );
        return {
            count: result?.count || 0,
            totalMinutes: Math.round((result?.totalSeconds || 0) / 60),
        };
    } catch (e) {
        console.error("getTodayFocusStatsGlobal failed:", e);
        return { count: 0, totalMinutes: 0 };
    }
};

/**
 * 获取总体专注统计
 * @returns {{ totalSessions: number, totalMinutes: number, avgMinutes: number }}
 */
export const getFocusStats = async (planId) => {
    try {
        const result = await db.getFirstAsync(
            "SELECT COUNT(*) as total, COALESCE(SUM(duration), 0) as totalSeconds, COALESCE(AVG(duration), 0) as avgSeconds FROM focus_sessions WHERE plan_id = ?",
            planId,
        );
        return {
            totalSessions: result?.total || 0,
            totalMinutes: Math.round((result?.totalSeconds || 0) / 60),
            avgMinutes: Math.round((result?.avgSeconds || 0) / 60),
        };
    } catch (e) {
        console.error("getFocusStats failed:", e);
        return { totalSessions: 0, totalMinutes: 0, avgMinutes: 0 };
    }
};

/**
 * 获取今日所有专注记录（含行动名称）
 * @returns {Array<{ id, plan_id, plan_title, duration, mode, note, created_at }>}
 */
export const getTodayFocusSessionsWithPlan = async () => {
    try {
        const today = new Date().toISOString().split("T")[0];
        return await db.getAllAsync(
            `SELECT fs.id, fs.plan_id, fs.duration, fs.mode, fs.note, fs.created_at,
                    p.title as plan_title, p.color_type
             FROM focus_sessions fs
             LEFT JOIN plans p ON fs.plan_id = p.id
             WHERE fs.date = ?
             ORDER BY fs.created_at DESC`,
            today,
        );
    } catch (e) {
        console.error("getTodayFocusSessionsWithPlan failed:", e);
        return [];
    }
};

/**
 * 删除单条专注记录
 */
export const deleteFocusSession = async (id) => {
    try {
        await db.runAsync("DELETE FROM focus_sessions WHERE id = ?", id);
        return true;
    } catch (e) {
        console.error("deleteFocusSession failed:", e);
        return false;
    }
};

/**
 * 获取日期范围内每天的专注分钟数汇总
 * 用于 EnergyArc 能量弧线的数据驱动
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {Array<{ date: string, minutes: number }>}
 */
export const getFocusDailyByRange = async (startDate, endDate) => {
    try {
        const rows = await db.getAllAsync(
            `SELECT fs.date,
                    CAST(COALESCE(SUM(fs.duration * COALESCE(tw.weight, 1.0)), 0) AS REAL) / 60.0 as minutes
             FROM focus_sessions fs
             LEFT JOIN plans p ON fs.plan_id = p.id
             LEFT JOIN tag_weights tw ON p.color_type = tw.tag_key
             WHERE fs.date >= ? AND fs.date <= ?
             GROUP BY fs.date
             ORDER BY fs.date ASC`,
            startDate,
            endDate,
        );
        return rows.map(r => ({ date: r.date, minutes: Math.round(r.minutes) }));
    } catch (e) {
        console.error('getFocusDailyByRange failed:', e);
        return [];
    }
};

/**
 * 删除某行动某天的所有打卡产生的专注记录（mode = 'checkin'）
 */
export const deleteFocusSessionsByPlanDate = async (planId, date) => {
    try {
        await db.runAsync(
            "DELETE FROM focus_sessions WHERE plan_id = ? AND date = ? AND mode = 'checkin'",
            planId, date,
        );
        return true;
    } catch (e) {
        console.error("deleteFocusSessionsByPlanDate failed:", e);
        return false;
    }
};

/**
 * 获取某长期目标下所有行动在日期范围内每天的专注分钟数
 * 包含直接挂在目标上的行动和挂在目标下项目上的行动
 * @param {string} goalId - 长期目标 ID
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {Array<{ date: string, minutes: number }>}
 */
export const getGoalFocusDailyByRange = async (goalId, startDate, endDate) => {
    try {
        const rows = await db.getAllAsync(
            `SELECT fs.date,
                    CAST(COALESCE(SUM(fs.duration), 0) AS REAL) / 60.0 as minutes
             FROM focus_sessions fs
             WHERE fs.plan_id IN (
                 SELECT id FROM plans WHERE parent_id = ? AND type = 'habit'
                 UNION
                 SELECT id FROM plans WHERE type = 'habit' AND parent_id IN (
                     SELECT id FROM plans WHERE parent_id = ? AND type = 'project'
                 )
             )
             AND fs.date >= ? AND fs.date <= ?
             GROUP BY fs.date
             ORDER BY fs.date ASC`,
            goalId, goalId, startDate, endDate,
        );
        return rows.map(r => ({ date: r.date, minutes: Math.round(r.minutes) }));
    } catch (e) {
        console.error('getGoalFocusDailyByRange failed:', e);
        return [];
    }
};

/**
 * 时间河流数据：按灵魂色分组的每日专注分钟数
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {Array<{ date: string, colorType: string, minutes: number }>}
 */
export const getStreamDailyByRange = async (startDate, endDate) => {
    try {
        const rows = await db.getAllAsync(
            `SELECT fs.date,
                    COALESCE(p.color_type, 'pure') as colorType,
                    CAST(COALESCE(SUM(fs.duration), 0) AS REAL) / 60.0 as minutes
             FROM focus_sessions fs
             LEFT JOIN plans p ON fs.plan_id = p.id
             WHERE fs.date >= ? AND fs.date <= ?
             GROUP BY fs.date, COALESCE(p.color_type, 'pure')
             ORDER BY fs.date ASC`,
            startDate, endDate,
        );
        return rows.map(r => ({
            date: r.date,
            colorType: r.colorType || 'pure',
            minutes: Math.round(r.minutes * 10) / 10,
        }));
    } catch (e) {
        console.error('getStreamDailyByRange failed:', e);
        return [];
    }
};

/**
 * 目标范围的时间河流数据：按灵魂色分组的每日专注分钟数（限定在某目标下）
 * 包含直接挂在目标上的行动和挂在目标下项目上的行动
 * @param {string} goalId - 长期目标 ID
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {Array<{ date: string, colorType: string, minutes: number }>}
 */
export const getGoalStreamDailyByRange = async (goalId, startDate, endDate) => {
    try {
        const rows = await db.getAllAsync(
            `SELECT fs.date,
                    COALESCE(p.color_type, 'pure') as colorType,
                    CAST(COALESCE(SUM(fs.duration), 0) AS REAL) / 60.0 as minutes
             FROM focus_sessions fs
             LEFT JOIN plans p ON fs.plan_id = p.id
             WHERE fs.plan_id IN (
                 SELECT id FROM plans WHERE parent_id = ? AND type = 'habit'
                 UNION
                 SELECT id FROM plans WHERE type = 'habit' AND parent_id IN (
                     SELECT id FROM plans WHERE parent_id = ? AND type = 'project'
                 )
             )
             AND fs.date >= ? AND fs.date <= ?
             GROUP BY fs.date, COALESCE(p.color_type, 'pure')
             ORDER BY fs.date ASC`,
            goalId, goalId, startDate, endDate,
        );
        return rows.map(r => ({
            date: r.date,
            colorType: r.colorType || 'pure',
            minutes: Math.round(r.minutes * 10) / 10,
        }));
    } catch (e) {
        console.error('getGoalStreamDailyByRange failed:', e);
        return [];
    }
};
