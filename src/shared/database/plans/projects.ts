import { db } from "../core";
import { getTodayDate } from "@shared/utils/date";
import { softDeletePlanTree } from "./planTree";

import type { GoalRecord, HabitRecord, ProjectRecord } from "./planTypes";

// ==============================
// 三层架构：项目与任务 (Projects & Tasks)
// ==============================

// 获取某个愿景下的所有项目 (带任务统计)
export const getProjectsByGoal = async (
  goalId: string,
): Promise<ProjectRecord[]> => {
  try {
    return (await db.getAllAsync(
      `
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
      WHERE p.parent_id = ? AND p.type = 'project'
        AND p.deleted_at IS NULL
      ORDER BY p.created_at DESC
      `,
      goalId,
    )) as ProjectRecord[];
  } catch (e) {
    console.error("getProjectsByGoal failed:", e);
    return [];
  }
};

// 获取所有愿景 (Goals)
export const getAllGoals = async (): Promise<GoalRecord[]> => {
  try {
    return (await db.getAllAsync(
      'SELECT * FROM plans WHERE type = "goal" AND deleted_at IS NULL ORDER BY created_at DESC',
    )) as GoalRecord[];
  } catch (e) {
    console.error("getAllGoals failed:", e);
    return [];
  }
};

// 获取所有未关联项目的行动（habit）
export const getUnlinkedHabits = async (): Promise<HabitRecord[]> => {
  try {
    return (await db.getAllAsync(
      'SELECT * FROM plans WHERE type = "habit" AND deleted_at IS NULL AND (parent_id IS NULL OR parent_id = "") ORDER BY created_at DESC',
    )) as HabitRecord[];
  } catch (e) {
    console.error("getUnlinkedHabits failed:", e);
    return [];
  }
};

// 获取所有独立项目（无 stage_id 或 stage_id 无效的项目）
export const getStandaloneProjects = async (): Promise<ProjectRecord[]> => {
  try {
    return (await db.getAllAsync(
      'SELECT * FROM plans WHERE type = "project" AND deleted_at IS NULL AND (stage_id IS NULL OR stage_id = "" OR stage_id NOT IN (SELECT id FROM stages)) ORDER BY created_at DESC',
    )) as ProjectRecord[];
  } catch (e) {
    console.error("getStandaloneProjects failed:", e);
    return [];
  }
};

// 移动项目到指定愿景和阶段
export const updateProjectStage = async (
  projectId: string,
  goalId: string | null,
  stageId: string | null,
): Promise<void> => {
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
  goalId: string | null,
  title: string,
  stageId: string | null = null,
  content = "",
  endDate: string | null = null,
  startDate: string | null = null,
): Promise<string> => {
  const id =
    "proj_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();
  const effectiveStartDate = startDate || getTodayDate();

  await db.runAsync(
    "INSERT INTO plans (id, type, title, content, status, parent_id, stage_id, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    "project",
    title,
    content,
    "todo",
    goalId,
    stageId,
    effectiveStartDate,
    endDate,
    now,
    now,
  );

  return id;
};

// 更新项目状态
export const updateProjectStatus = async (
  id: string,
  status: string,
): Promise<void> => {
  await db.runAsync(
    "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
    status,
    Date.now(),
    id,
  );
};

// 删除项目（软删除，交由回收站负责后续硬删除级联）
export const deleteProject = async (id: string): Promise<boolean> => {
  try {
    await db.withTransactionAsync(async () => {
      await softDeletePlanTree(db, id, Date.now());
    });

    return true;
  } catch (e) {
    console.error("deleteProject failed:", e);
    return false;
  }
};
