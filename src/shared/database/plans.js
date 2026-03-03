import { db } from "./core";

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
) => {
  try {
    const id = Date.now().toString();
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, target_value, color_type, unit_template, frequency_type, frequency_value, start_time, end_time, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      type,
      title,
      content,
      "todo",
      startDate,
      endDate,
      parentId,
      targetValue,
      colorType,
      unitTemplate,
      freqType,
      freqValue,
      startTime,
      endTime,
      now,
      now,
    );
    return {
      id,
      type,
      title,
      content,
      status: "todo",
      start_date: startDate,
      end_date: endDate,
      parent_id: parentId,
      target_value: targetValue,
      color_type: colorType,
      unit_template: unitTemplate,
      frequency_type: freqType,
      frequency_value: freqValue,
      start_time: startTime,
      end_time: endTime,
      created_at: now,
      updated_at: now,
    };
  } catch (e) {
    console.error("Error insertPlan:", e);
    return null;
  }
};

export const updatePlanStatus = async (id, status) => {
  await db.runAsync(
    "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
    status,
    Date.now(),
    id,
  );
};

export const updatePlanContent = async (id, content) => {
  await db.runAsync(
    "UPDATE plans SET content = ?, updated_at = ? WHERE id = ?",
    content,
    Date.now(),
    id,
  );
};

export const updatePlanTitle = async (id, title) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, updated_at = ? WHERE id = ?",
    title,
    Date.now(),
    id,
  );
};

export const updatePlanThinking = async (id, content, images = []) => {
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE plans SET content = ?, images = ?, updated_at = ? WHERE id = ?",
    content,
    imagesJson,
    Date.now(),
    id,
  );
};

export const updatePlanDetails = async (
  id,
  title,
  content,
  startDate,
  endDate,
) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, content = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    startDate,
    endDate,
    Date.now(),
    id,
  );
};

export const updatePlanColorType = async (id, colorType) => {
  await db.runAsync(
    "UPDATE plans SET color_type = ?, updated_at = ? WHERE id = ?",
    colorType,
    Date.now(),
    id,
  );
};

export const updatePlanParent = async (id, parentId) => {
  await db.runAsync(
    "UPDATE plans SET parent_id = ?, updated_at = ? WHERE id = ?",
    parentId,
    Date.now(),
    id,
  );
};

export const updatePlanFrequency = async (id, freqType, freqValue) => {
  await db.runAsync(
    "UPDATE plans SET frequency_type = ?, frequency_value = ?, updated_at = ? WHERE id = ?",
    freqType,
    freqValue,
    Date.now(),
    id,
  );
};

export const updatePlanStartDate = async (id, startDate) => {
  await db.runAsync(
    "UPDATE plans SET start_date = ?, updated_at = ? WHERE id = ?",
    startDate,
    Date.now(),
    id,
  );
};

export const updatePlanEndDate = async (id, endDate) => {
  await db.runAsync(
    "UPDATE plans SET end_date = ?, updated_at = ? WHERE id = ?",
    endDate,
    Date.now(),
    id,
  );
};

export const updatePlanUnit = async (id, unit) => {
  await db.runAsync(
    "UPDATE plans SET unit_template = ?, updated_at = ? WHERE id = ?",
    unit,
    Date.now(),
    id,
  );
};

// 更新行动的开始/结束时间 (用于日历视图)
export const updatePlanTime = async (id, startTime, endTime) => {
  await db.runAsync(
    "UPDATE plans SET start_time = ?, end_time = ?, updated_at = ? WHERE id = ?",
    startTime,
    endTime,
    Date.now(),
    id,
  );
};

// 保存行动的「根」（为什么做这件事）
export const updatePlanRoot = async (id, rootText, rootThoughtId = null, rootItemId = null) => {
  try {
    await db.runAsync(
      "UPDATE plans SET root_text = ?, root_thought_id = ?, root_item_id = ?, updated_at = ? WHERE id = ?",
      rootText || null,
      rootThoughtId || null,
      rootItemId || null,
      Date.now(),
      id,
    );
  } catch (e) {
    console.error("Error updatePlanRoot:", e);
  }
};

