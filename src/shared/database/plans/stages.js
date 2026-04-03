import { db } from "../core";

// --- Stage Management ---

// 获取愿景的所有阶段
export const getStagesByGoal = async (goalId) => {
    return await db.getAllAsync(
        "SELECT * FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
        goalId,
    );
};

// 添加新阶段
export const addStage = async (goalId, title, description = "", startDate = null, endDate = null) => {
    const id =
        "stage_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const maxOrder = await db.getFirstAsync(
        "SELECT MAX(sort_order) as maxOrder FROM stages WHERE plan_id = ?", goalId,
    );
    const order = (maxOrder?.maxOrder || 0) + 1;
    await db.runAsync(
        "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, goalId, title, description, "active", order, startDate, endDate, now,
    );
    return id;
};

// 更新阶段信息（标题、描述、日期）
export const updateStage = async (id, title, description, startDate, endDate) => {
    await db.runAsync(
        "UPDATE stages SET title = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?",
        title, description, startDate || null, endDate || null, id,
    );
};



// 删除阶段（解除项目关联，不再阻止删除）
export const deleteStage = async (stageId) => {
    try {
        await db.withTransactionAsync(async () => {
            await db.runAsync(
                'UPDATE plans SET stage_id = NULL WHERE stage_id = ?', stageId,
            );
            await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", stageId, stageId);
            await db.runAsync("DELETE FROM stages WHERE id = ?", stageId);
        });
        return true;
    } catch (e) {
        console.error("deleteStage failed:", e);
        return false;
    }
};



// 获取项目下的所有习惯 (关联行动)
export const getHabitsByProject = async (projectId) => {
    return await db.getAllAsync(
        'SELECT * FROM plans WHERE parent_id = ? AND type = "habit" AND deleted_at IS NULL ORDER BY created_at DESC',
        projectId,
    );
};

export const getStageById = async (id) => {
    return await db.getFirstAsync("SELECT * FROM stages WHERE id = ?", id);
};

export const getAllStages = async () => {
    try {
        return await db.getAllAsync(
            "SELECT * FROM stages ORDER BY created_at DESC",
        );
    } catch (e) {
        console.error("getAllStages failed:", e);
        return [];
    }
};
