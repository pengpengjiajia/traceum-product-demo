import { db } from "../core";
import { addPlanLog } from "./planLogs";

// ==========================================
// HELPERS FOR GOALS (MILESTONES)
// ==========================================

export const addGoalMilestone = async (
    planId, title, targetDate = null, startDate = null,
    endDate = null, type = "milestone", rootVisionId = null,
) => {
    try {
        const id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2) + Date.now().toString(36);

        const timestamp = Date.now();
        await db.runAsync(
            "INSERT INTO goal_milestones (id, plan_id, title, is_completed, target_date, start_date, end_date, type, root_vision_id, created_at) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)",
            id, planId, title, targetDate, startDate, endDate, type, rootVisionId, timestamp,
        );

        if (planId) {
            await addPlanLog(
                planId,
                `🚩 新建Task/节点: ${title}`,
                new Date().toISOString().split("T")[0],
                [], "system",
            );
        }

        return {
            id, plan_id: planId, title, is_completed: 0,
            target_date: targetDate, start_date: startDate, end_date: endDate,
            type, root_vision_id: rootVisionId, created_at: timestamp,
        };
    } catch (e) {
        console.error("addGoalMilestone failed:", e);
        return null;
    }
};

export const updateGoalMilestone = async (milestoneId, title, targetDate, startDate, endDate) => {
    try {
        await db.runAsync(
            "UPDATE goal_milestones SET title = ?, target_date = ?, start_date = ?, end_date = ? WHERE id = ?",
            title, targetDate, startDate, endDate, milestoneId,
        );
        return true;
    } catch (e) {
        console.error("updateGoalMilestone failed:", e);
        return false;
    }
};

// --- Milestone-Habit Linking ---

export const linkHabitToMilestone = async (milestoneId, habitId) => {
    try {
        const id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2) + Date.now().toString(36);
        const timestamp = Date.now();
        await db.runAsync(
            "INSERT OR IGNORE INTO milestone_habits (id, milestone_id, habit_id, created_at) VALUES (?, ?, ?, ?)",
            id, milestoneId, habitId, timestamp,
        );
        return true;
    } catch (e) {
        console.error("linkHabitToMilestone failed:", e);
        return false;
    }
};

export const unlinkHabitFromMilestone = async (milestoneId, habitId) => {
    try {
        await db.runAsync(
            "DELETE FROM milestone_habits WHERE milestone_id = ? AND habit_id = ?",
            milestoneId, habitId,
        );
        return true;
    } catch (e) {
        console.error("unlinkHabitFromMilestone failed:", e);
        return false;
    }
};

export const getHabitsForMilestone = async (milestoneId) => {
    try {
        return await db.getAllAsync(
            `SELECT p.* FROM plans p 
             INNER JOIN milestone_habits mh ON p.id = mh.habit_id 
             WHERE mh.milestone_id = ?`,
            milestoneId,
        );
    } catch (e) {
        console.error("getHabitsForMilestone failed:", e);
        return [];
    }
};

export const toggleGoalMilestone = async (milestoneId) => {
    try {
        const milestone = await db.getFirstAsync(
            "SELECT * FROM goal_milestones WHERE id = ?", milestoneId,
        );
        if (!milestone) return false;

        const newStatus = milestone.is_completed ? 0 : 1;
        await db.runAsync(
            "UPDATE goal_milestones SET is_completed = ? WHERE id = ?",
            newStatus, milestoneId,
        );

        const date = new Date().toISOString().split("T")[0];
        const logContent = newStatus
            ? `🎯 里程碑达成: ${milestone.title}`
            : `↩️ 里程碑重启: ${milestone.title}`;
        await addPlanLog(milestone.plan_id, logContent, date, [], "system");

        return newStatus === 1;
    } catch (e) {
        console.error("toggleGoalMilestone failed:", e);
        return false;
    }
};

export const deleteGoalMilestone = async (milestoneId) => {
    try {
        await db.runAsync("DELETE FROM goal_milestones WHERE id = ?", milestoneId);
        return true;
    } catch (e) {
        console.error("deleteGoalMilestone failed:", e);
        return false;
    }
};

export const getGoalMilestones = async (planId) => {
    return []; // Deprecated
};

export const getAllGoalMilestones = async () => {
    return []; // Deprecated
};
