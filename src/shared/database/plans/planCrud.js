import { db } from "../core";
import { generateId } from "@shared/utils/idGen";
import { softDeletePlanTree } from "./planTree";

// ==============================
// 通用 Plan CRUD 操作
// ==============================

export const updatePlanPhase = async (id, phase) => {
    await db.runAsync(
        "UPDATE plans SET phase = ?, updated_at = ? WHERE id = ?",
        phase,
        Date.now(),
        id,
    );
};

export const getPlans = async () => {
    try {
        return await db.getAllAsync(`
            SELECT 
                p.*, 
                (
                    SELECT COUNT(*)
                    FROM plans h
                    WHERE h.parent_id = p.id
                    AND h.type = 'habit'
                    AND h.deleted_at IS NULL
                ) as total_tasks,
                (
                    SELECT COUNT(DISTINCT hl.plan_id)
                    FROM habit_logs hl
                    JOIN plans h ON h.id = hl.plan_id
                    WHERE h.parent_id = p.id
                    AND h.type = 'habit'
                    AND h.deleted_at IS NULL
                    AND hl.date = date('now', 'localtime')
                ) as completed_tasks
            FROM plans p
            WHERE p.deleted_at IS NULL
            ORDER BY p.created_at DESC
        `);
    } catch (e) {
        console.error("Error getPlans:", e);
        return [];
    }
};

export const insertPlan = async (
    type,
    title,
    content,
    startDate,
    endDate,
    parentId = null,
    targetValue = 0,
    colorType = "pure",
    unitTemplate = null,
    freqType = "daily",
    freqValue = null,
    startTime = null,
    endTime = null,
    rootThoughtId = null,
    images = null,
) => {
    try {
        const id = generateId();
        const now = Date.now();
        await db.runAsync(
            "INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, target_value, color_type, unit_template, frequency_type, frequency_value, start_time, end_time, images, root_thought_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            id, type, title, content, "todo", startDate, endDate, parentId,
            targetValue, colorType, unitTemplate, freqType, freqValue,
            startTime, endTime, images, rootThoughtId, now, now,
        );
        return {
            id, type, title, content, status: "todo",
            start_date: startDate, end_date: endDate, parent_id: parentId,
            target_value: targetValue, color_type: colorType,
            unit_template: unitTemplate, frequency_type: freqType,
            frequency_value: freqValue, start_time: startTime,
            end_time: endTime, images, root_thought_id: rootThoughtId,
            created_at: now, updated_at: now,
        };
    } catch (e) {
        console.error("Error insertPlan:", e);
        return null;
    }
};

// ── 种植机制：根的查询 ──

/** 获取某个 plan 的根想法 */
export const getRootThought = async (planId) => {
    try {
        const plan = await db.getFirstAsync(
            "SELECT root_thought_id FROM plans WHERE id = ?", planId
        );
        if (!plan?.root_thought_id) return null;
        return await db.getFirstAsync(
            "SELECT * FROM thoughts WHERE id = ?", plan.root_thought_id
        );
    } catch (e) {
        console.error("getRootThought failed:", e);
        return null;
    }
};


export const updatePlanStatus = async (id, status) => {
    await db.runAsync(
        "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
        status, Date.now(), id,
    );
};


export const updatePlanTitle = async (id, title) => {
    await db.runAsync(
        "UPDATE plans SET title = ?, updated_at = ? WHERE id = ?",
        title, Date.now(), id,
    );
};


export const updatePlanDetails = async (
    id,
    title,
    content,
    startDate,
    endDate,
    images = undefined,
) => {
    if (images !== undefined) {
        await db.runAsync(
            "UPDATE plans SET title = ?, content = ?, start_date = ?, end_date = ?, images = ?, updated_at = ? WHERE id = ?",
            title,
            content,
            startDate,
            endDate,
            images ? JSON.stringify(images) : null,
            Date.now(),
            id,
        );
        return;
    }

    await db.runAsync(
        "UPDATE plans SET title = ?, content = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?",
        title, content, startDate, endDate, Date.now(), id,
    );
};

export const updatePlanColorType = async (id, colorType) => {
    await db.runAsync(
        "UPDATE plans SET color_type = ?, updated_at = ? WHERE id = ?",
        colorType, Date.now(), id,
    );
};

export const updatePlanParent = async (id, parentId) => {
    await db.runAsync(
        "UPDATE plans SET parent_id = ?, updated_at = ? WHERE id = ?",
        parentId, Date.now(), id,
    );
};

export const updatePlanFrequency = async (id, freqType, freqValue) => {
    await db.runAsync(
        "UPDATE plans SET frequency_type = ?, frequency_value = ?, updated_at = ? WHERE id = ?",
        freqType, freqValue, Date.now(), id,
    );
};

export const updatePlanStartDate = async (id, startDate) => {
    await db.runAsync(
        "UPDATE plans SET start_date = ?, updated_at = ? WHERE id = ?",
        startDate, Date.now(), id,
    );
};

export const updatePlanEndDate = async (id, endDate) => {
    await db.runAsync(
        "UPDATE plans SET end_date = ?, updated_at = ? WHERE id = ?",
        endDate, Date.now(), id,
    );
};

export const updatePlanUnit = async (id, unit) => {
    await db.runAsync(
        "UPDATE plans SET unit_template = ?, updated_at = ? WHERE id = ?",
        unit, Date.now(), id,
    );
};


// 更新行动地点
export const updatePlanLocation = async (id, location) => {
    await db.runAsync(
        "UPDATE plans SET location = ?, updated_at = ? WHERE id = ?",
        location || null, Date.now(), id,
    );
};


export const deletePlan = async (id) => {
    try {
        await db.withTransactionAsync(async () => {
            await softDeletePlanTree(db, id, Date.now());
        });
        return true;
    } catch (e) {
        console.error("deletePlan failed:", e);
        return false;
    }
};

// Generic Getters for Deep Linking
export const getPlanById = async (id) => {
    try {
        return await db.getFirstAsync(
            "SELECT * FROM plans WHERE id = ? AND deleted_at IS NULL",
            id,
        );
    } catch (e) {
        console.error("getPlanById failed:", e);
        return null;
    }
};


export const updatePlanSchedule = async (id, scheduleData) => {
    try {
        const allowedFields = [
            "start_time", "end_time", "frequency_type", "frequency_value",
            "start_date", "end_date", "location",
        ];
        const setClauses = [];
        const values = [];
        for (const field of allowedFields) {
            if (scheduleData.hasOwnProperty(field)) {
                setClauses.push(`${field} = ?`);
                values.push(scheduleData[field] !== undefined ? scheduleData[field] : null);
            }
        }
        if (setClauses.length === 0) return true;
        setClauses.push("updated_at = ?");
        values.push(Date.now());
        values.push(id);
        await db.runAsync(
            `UPDATE plans SET ${setClauses.join(", ")} WHERE id = ?`,
            ...values,
        );
        return true;
    } catch (e) {
        console.error("updatePlanSchedule failed:", e);
        return false;
    }
};

// --- Data Management Center Getters ---

export const getAllPlans = async () => {
    try {
        return await db.getAllAsync("SELECT * FROM plans WHERE deleted_at IS NULL ORDER BY created_at DESC");
    } catch (e) {
        console.error("getAllPlans failed:", e);
        return [];
    }
};
;