// 告别行动（改 status + 写反思感悟）
export const farewellPlan = async (id, reflection) => {
  try {
    await db.runAsync(
      "UPDATE plans SET status = 'farewell', farewell_reflection = ?, updated_at = ? WHERE id = ?",
      reflection || null,
      Date.now(),
      id,
    );
  } catch (e) {
    console.error("Error farewellPlan:", e);
  }
};

export const deletePlan = async (id) => {
  await db.withTransactionAsync(async () => {
    // 1. Find children IDs (e.g. Habits/Projects linked to this Goal)
    const childrenResult = await db.getAllAsync(
      "SELECT id FROM plans WHERE parent_id = ?",
      id,
    );
    const childrenIds = childrenResult.map((c) => c.id);

    // 2. Cascade Delete Children (and their dependencies)
    for (const childId of childrenIds) {
      // Delete Child's Logs
      await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", childId);
      await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", childId); // New log table
      await db.runAsync("DELETE FROM stages WHERE plan_id = ?", childId); // New stage table

      // Delete Child Plan
      await db.runAsync("DELETE FROM plans WHERE id = ?", childId);
    }

    // 3. Delete Current Plan's dependencies
    await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", id);
    await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", id);
    await db.runAsync("DELETE FROM stages WHERE plan_id = ?", id);

    // 4. Delete Current Plan
    await db.runAsync("DELETE FROM plans WHERE id = ?", id);
  });
};

// ==============================
// 三层架构：项目与任务 (Projects & Tasks)
// ==============================

// 获取某个愿景下的所有项目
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

// 获取所有项目 (Projects)
export const getAllProjectPlans = async () => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE type = "project" ORDER BY created_at DESC',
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
    goalId,
    stageId,
    Date.now(),
    projectId,
  );
};

// 添加项目到愿景 (支持 stageId，也可以是独立项目)
export const addProject = async (
  goalId,
  title,
  stageId = null,
  content = "",
  endDate = null,
  startDate = null,
) => {
  const id =
    "proj_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();
  const effectiveStartDate =
    startDate || new Date().toISOString().split("T")[0];
  await db.runAsync(
    "INSERT INTO plans (id, type, title, content, status, parent_id, stage_id, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    "project",
    title,
    content,
    "todo",
    goalId || null,
    stageId || null,
    effectiveStartDate,
    endDate,
    now,
    now,
  );
  return id;
};

// 更新项目基本信息
export const updateProject = async (id, title, content, endDate) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, content = ?, end_date = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    endDate,
    Date.now(),
    id,
  );
};

// 更新项目状态
export const updateProjectStatus = async (id, status) => {
  await db.runAsync(
    "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
    status,
    Date.now(),
    id,
  );
};

// 删除项目（含任务）
export const deleteProject = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM tasks WHERE project_id = ?", id);
    await db.runAsync("DELETE FROM plans WHERE id = ?", id);
  });
};

// 修复孤儿项目：将属于 Goal 但没有 Stage 的项目归入指定 Stage (通常是第一阶段)
// 确保项目数据一致性：全面修复归属问题
// 将所有属于该 Goal (parent_id匹配) 但未在正确 Stage 下的项目 (无Stage、无效Stage、或Stage属于其他Goal)，
// 强制归入指定的 Default Stage。
export const ensureProjectConsistency = async (goalId, defaultStageId) => {
  try {
    await db.runAsync(
      `UPDATE plans 
             SET stage_id = ?, updated_at = ? 
             WHERE parent_id = ? 
             AND type = "project" 
             AND (
                stage_id IS NULL 
                OR stage_id = "" 
                OR stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)
             )`,
      defaultStageId,
      Date.now(),
      goalId,
      goalId,
    );
    return true;
  } catch (e) {
    console.error("ensureProjectConsistency failed:", e);
    return false;
  }
};

// 获取项目下的所有任务
export const getTasksByProject = async (projectId) => {
  return await db.getAllAsync(
    "SELECT * FROM tasks WHERE project_id = ? ORDER BY is_completed ASC, priority DESC, created_at ASC",
    projectId,
  );
};

