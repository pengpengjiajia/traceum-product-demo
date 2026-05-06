import { db } from "../core";

import type { PlanRecord, StageRecord } from "./planTypes";

const buildStageId = () =>
  `stage_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;

type SortOrderRow = {
  maxOrder?: number | null;
};

type StageImageInput = string[] | string | null | undefined;
type StageDbExecutor = Pick<typeof db, "getAllAsync" | "getFirstAsync" | "runAsync">;

const serializeStageImages = (images: StageImageInput): string | null => {
  if (!images) {
    return null;
  }

  if (typeof images === "string") {
    return images;
  }

  return JSON.stringify(images);
};

const runStageWriteTransaction = async <T>(
  task: (executor: StageDbExecutor) => Promise<T>,
): Promise<T> => {
  let result: T | undefined;

  if (typeof db.withExclusiveTransactionAsync === "function") {
    await db.withExclusiveTransactionAsync(async (txn: StageDbExecutor) => {
      result = await task(txn);
    });
    return result as T;
  }

  await db.withTransactionAsync(async () => {
    result = await task(db);
  });
  return result as T;
};

export const getStagesByGoal = async (goalId: string): Promise<StageRecord[]> => {
  try {
    return (await db.getAllAsync(
      "SELECT * FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
      goalId,
    )) as StageRecord[];
  } catch (e) {
    console.error("getStagesByGoal failed:", e);
    return [];
  }
};

export const addStage = async (
  goalId: string,
  title: string,
  description = "",
  startDate: string | null = null,
  endDate: string | null = null,
  images: StageImageInput = null,
): Promise<string> => {
  const id = buildStageId();
  const now = Date.now();
  const maxOrder = (await db.getFirstAsync(
    "SELECT MAX(sort_order) as maxOrder FROM stages WHERE plan_id = ?",
    goalId,
  )) as SortOrderRow | null;
  const order = (maxOrder?.maxOrder || 0) + 1;

  await db.runAsync(
    "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    goalId,
    title,
    description,
    "active",
    order,
    startDate,
    endDate,
    now,
    serializeStageImages(images),
  );

  return id;
};

export const updateStage = async (
  id: string,
  title: string,
  description: string | null | undefined,
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  images: StageImageInput = null,
): Promise<void> => {
  await db.runAsync(
    "UPDATE stages SET title = ?, description = ?, start_date = ?, end_date = ?, images = ? WHERE id = ?",
    title,
    description ?? "",
    startDate || null,
    endDate || null,
    serializeStageImages(images),
    id,
  );
  await db.runAsync("UPDATE board_groups SET title = ? WHERE stage_id = ?", title, id);
};

export const deleteStage = async (stageId: string): Promise<boolean> => {
  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync("UPDATE plans SET stage_id = NULL WHERE stage_id = ?", stageId);
      await db.runAsync("UPDATE board_groups SET stage_id = NULL WHERE stage_id = ?", stageId);
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? OR target_id = ?",
        stageId,
        stageId,
      );
      await db.runAsync("DELETE FROM stages WHERE id = ?", stageId);
    });
    return true;
  } catch (e) {
    console.error("deleteStage failed:", e);
    return false;
  }
};

export const getHabitsByProject = async (
  projectId: string,
): Promise<PlanRecord[]> => {
  try {
    return (await db.getAllAsync(
      'SELECT * FROM plans WHERE parent_id = ? AND type = "habit" AND deleted_at IS NULL ORDER BY created_at DESC',
      projectId,
    )) as PlanRecord[];
  } catch (e) {
    console.error("getHabitsByProject failed:", e);
    return [];
  }
};

export const getStageById = async (id: string): Promise<StageRecord | null> => {
  try {
    return (await db.getFirstAsync(
      "SELECT * FROM stages WHERE id = ?",
      id,
    )) as StageRecord | null;
  } catch (e) {
    console.error("getStageById failed:", e);
    return null;
  }
};

export const ensureSingleStageForGoal = async (
  goalId: string,
  fallbackTitle = "默认阶段",
  fallbackStartDate: string | null = null,
  fallbackEndDate: string | null = null,
): Promise<StageRecord | null> => {
  try {
    return await runStageWriteTransaction(async (executor) => {
      let stages = (await executor.getAllAsync(
        "SELECT * FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
        goalId,
      )) as StageRecord[];
      let primaryStage = stages[0] || null;

      if (!primaryStage) {
        const stageId = buildStageId();
        const now = Date.now();
        await executor.runAsync(
          "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          stageId,
          goalId,
          fallbackTitle,
          "",
          "active",
          0,
          fallbackStartDate,
          fallbackEndDate,
          now,
          null,
        );
        primaryStage = (await executor.getFirstAsync(
          "SELECT * FROM stages WHERE id = ?",
          stageId,
        )) as StageRecord | null;
        stages = primaryStage ? [primaryStage] : [];
      }

      if (!primaryStage) {
        return null;
      }

      await executor.runAsync(
        `UPDATE plans
            SET stage_id = ?, updated_at = ?
          WHERE parent_id = ?
            AND type = 'project'
            AND deleted_at IS NULL
            AND (stage_id IS NULL OR stage_id = '' OR stage_id != ?)`,
        primaryStage.id,
        Date.now(),
        goalId,
        primaryStage.id,
      );

      return primaryStage || stages[0] || null;
    });
  } catch (e) {
    console.error("ensureSingleStageForGoal failed:", e);
    return null;
  }
};

export const getAllStages = async (): Promise<StageRecord[]> => {
  try {
    return (await db.getAllAsync(
      "SELECT * FROM stages ORDER BY created_at DESC",
    )) as StageRecord[];
  } catch (e) {
    console.error("getAllStages failed:", e);
    return [];
  }
};
