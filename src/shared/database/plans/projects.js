import { db } from "../core";

// ==============================
// 三层架构：项目与任务 (Projects & Tasks)
// ==============================

// 获取某个愿景下的所有项目 (带任务统计)
export const getProjectsByGoal = async (goalId) => {
    return await db.getAllAsync(
        `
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
        WHERE p.parent_id = ? AND p.type = 'project'
        ORDER BY p.created_at DESC
    `,
        goalId,
    );
};

// 获取所有愿景 (Goals)
export const getAllGoals = async () => {
    return await db.getAllAsync(
        'SELECT * FROM plans WHERE type = "goal" ORDER BY created_at DESC',
    );
};




// 获取所有未关联项目的行动（habit）
export const getUnlinkedHabits = async () => {
    return await db.getAllAsync(
        'SELECT * FROM plans WHERE type = "habit" AND (parent_id IS NULL OR parent_id = "") ORDER BY created_at DESC',
    );
};

// 获取所有独立项目（无 stage_id 或 stage_id 无效的项目）
export const getStandaloneProjects = async () => {
    return await db.getAllAsync(
        'SELECT * FROM plans WHERE type = "project" AND (stage_id IS NULL OR stage_id = "" OR stage_id NOT IN (SELECT id FROM stages)) ORDER BY created_at DESC',
    );
};

// 移动项目到指定愿景和阶段
export const updateProjectStage = async (projectId, goalId, stageId) => {
    await db.runAsync(
        "UPDATE plans SET parent_id = ?, stage_id = ?, updated_at = ? WHERE id = ?",
        goalId, stageId, Date.now(), projectId,
    );
};

// 添加项目到愿景 (支持 stageId，也可以是独立项目)
export const addProject = async (
    goalId, title, stageId = null,
    content = "", endDate = null, startDate = null,
) => {
    const id =
        "proj_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const effectiveStartDate = startDate || new Date().toISOString().split("T")[0];
    await db.runAsync(
        "INSERT INTO plans (id, type, title, content, status, parent_id, stage_id, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, "project", title, content, "todo",
        goalId || null, stageId || null,
        effectiveStartDate, endDate, now, now,
    );
    return id;
};


// 更新项目状态
export const updateProjectStatus = async (id, status) => {
    await db.runAsync(
        "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
        status, Date.now(), id,
    );
};

// 删除项目（含任务）
export const deleteProject = async (id) => {
    await db.withTransactionAsync(async () => {
        // 删除项目下的所有子行动（habits）
        await db.runAsync("DELETE FROM plans WHERE parent_id = ? AND type = 'habit'", id);
        // 删除项目本身
        await db.runAsync("DELETE FROM plans WHERE id = ?", id);
    });
};







// 更新任务
export const updateTask = async (id, title, dueDate, priority) => {
    await db.runAsync(
        "UPDATE tasks SET title = ?, due_date = ?, priority = ?, updated_at = ? WHERE id = ?",
        title, dueDate, priority, Date.now(), id,
    );
};




// 设置任务状态 (todo, done, overachieved)
export const setTaskStatus = async (taskId, status) => {
    const isCompleted = status === "todo" ? 0 : 1;
    await db.runAsync(
        "UPDATE tasks SET status = ?, is_completed = ?, updated_at = ? WHERE id = ?",
        status, isCompleted, Date.now(), taskId,
    );
};

// 推迟任务
export const postponeTask = async (taskId) => {
    const task = await db.getFirstAsync(
        "SELECT due_date, postponed_count FROM tasks WHERE id = ?", taskId,
    );
    if (!task) return;
    const currentDue = task.due_date ? new Date(task.due_date) : new Date();
    const nextDate = new Date(currentDue);
    nextDate.setDate(nextDate.getDate() + 1);
    const nextDateStr = nextDate.toISOString().split("T")[0];
    await db.runAsync(
        "UPDATE tasks SET due_date = ?, postponed_count = ?, updated_at = ? WHERE id = ?",
        nextDateStr, (task.postponed_count || 0) + 1, Date.now(), taskId,
    );
};

// 删除任务
export const deleteTask = async (taskId) => {
    await db.runAsync("DELETE FROM tasks WHERE id = ?", taskId);
};



