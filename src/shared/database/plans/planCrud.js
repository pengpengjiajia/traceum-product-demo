import { db } from "../core";
import { generateId } from "@shared/utils/idGen";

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
                (SELECT COUNT(*) FROM plans h WHERE h.parent_id = p.id AND h.type = 'habit') as total_tasks,
                (
                    SELECT COUNT(DISTINCT hl.plan_id)
                    FROM habit_logs hl
                    JOIN plans h ON h.id = hl.plan_id
                    WHERE h.parent_id = p.id
                    AND h.type = 'habit'
                    AND hl.date = date('now', 'localtime')
                ) as completed_tasks
            FROM plans p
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
) => {
    try {
        const id = generateId();
        const now = Date.now();
        await db.runAsync(
            "INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, target_value, color_type, unit_template, frequency_type, frequency_value, start_time, end_time, root_thought_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            id, type, title, content, "todo", startDate, endDate, parentId,
            targetValue, colorType, unitTemplate, freqType, freqValue,
            startTime, endTime, rootThoughtId, now, now,
        );
        return {
            id, type, title, content, status: "todo",
            start_date: startDate, end_date: endDate, parent_id: parentId,
            target_value: targetValue, color_type: colorType,
            unit_template: unitTemplate, frequency_type: freqType,
            frequency_value: freqValue, start_time: startTime,
            end_time: endTime, root_thought_id: rootThoughtId,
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


export const updatePlanDetails = async (id, title, content, startDate, endDate) => {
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
            const childrenResult = await db.getAllAsync(
                "SELECT id FROM plans WHERE parent_id = ?", id,
            );
            const childrenIds = childrenResult.map((c) => c.id);
            for (const childId of childrenIds) {
                await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM focus_sessions WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM habit_items WHERE habit_id = ?", childId);
                await db.runAsync("DELETE FROM goal_milestones WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM stages WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM plan_resources WHERE plan_id = ?", childId);
                await db.runAsync("DELETE FROM item_logs WHERE related_id = ?", childId);
                await db.runAsync("DELETE FROM nodes WHERE id = ?", childId);
                await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", childId, childId);
                await db.runAsync("DELETE FROM plans WHERE id = ?", childId);
            }
            await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM focus_sessions WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM habit_items WHERE habit_id = ?", id);
            await db.runAsync("DELETE FROM goal_milestones WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM stages WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM plan_resources WHERE plan_id = ?", id);
            await db.runAsync("DELETE FROM item_logs WHERE related_id = ?", id);
            await db.runAsync("DELETE FROM nodes WHERE id = ?", id);
            await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", id, id);
            await db.runAsync("DELETE FROM plans WHERE id = ?", id);
        });
        return true;
    } catch (e) {
        console.error("deletePlan failed:", e);
        return false;
    }
};

// Generic Getters for Deep Linking
export const getPlanById = async (id) => {
    return await db.getFirstAsync("SELECT * FROM plans WHERE id = ?", id);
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
        return await db.getAllAsync("SELECT * FROM plans ORDER BY created_at DESC");
    } catch (e) {
        console.error("getAllPlans failed:", e);
        return [];
    }
};




/**
 * 通用实体删除 — 委托到各表的专用级联删除函数
 * P0 铁律：绝不裸 DELETE，必须级联清理子表
 */
export const deleteEntity = async (table, id) => {
    try {
        // 对有子表的核心表，委托到专用删除函数（确保级联清理）
        if (table === "plans") {
            await deletePlan(id);
            return true;
        }
        // items 和 thoughts 的级联删除需从各自模块导入
        // 此处仅处理无子表的简单表
        const simpleTables = [
            "stages", "habit_logs", "thought_logs",
            "links", "diaries",
        ];
        if (!simpleTables.includes(table)) {
            console.warn(`deleteEntity: 表 '${table}' 需使用专用删除函数（deleteItem/deleteThought/deleteCategory），拒绝裸删除`);
            return false;
        }
        await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
        return true;
    } catch (e) {
        console.error(`deleteEntity failed (${table}, ${id}):`, e);
        return false;
    }
};