// 添加任务
export const addTask = async (
  projectId,
  title,
  dueDate = null,
  priority = 0,
) => {
  const id =
    "task_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();
  await db.runAsync(
    'INSERT INTO tasks (id, project_id, title, is_completed, status, postponed_count, due_date, priority, created_at, updated_at) VALUES (?, ?, ?, 0, "todo", 0, ?, ?, ?, ?)',
    id,
    projectId,
    title,
    dueDate,
    priority,
    now,
    now,
  );
  return id;
};

// 更新任务
export const updateTask = async (id, title, dueDate, priority) => {
  await db.runAsync(
    "UPDATE tasks SET title = ?, due_date = ?, priority = ?, updated_at = ? WHERE id = ?",
    title,
    dueDate,
    priority,
    Date.now(),
    id,
  );
};

// 切换任务完成状态 (兼容旧逻辑，优先使用 setTaskStatus)
export const toggleTask = async (taskId) => {
  const task = await db.getFirstAsync(
    "SELECT status, is_completed FROM tasks WHERE id = ?",
    taskId,
  );
  if (!task) return;

  // 如果是旧数据（status 为空或默认），根据 is_completed 判断
  let currentStatus = task.status || (task.is_completed ? "done" : "todo");
  let newStatus = currentStatus === "todo" ? "done" : "todo";

  // 同步更新 is_completed 以保持兼容
  const isCompleted = newStatus === "todo" ? 0 : 1;

  await db.runAsync(
    "UPDATE tasks SET status = ?, is_completed = ?, updated_at = ? WHERE id = ?",
    newStatus,
    isCompleted,
    Date.now(),
    taskId,
  );
  return newStatus;
};

// 设置任务状态 (todo, done, overachieved)
export const setTaskStatus = async (taskId, status) => {
  const isCompleted = status === "todo" ? 0 : 1;
  await db.runAsync(
    "UPDATE tasks SET status = ?, is_completed = ?, updated_at = ? WHERE id = ?",
    status,
    isCompleted,
    Date.now(),
    taskId,
  );
};

// 推迟任务
export const postponeTask = async (taskId) => {
  const task = await db.getFirstAsync(
    "SELECT due_date, postponed_count FROM tasks WHERE id = ?",
    taskId,
  );
  if (!task) return;

  // 计算新的日期（明天）
  const currentDue = task.due_date ? new Date(task.due_date) : new Date();
  const nextDate = new Date(currentDue);
  nextDate.setDate(nextDate.getDate() + 1);
  const nextDateStr = nextDate.toISOString().split("T")[0];

  await db.runAsync(
    "UPDATE tasks SET due_date = ?, postponed_count = ?, updated_at = ? WHERE id = ?",
    nextDateStr,
    (task.postponed_count || 0) + 1,
    Date.now(),
    taskId,
  );
};

// 删除任务
export const deleteTask = async (taskId) => {
  await db.runAsync("DELETE FROM tasks WHERE id = ?", taskId);
};

export const getProjectTaskStats = async (projectId) => {
  const totalResult = await db.getFirstAsync(
    "SELECT COUNT(*) as count FROM tasks WHERE project_id = ?",
    projectId,
  );
  const completedResult = await db.getFirstAsync(
    "SELECT COUNT(*) as count FROM tasks WHERE project_id = ? AND is_completed = 1",
    projectId,
  );
  return {
    total: totalResult?.count || 0,
    completed: completedResult?.count || 0,
  };
};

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
    "stage_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();

  // Get max sort order
  const maxOrder = await db.getFirstAsync(
    "SELECT MAX(sort_order) as maxOrder FROM stages WHERE plan_id = ?",
    goalId,
  );
  const order = (maxOrder?.maxOrder || 0) + 1;

  await db.runAsync(
    "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    goalId,
    title,
    description,
    "active",
    order,
    startDate,
    endDate,
    now,
  );
  return id;
};

// 更新阶段信息（标题、描述、日期）
export const updateStage = async (id, title, description, startDate, endDate) => {
  await db.runAsync(
    "UPDATE stages SET title = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?",
    title,
    description,
    startDate || null,
    endDate || null,
    id,
  );
};

// 切换阶段状态 (active)
export const setActiveStage = async (stageId, goalId) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE stages SET status = "future" WHERE plan_id = ? AND status = "active"',
      goalId,
    );
    await db.runAsync(
      'UPDATE stages SET status = "active" WHERE id = ?',
      stageId,
    );
  });
};

