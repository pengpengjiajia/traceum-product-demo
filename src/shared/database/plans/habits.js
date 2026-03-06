import { db } from "../core";
import { addPlanLog } from "./planLogs";

// --- Habit Check-in & Logs ---

export const checkInHabit = async (planId, date, value = null, unit = null) => {
    try {
        const id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2) + Date.now().toString(36);

        const timestamp = Date.now();
        await db.runAsync(
            `INSERT INTO habit_logs (id, plan_id, date, value, unit, created_at) VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(plan_id, date) DO UPDATE SET value = excluded.value, unit = excluded.unit`,
            id, planId, date, value, unit, timestamp,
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

export const checkIsHabitDoneToday = async (planId) => {
    try {
        const today = new Date().toISOString().split("T")[0];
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

// 迭代行动（完结旧行动，创建新行动，建立链接）
export const iterateAction = async (actionId, newTitle) => {
    try {
        const original = await db.getFirstAsync(
            "SELECT * FROM plans WHERE id = ?", actionId,
        );
        if (!original) {
            console.error("[iterateAction] Original action not found:", actionId);
            return null;
        }

        await db.runAsync(
            "UPDATE plans SET status = ? WHERE id = ?", "done", actionId,
        );

        const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
        const now = Date.now();
        const today = new Date().toISOString().split("T")[0];

        await db.runAsync(
            `INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, freq_type, freq_value, color_type, unit_template, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            newId, original.type, newTitle || original.title + " (迭代)",
            original.content || "", "todo", today, original.end_date,
            original.parent_id, original.freq_type, original.freq_value,
            original.color_type, original.unit_template, now, now,
        );

        const linkId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
        await db.runAsync(
            "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            linkId, actionId, "plan", newId, "plan", now,
        );

        return newId;
    } catch (e) {
        console.error("[iterateAction] Error:", e);
        return null;
    }
};
