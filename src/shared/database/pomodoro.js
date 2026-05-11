/**
 * pomodoro.js
 * 
 * 专注系统数据操作 (Focus Sessions)
 * 记录行动的专注时长，支持正计时（stopwatch）和倒计时（countdown）两种模式
 */

import { db } from "./core";
import { getTodayDate } from "@shared/utils/date";

const toSqlText = (value) => {
    if (value == null) return null;
    const text = String(value).trim();
    return text.length > 0 ? text : null;
};

const toSqlInteger = (value) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.round(numeric) : null;
};

const buildSqlInsertValues = (values) => {
    const params = [];
    const placeholders = values.map((value) => {
        if (value == null) {
            return "NULL";
        }
        params.push(value);
        return "?";
    });
    return { placeholders, params };
};

/**
 * 保存一次专注记录
 * @param {string|null} planId - 行动 ID；为空时表示不归属行动的纯专注
 * @param {number} duration - 实际专注时长（秒）
 * @param {number|null} targetDuration - 目标时长（秒），正计时模式为 null
 * @param {string} mode - 'stopwatch' | 'countdown' | 'pomodoro' | 'checkin'
 * @param {string|null} note - 未来扩展字段；当前专注 UI 固定传 null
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
        const durationSeconds = toSqlInteger(duration);
        if (!durationSeconds || durationSeconds <= 0) {
            return null;
        }

        const id =
            "focus_" +
            Date.now().toString(36) +
            Math.random().toString(36).substring(2, 6);
        const safePlanId = toSqlText(planId);
        const date = toSqlText(overrideDate) || getTodayDate();
        const targetSeconds = toSqlInteger(targetDuration);
        const safeTargetDuration =
            targetSeconds && targetSeconds > 0 ? targetSeconds : null;
        const safeMode = toSqlText(mode) || "stopwatch";
        const safeNote = toSqlText(note);
        const now = Date.now();
        const { placeholders, params } = buildSqlInsertValues([
            id,
            safePlanId,
            date,
            durationSeconds,
            safeTargetDuration,
            safeMode,
            safeNote,
            now,
        ]);

        await db.runAsync(
            `INSERT INTO focus_sessions (id, plan_id, date, duration, target_duration, mode, note, created_at)
       VALUES (${placeholders.join(", ")})`,
            ...params,
        );
        return {
            id,
            plan_id: safePlanId,
            date,
            duration: durationSeconds,
            target_duration: safeTargetDuration,
            mode: safeMode,
            note: safeNote,
            created_at: now,
        };
    } catch (e) {
        console.error("saveFocusSession failed:", e);
        return null;
    }
};











/**
 * 获取某日全局专注统计（所有行动合计）
 * 横条补记(mode='checkin')和专注计时器记录共用 focus_sessions，因此这里不按 mode 过滤。
 * @returns {{ count: number, totalMinutes: number }}
 */
export const getFocusStatsGlobalByDate = async (date = getTodayDate()) => {
    try {
        const result = await db.getFirstAsync(
            "SELECT COUNT(*) as count, COALESCE(SUM(duration), 0) as totalSeconds FROM focus_sessions WHERE date = ?",
            date,
        );
        return {
            count: result?.count || 0,
            totalMinutes: Math.round((result?.totalSeconds || 0) / 60),
        };
    } catch (e) {
        console.error("getFocusStatsGlobalByDate failed:", e);
        return { count: 0, totalMinutes: 0 };
    }
};

export const getTodayFocusStatsGlobal = async () => getFocusStatsGlobalByDate(getTodayDate());

/**
 * 获取某日每个行动的实际投入分钟数（横滑 scrub + focus timer 合计）
 * @param {string} date - 'YYYY-MM-DD'
 * @returns {Object<string, number>} { planId: totalMinutes }
 */