// 删除阶段（解除项目关联，不再阻止删除）
export const deleteStage = async (stageId) => {
  // 将关联项目的 stage_id 清空（项目仍属于目标，只是不再属于某阶段）
  await db.runAsync(
    'UPDATE plans SET stage_id = NULL WHERE stage_id = ?',
    stageId,
  );
  await db.runAsync("DELETE FROM stages WHERE id = ?", stageId);
};

// 获取阶段下的项目
export const getProjectsByStage = async (stageId) => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE stage_id = ? AND type = "project" ORDER BY created_at DESC',
    stageId,
  );
};

// 获取项目下的所有习惯 (关联行动)
export const getHabitsByProject = async (projectId) => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE parent_id = ? AND type = "habit" ORDER BY created_at DESC',
    projectId,
  );
};

// 迭代行动（完结旧行动，创建新行动，建立链接）
// Iterate an Action: Complete the old one, create a new one, link them in graph
export const iterateAction = async (actionId, newTitle) => {
  try {
    // 1. 获取原行动
    const original = await db.getFirstAsync(
      "SELECT * FROM plans WHERE id = ?",
      actionId,
    );
    if (!original) {
      console.error("[iterateAction] Original action not found:", actionId);
      return null;
    }

    // 2. 标记原行动为完成
    await db.runAsync(
      "UPDATE plans SET status = ? WHERE id = ?",
      "done",
      actionId,
    );

    // 3. 创建新行动（继承 parent_id, type, freq 等）
    const newId =
      Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const now = Date.now();
    const today = new Date().toISOString().split("T")[0];

    await db.runAsync(
      `INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, freq_type, freq_value, color_type, unit_template, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      newId,
      original.type,
      newTitle || original.title + " (迭代)",
      original.content || "",
      "todo",
      today,
      original.end_date,
      original.parent_id, // 保持与项目的关联
      original.freq_type,
      original.freq_value,
      original.color_type,
      original.unit_template,
      now,
      now,
    );

    // 4. 创建链接：原行动 → 新行动（用于图谱展示迭代链）
    const linkId =
      Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      linkId,
      actionId,
      "plan",
      newId,
      "plan",
      now,
    );

    return newId;
  } catch (e) {
    console.error("[iterateAction] Error:", e);
    return null;
  }
};

// Generic Getters for Deep Linking
export const getPlanById = async (id) => {
  return await db.getFirstAsync("SELECT * FROM plans WHERE id = ?", id);
};

export const getStageById = async (id) => {
  return await db.getFirstAsync("SELECT * FROM stages WHERE id = ?", id);
};

// --- Backup & Restore ---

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
      id,
      planId,
      date,
      value,
      unit,
      timestamp,
    );

    // 自动记录到关联项目的进化史
    // 获取习惯详情
    const habit = await db.getFirstAsync(
      "SELECT * FROM plans WHERE id = ?",
      planId,
    );
    if (habit && habit.parent_id) {
      // 如果习惯有关联的父项目，记录到该项目的进化史
      const valueStr = value && unit ? ` (${value}${unit})` : "";
      await addPlanLog(
        habit.parent_id,
        `✅ 习惯打卡: ${habit.title}${valueStr}`,
        date,
        [],
        "system",
      );
    }

    // 已移除 recordItemUseFromHabit 自动调用
    // 理由：每次打卡插入固定「来自习惯打卡」的 item_logs 是无意义噪音，
    // 违反「有意义而非有记录」原则。统计改为直接查询 habit_logs。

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
      planId,
      today,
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
      planId,
      date,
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

// ==========================================
// HELPERS FOR GOALS (MILESTONES)
// ==========================================

export const addGoalMilestone = async (
  planId,
  title,
  targetDate = null,
  startDate = null,
  endDate = null,
  type = "milestone",
  rootVisionId = null,
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);

    const timestamp = Date.now();
    await db.runAsync(
      "INSERT INTO goal_milestones (id, plan_id, title, is_completed, target_date, start_date, end_date, type, root_vision_id, created_at) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)",
      id,
      planId,
      title,
      targetDate,
      startDate,
      endDate,
      type,
      rootVisionId,
      timestamp,
    );

    // Auto-Log to Plan Evolution (System Log) if specific planId provided
    // Only log if planId != rootVisionId (avoid double logging if direct link) or logic depends
    if (planId) {
      await addPlanLog(
        planId,
        `🚩 新建Task/节点: ${title}`,
        new Date().toISOString().split("T")[0],
        [],
        "system",
      );
    }

    return {
      id,
      plan_id: planId,
      title,
      is_completed: 0,
      target_date: targetDate,
      start_date: startDate,
      end_date: endDate,
      type,
      root_vision_id: rootVisionId,
      created_at: timestamp,
    };
  } catch (e) {
    console.error("addGoalMilestone failed:", e);
    return null;
  }
};

export const updateGoalMilestone = async (
  milestoneId,
  title,
  targetDate,
  startDate,
  endDate,
) => {
  try {
    await db.runAsync(
      "UPDATE goal_milestones SET title = ?, target_date = ?, start_date = ?, end_date = ? WHERE id = ?",
      title,
      targetDate,
      startDate,
      endDate,
      milestoneId,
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
      id,
      milestoneId,
      habitId,
      timestamp,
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
      milestoneId,
      habitId,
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
    // 1. Get milestone details for logging
    const milestone = await db.getFirstAsync(
      "SELECT * FROM goal_milestones WHERE id = ?",
      milestoneId,
    );
    if (!milestone) return false;

    const newStatus = milestone.is_completed ? 0 : 1;
    await db.runAsync(
      "UPDATE goal_milestones SET is_completed = ? WHERE id = ?",
      newStatus,
      milestoneId,
    );

    // 2. Auto-Log to Plan Evolution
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

// --- Plan Logs (Evolution) Functions ---

export const addPlanLog = async (
  planId,
  content,
  date,
  images = [],
  logType = "manual",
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
      id,
      planId,
      content,
      date,
      imagesJson,
      logType,
      timestamp,
    );
    return {
      id,
      plan_id: planId,
      content,
      date,
      images,
      log_type: logType,
      created_at: timestamp,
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

// --- Graph Data Functions ---

export const linkHabitToItem = async (habitId, itemId) => {
  try {
    const id =
      "hi_" +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    await db.runAsync(
      "INSERT OR IGNORE INTO habit_items (id, habit_id, item_id, created_at) VALUES (?, ?, ?, ?)",
      id,
      habitId,
      itemId,
      now,
    );
    return true;
  } catch (e) {
    console.error("linkHabitToItem failed:", e);
    return false;
  }
};

/**
 * 解除习惯与实体的关联
 */
export const unlinkHabitFromItem = async (habitId, itemId) => {
  try {
    await db.runAsync(
      "DELETE FROM habit_items WHERE habit_id = ? AND item_id = ?",
      habitId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("unlinkHabitFromItem failed:", e);
    return false;
  }
};

/**
 * 获取习惯关联的所有实体
 * @param {string} habitId - 习惯ID
 * @returns {Promise<Array>} 关联的实体列表（含实体详情）
 */
export const getHabitLinkedItems = async (habitId) => {
  try {
    const results = await db.getAllAsync(
      `
            SELECT i.*, hi.unit as link_unit FROM items i
            INNER JOIN habit_items hi ON hi.item_id = i.id
            WHERE hi.habit_id = ?
        `,
      habitId,
    );
    return results;
  } catch (e) {
    console.error("getHabitLinkedItems failed:", e);
    return [];
  }
};

// ========== 实体行动小记系统 (Entity Action Notes) ==========

/**
 * 更新行动↔实体关联的自定义单位
 * @param {string} habitId - 行动ID
 * @param {string} itemId - 实体ID
 * @param {string} unit - 单位 (如 'km', 'h', '次')
 */
export const updateHabitItemUnit = async (habitId, itemId, unit) => {
  try {
    await db.runAsync(
      "UPDATE habit_items SET unit = ? WHERE habit_id = ? AND item_id = ?",
      unit,
      habitId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("updateHabitItemUnit failed:", e);
    return false;
  }
};

/**
 * 获取行动↔实体关联的自定义单位
 */
export const getHabitItemUnit = async (habitId, itemId) => {
  try {
    const row = await db.getFirstAsync(
      "SELECT unit FROM habit_items WHERE habit_id = ? AND item_id = ?",
      habitId,
      itemId,
    );
    return row?.unit || null;
  } catch (e) {
    console.error("getHabitItemUnit failed:", e);
    return null;
  }
};

/**
 * 打卡时为关联实体写入一条行动小记
 * @param {string} itemId - 实体ID
 * @param {string} habitId - 来源行动ID
 * @param {string} date - 日期
 * @param {number|null} value - 量化数值
 * @param {string|null} unit - 单位
 * @param {string|null} content - 思考内容
 * @param {Array|null} images - 照片数组
 */
export const addItemLogFromCheckIn = async (
  itemId,
  habitId,
  date,
  value = null,
  unit = null,
  content = null,
  images = null,
) => {
  try {
    const id =
      "il_" +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const imagesJson = images ? JSON.stringify(images) : null;
    await db.runAsync(
      `INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, value, unit, images, habit_id, created_at)
             VALUES (?, ?, 'action_checkin', ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      itemId,
      habitId,
      content,
      date,
      value,
      unit,
      imagesJson,
      habitId,
      now,
    );
    return id;
  } catch (e) {
    console.error("addItemLogFromCheckIn failed:", e);
    return null;
  }
};

