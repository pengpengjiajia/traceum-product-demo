import { db } from "../core";
import { addPlanLog } from "./planLogs";
import { getTodayDate } from "@shared/utils/date";

// --- Habit Check-in & Logs ---

export const checkInHabit = async (planId, date, value = null, unit = null, mood = undefined) => {
    try {
        const id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2) + Date.now().toString(36);

        const timestamp = Date.now();
        const shouldUpdateMood = mood !== undefined;
        const insertedMood = shouldUpdateMood ? mood : null;
        await db.runAsync(
            `INSERT INTO habit_logs (id, plan_id, date, value, unit, mood, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(plan_id, date) DO UPDATE SET
                value = excluded.value,
                unit = excluded.unit,
                mood = CASE WHEN ? = 1 THEN excluded.mood ELSE habit_logs.mood END`,
            id, planId, date, value, unit, insertedMood, timestamp, shouldUpdateMood ? 1 : 0,
        );

        // 自动记录到关联项目的进化史
        const habit = await db.getFirstAsync(
            "SELECT * FROM plans WHERE id = ?", planId,
        );
        if (habit && habit.parent_id) {
            const valueStr = value && unit ? ` (${value}${unit})` : "";
            await addPlanLog(
                habit.parent_id,
                `✅ 习惯打卡: ${habit.title}${valueStr}`,
                date, [], "system",
            );
        }

        return true;
    } catch (e) {
        console.error("checkInHabit failed:", e);
        return false;
    }
};

// 旧版/未来版本兼容：第一版没有 UI 调用该接口。
export const updateHabitMood = async (planId, date, mood) => {
    try {
        await db.runAsync(
            "UPDATE habit_logs SET mood = ? WHERE plan_id = ? AND date = ?",
            mood, planId, date,
        );
        return true;
    } catch (e) {
        console.error("updateHabitMood failed:", e);
        return false;
    }
};

export const checkIsHabitDoneToday = async (planId) => {
    try {
        const today = getTodayDate();
        const log = await db.getFirstAsync(
            "SELECT * FROM habit_logs WHERE plan_id = ? AND date = ?",
            planId, today,
        );
        return !!log;
    } catch (e) {
        console.error("Error checking habit status:", e);
        return false;
    }
};

export const removeHabitLog = async (planId, date) => {
    try {
        await db.runAsync(
            "DELETE FROM habit_logs WHERE plan_id = ? AND date = ?",
            planId, date,
        );
        return true;
    } catch (e) {
        console.error("removeHabitLog failed:", e);
        return false;
    }
};

export const getHabitLogs = async (planId) => {
    try {
        return await db.getAllAsync(
            "SELECT * FROM habit_logs WHERE plan_id = ? ORDER BY date DESC",
            planId,
        );
    } catch (e) {
        console.error("getHabitLogs failed:", e);
        return [];
    }
};

export const getAllHabitLogs = async () => {
    try {
        return await db.getAllAsync("SELECT * FROM habit_logs ORDER BY date DESC");
    } catch (e) {
        console.error("getAllHabitLogs failed:", e);
        return [];
    }
};

/**
 * 获取日期范围内每天的情绪均值
 * 旧版/未来版本兼容：第一版不用于前端展示。
 * @returns {Array<{ date: string, avgMood: number }>}
 */
export const getMoodDailyByRange = async (startDate, endDate) => {
    try {
        return await db.getAllAsync(
            `SELECT date, AVG(mood) as avgMood
             FROM habit_logs
             WHERE mood IS NOT NULL AND date >= ? AND date <= ?
             GROUP BY date
             ORDER BY date ASC`,
            startDate, endDate,
        );
    } catch (e) {
        console.error("getMoodDailyByRange failed:", e);
        return [];
    }
};