export const getFocusMinutesByPlanForDate = async (date = getTodayDate()) => {
    try {
        const rows = await db.getAllAsync(
            `SELECT plan_id, COALESCE(SUM(duration), 0) as totalSeconds
             FROM focus_sessions
             WHERE date = ? AND plan_id IS NOT NULL
             GROUP BY plan_id`,
            date,
        );
        const map = {};
        for (const row of rows) {
            if (row.plan_id) {
                map[row.plan_id] = Math.round((row.totalSeconds || 0) / 60);
            }
        }
        return map;
    } catch (e) {
        console.error("getFocusMinutesByPlanForDate failed:", e);
        return {};
    }
};




/**
 * 获取某日所有专注记录（含行动名称）
 * @returns {Array<{ id, plan_id, plan_title, duration, mode, note, created_at }>}
 */
export const getFocusSessionsWithPlanByDate = async (date = getTodayDate()) => {
    try {
        return await db.getAllAsync(
            `SELECT fs.id, fs.plan_id, fs.duration, fs.mode, fs.note, fs.created_at,
                    COALESCE(p.title, '纯专注') as plan_title, COALESCE(p.color_type, 'pure') as color_type
             FROM focus_sessions fs
             LEFT JOIN plans p ON fs.plan_id = p.id
             WHERE fs.date = ?
             ORDER BY fs.created_at DESC`,
            date,
        );
    } catch (e) {
        console.error("getFocusSessionsWithPlanByDate failed:", e);
        return [];
    }
};

export const getTodayFocusSessionsWithPlan = async () => getFocusSessionsWithPlanByDate(getTodayDate());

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

const toDate = (dateStr) => new Date(`${dateStr}T00:00:00`);