/**
 * 获取某实体的所有行动小记 (来自打卡)
 * @param {string} itemId - 实体ID
 * @returns {Promise<Array>} 行动小记列表（含行动标题）
 */
export const getItemActionLogs = async (itemId) => {
  try {
    const results = await db.getAllAsync(
      `
            SELECT il.*, p.title as habit_title, p.color_type
            FROM item_logs il
            LEFT JOIN plans p ON p.id = il.habit_id
            WHERE il.item_id = ? AND il.habit_id IS NOT NULL
            ORDER BY il.date DESC, il.created_at DESC
        `,
      itemId,
    );
    return results.map((r) => ({
      ...r,
      images: r.images ? JSON.parse(r.images) : [],
    }));
  } catch (e) {
    console.error("getItemActionLogs failed:", e);
    return [];
  }
};

/**
 * 获取某实体的行动累计统计
 * 直接从 habit_logs JOIN habit_items 查询，不依赖冗余的 item_logs
 * @param {string} itemId - 实体ID
 * @returns {Promise<Object>} { totalCount, unitSums: { km: 152.3, h: 30 } }
 */
export const getItemActionStats = async (itemId) => {
  try {
    // 查询所有关联行动的打卡记录
    const logs = await db.getAllAsync(
      `SELECT hl.value, COALESCE(hl.unit, hi.unit) as unit
       FROM habit_logs hl
       INNER JOIN habit_items hi ON hi.habit_id = hl.plan_id
       WHERE hi.item_id = ?`,
      itemId,
    );
    const totalCount = logs.length;
    const unitSums = {};
    logs.forEach((log) => {
      if (log.value && log.unit) {
        const val = parseFloat(log.value) || 0;
        unitSums[log.unit] = (unitSums[log.unit] || 0) + val;
      }
    });
    return { totalCount, unitSums };
  } catch (e) {
    console.error("getItemActionStats failed:", e);
    return { totalCount: 0, unitSums: {} };
  }
};

