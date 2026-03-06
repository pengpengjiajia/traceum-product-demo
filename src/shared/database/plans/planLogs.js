import { db } from "../core";

// --- Plan Logs (Evolution) Functions ---

export const addPlanLog = async (
    planId, content, date, images = [], logType = "manual",
) => {
    try {
        const id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2) + Date.now().toString(36);
        const timestamp = Date.now();
        const imagesJson = JSON.stringify(images);
        await db.runAsync(
            "INSERT INTO plan_logs (id, plan_id, content, date, images, log_type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            id, planId, content, date, imagesJson, logType, timestamp,
        );
        return {
            id, plan_id: planId, content, date, images,
            log_type: logType, created_at: timestamp,
        };
    } catch (e) {
        console.error("addPlanLog failed:", e);
        return null;
    }
};

export const getPlanLogs = async (planId) => {
    try {
        const logs = await db.getAllAsync(
            "SELECT * FROM plan_logs WHERE plan_id = ? ORDER BY created_at DESC",
            planId,
        );
        return logs.map((log) => ({
            ...log,
            images: log.images ? JSON.parse(log.images) : [],
        }));
    } catch (e) {
        console.error("getPlanLogs failed:", e);
        return [];
    }
};

// 删除进化史条目
export const deletePlanLog = async (logId) => {
    try {
        await db.runAsync("DELETE FROM plan_logs WHERE id = ?", logId);
        return true;
    } catch (e) {
        console.error("deletePlanLog failed:", e);
        return false;
    }
};