const formatDateFromLocalDate = (date) => {
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const buildDailyWindow = (startDate, endDate, dailyRows) => {
    const byDate = new Map(
        (dailyRows || []).map((row) => [
            row.date,
            {
                date: row.date,
                minutes: Math.round(row.minutes || 0),
                sessionCount: row.sessionCount || 0,
            },
        ]),
    );
    const days = [];
    const cursor = toDate(startDate);
    const end = toDate(endDate);

    while (cursor <= end) {
        const date = formatDateFromLocalDate(cursor);
        days.push(byDate.get(date) || { date, minutes: 0, sessionCount: 0 });
        cursor.setDate(cursor.getDate() + 1);
    }

    return days;
};

const groupRowsBy = (rows, key) =>
    (rows || []).reduce((acc, row) => {
        const value = row[key];
        if (!value) return acc;
        if (!acc[value]) acc[value] = [];
        acc[value].push(row);
        return acc;
    }, {});

const getPlanPath = (row) => {
    const project =
        row.parent_type === "project"
            ? { id: row.parent_id, title: row.parent_title }
            : null;
    const goal =
        row.parent_type === "goal"
            ? { id: row.parent_id, title: row.parent_title }
            : row.grand_type === "goal"
                ? { id: row.grand_id, title: row.grand_title }
                : null;

    return { project, goal };
};

/**
 * 回望页专注回放数据：近一段时间的日趋势 + 每日行动、规划、实体、想法关联。
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 */
export const getFocusReviewByRange = async (startDate, endDate) => {
    try {
        const [dailyRows, sessionRows] = await Promise.all([
            db.getAllAsync(
                `SELECT date,
                        CAST(COALESCE(SUM(duration), 0) AS REAL) / 60.0 as minutes,
                        COUNT(*) as sessionCount
                 FROM focus_sessions
                 WHERE date >= ? AND date <= ?
                 GROUP BY date
                 ORDER BY date ASC`,
                startDate,
                endDate,
            ),
            db.getAllAsync(
                `SELECT fs.id, fs.date, fs.plan_id, fs.duration, fs.mode, fs.note, fs.created_at,
                        action.title as action_title,
                        COALESCE(action.color_type, 'pure') as color_type,
                        parent.id as parent_id,
                        parent.title as parent_title,
                        parent.type as parent_type,
                        grand.id as grand_id,
                        grand.title as grand_title,
                        grand.type as grand_type
                 FROM focus_sessions fs
                 LEFT JOIN plans action
                   ON fs.plan_id = action.id AND action.deleted_at IS NULL
                 LEFT JOIN plans parent
                   ON action.parent_id = parent.id AND parent.deleted_at IS NULL
                 LEFT JOIN plans grand
                   ON parent.parent_id = grand.id AND grand.deleted_at IS NULL
                 WHERE fs.date >= ? AND fs.date <= ?
                 ORDER BY fs.date DESC, fs.created_at DESC`,
                startDate,
                endDate,
            ),
        ]);

        const actionIds = [
            ...new Set(sessionRows.map((row) => row.plan_id).filter(Boolean)),
        ];
        let itemRows = [];
        let thoughtRows = [];

        if (actionIds.length > 0) {
            const placeholders = actionIds.map(() => "?").join(",");
            [itemRows, thoughtRows] = await Promise.all([
                db.getAllAsync(
                    `SELECT hi.habit_id as action_id,
                            i.id,
                            i.title,
                            hi.unit as link_unit
                     FROM habit_items hi
                     INNER JOIN items i ON i.id = hi.item_id
                     WHERE hi.habit_id IN (${placeholders})
                       AND i.deleted_at IS NULL
                     ORDER BY i.updated_at DESC, i.created_at DESC`,
                    ...actionIds,
                ),
                db.getAllAsync(
                    `SELECT l.source_id as action_id,
                            t.id,
                            t.title,
                            t.content,
                            t.date,
                            t.type,
                            t.created_at
                     FROM links l
                     INNER JOIN thoughts t ON t.id = l.target_id
                     WHERE l.source_type = 'habit'
                       AND l.target_type = 'thought'
                       AND l.link_origin = 'system'
                       AND l.source_id IN (${placeholders})
                       AND t.date >= ? AND t.date <= ?
                       AND t.deleted_at IS NULL
                     ORDER BY t.date DESC, t.created_at DESC`,
                    ...actionIds,
                    startDate,
                    endDate,
                ),
            ]);
        }

        const itemsByAction = groupRowsBy(itemRows, "action_id");
        const thoughtsByActionDate = (thoughtRows || []).reduce((acc, row) => {
            const key = `${row.action_id}:${row.date}`;
            if (!acc[key]) acc[key] = [];
            acc[key].push(row);
            return acc;
        }, {});
        const daysByDate = {};

        buildDailyWindow(startDate, endDate, dailyRows).forEach((day) => {
            daysByDate[day.date] = { ...day, sessions: [] };
        });

        sessionRows.forEach((row) => {
            const { project, goal } = getPlanPath(row);
            const actionId = row.plan_id;
            const session = {
                id: row.id,
                date: row.date,
                actionId,
                actionTitle: row.plan_id ? row.action_title || "未命名行动" : "纯专注",
                colorType: row.color_type || "pure",
                minutes: Math.round((row.duration || 0) / 60),
                mode: row.mode,
                note: row.note,
                createdAt: row.created_at,
                project,
                goal,
                items: (itemsByAction[actionId] || []).map((item) => ({
                    id: item.id,
                    title: item.title,
                    unit: item.link_unit,
                })),
                thoughts: (thoughtsByActionDate[`${actionId}:${row.date}`] || []).map((thought) => ({
                    id: thought.id,
                    title: thought.title,
                    content: thought.content,
                    type: thought.type,
                    date: thought.date,
                })),
            };

            if (!daysByDate[row.date]) {
                daysByDate[row.date] = {
                    date: row.date,
                    minutes: session.minutes,
                    sessionCount: 1,
                    sessions: [],
                };
            }
            daysByDate[row.date].sessions.push(session);
        });

        return {
            dailyTrend: buildDailyWindow(startDate, endDate, dailyRows),
            days: Object.values(daysByDate).sort((a, b) => b.date.localeCompare(a.date)),
            daysByDate,
        };
    } catch (e) {
        console.error("getFocusReviewByRange failed:", e);
        return { dailyTrend: [], days: [], daysByDate: {} };
    }
};