export const migrateThoughtToDiary = async (
  id,
  title,
  content,
  date,
  images = [],
  mentionedItemIds = [],
  mentionsDetails = null,
) => {
  const imagesJson = JSON.stringify(images);
  try {
    await db.withTransactionAsync(async () => {
      // 1. Get Thought Creation Date
      const thought = await db.getFirstAsync(
        "SELECT created_at FROM thoughts WHERE id = ?",
        id,
      );
      const createdAt = thought ? thought.created_at : Date.now();

      // 2. Insert into Diaries (Preserve ID)
      await db.runAsync(
        "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        id,
        title,
        content,
        date,
        imagesJson,
        createdAt,
      );

      // 3. Insert Mentions
      for (const itemId of mentionedItemIds) {
        await db.runAsync(
          "INSERT INTO diary_mentions (diary_id, item_id) VALUES (?, ?)",
          id,
          itemId,
        );
      }

      // 4. Delete from Thoughts
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);

      // 5. Update Links (Type Migration & Sync)
      // First, migrate any links where this node was the TARGET
      await db.runAsync(
        "UPDATE links SET target_type = ? WHERE target_id = ?",
        "diary",
        id,
      );

      if (mentionsDetails !== null) {
        // If we have explicit new mentions, use them to RESET source links
        // Delete old source links (from Thought era)
        await db.runAsync("DELETE FROM links WHERE source_id = ?", id);

        // Insert new source links (as Diary)
        for (const m of mentionsDetails) {
          const linkId =
            Date.now().toString() + Math.random().toString(36).substring(2, 6);
          await db.runAsync(
            "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            linkId,
            id,
            "diary",
            m.id,
            m.type || "node",
            Date.now(),
          );
        }
      } else {
        // Fallback: Just migrate existing source links to 'diary' type if no new details provided
        await db.runAsync(
          "UPDATE links SET source_type = ? WHERE source_id = ?",
          "diary",
          id,
        );
      }
    });
    return true;
  } catch (e) {
    console.error("Error migrating thought to diary:", e);
    return false;
  }
};

/**
 * 打卡时为关联实体记录一次使用（自动调用）
 * @param {string} habitId - 习惯ID
 * @param {string} date - 打卡日期
 */
export const recordItemUseFromHabit = async (habitId, date) => {
  try {
    // 1. 获取习惯关联的所有实体
    const linkedItems = await getHabitLinkedItems(habitId);

    // 2. 为每个实体插入一条使用记录
    for (const item of linkedItems) {
      const logId =
        "il_" +
        Date.now().toString(36) +
        Math.random().toString(36).substring(2, 6);
      const now = Date.now();
      await db.runAsync(
        "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        logId,
        item.id,
        "use",
        habitId,
        "来自习惯打卡",
        date,
        now,
      );
    }
    return true;
  } catch (e) {
    console.error("recordItemUseFromHabit failed:", e);
    return false;
  }
};

// --- Link System Helpers ---


export const getGoalActivityDates = async (goalId) => {
  try {
    // 1. Get Habit Logs for this Goal (via child habits)
    // Only habits (Actions) contribute to activity now
    const habitsResult = await db.getAllAsync(
      `
            SELECT date 
            FROM habit_logs 
            WHERE plan_id IN (SELECT id FROM plans WHERE parent_id = ? AND type='habit')
        `,
      goalId,
    );

    // 2. Formatting
    const allDates = [...habitsResult].map((item) => ({ date: item.date }));
    return allDates;
  } catch (e) {
    console.error("Error getting goal activity dates:", e);
    return [];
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

export const searchPlans = async (query) => {
  if (!query || query.trim() === "") {
    return await db.getAllAsync(
      "SELECT * FROM plans ORDER BY updated_at DESC LIMIT 50",
    );
  }
  const result = await db.getAllAsync(
    "SELECT * FROM plans WHERE title LIKE ? OR content LIKE ? ORDER BY updated_at DESC LIMIT 30",
    `%${query}%`,
    `%${query}%`,
  );
  return result;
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

// --- Data Center Raw Getters ---

export const deleteEntity = async (table, id) => {
  try {
    // Admin Delete - Dangerous but necessary for Data Center
    const validTables = [
      "items",
      "thoughts",
      "plans",
      "stages",
      "habit_logs",
      "thought_logs",
      "links",
      "categories",
      "diaries",
    ];
    if (!validTables.includes(table)) throw new Error("Invalid table");

    await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
    return true;
  } catch (e) {
    console.error(`deleteEntity failed (${table}, ${id}):`, e);
    return false;
  }
};

export const updatePlanSchedule = async (id, scheduleData) => {
  try {
    // 动态构建 SQL，只更新传入的字段，不会覆盖未传入的字段
    const allowedFields = [
      "start_time",
      "end_time",
      "frequency_type",
      "frequency_value",
      "start_date",
      "end_date",
    ];
    const setClauses = [];
    const values = [];

    for (const field of allowedFields) {
      if (scheduleData.hasOwnProperty(field)) {
        setClauses.push(`${field} = ?`);
        values.push(
          scheduleData[field] !== undefined ? scheduleData[field] : null,
        );
      }
    }

    if (setClauses.length === 0) return true; // 没有字段需要更新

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
