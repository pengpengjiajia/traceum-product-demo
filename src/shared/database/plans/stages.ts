import { db } from "../core";
import { getTodayDate } from "@shared/utils/date";

import type { PlanRecord, StageRecord } from "./planTypes";

const buildStageId = () =>
  `stage_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;

type SortOrderRow = {
  maxOrder?: number | null;
};

type StageImageInput = string[] | string | null | undefined;
type StageDbExecutor = Pick<typeof db, "getAllAsync" | "getFirstAsync" | "runAsync">;
type StageWriteTask<T> = () => Promise<T>;
type AdvanceGoalStageOptions = {
  carryOpenProjects?: boolean;
  closeDate?: string | null;
  nextTitle?: string | null;
  nextStartDate?: string | null;
  nextEndDate?: string | null;
};

let stageWriteQueue: Promise<unknown> = Promise.resolve();

const FINAL_STAGE_STATUSES = new Set(["completed", "done", "farewell"]);
const NON_CURRENT_STAGE_STATUSES = new Set([...FINAL_STAGE_STATUSES, "future"]);
const OPEN_PROJECT_STATUS_SQL = "('done','farewell','completed','overachieved')";

const serializeStageImages = (images: StageImageInput): string | null => {
  if (!images) {
    return null;
  }

  if (typeof images === "string") {
    return images;
  }

  return JSON.stringify(images);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getErrorText = (error: unknown): string => {
  if (error instanceof Error) {
    const cause = (error as { cause?: unknown }).cause;
    const causeText = cause instanceof Error ? ` ${cause.message}` : "";
    return `${error.message}${causeText}`;
  }

  return String(error);
};

const isDatabaseLockedError = (error: unknown): boolean =>
  /database is locked|SQLITE_BUSY|Error code 5/i.test(getErrorText(error));

const runWithDatabaseLockRetry = async <T>(task: StageWriteTask<T>): Promise<T> => {
  let delay = 40;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      if (!isDatabaseLockedError(error) || attempt === 3) {
        throw error;
      }

      await sleep(delay);
      delay *= 2;
    }
  }

  return task();
};

const runQueuedStageWrite = async <T>(task: StageWriteTask<T>): Promise<T> => {
  const queuedTask = stageWriteQueue
    .catch(() => undefined)
    .then(() => runWithDatabaseLockRetry(task));
  stageWriteQueue = queuedTask.catch(() => undefined);
  return queuedTask;
};

const runStageWriteTransaction = async <T>(
  task: (executor: StageDbExecutor) => Promise<T>,
): Promise<T> => runQueuedStageWrite(async () => {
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
});

const getStageSortOrder = (stage: StageRecord) =>
  typeof stage.sort_order === "number" ? stage.sort_order : 0;

const sortStagesByOrder = (stages: StageRecord[]) =>
  [...stages].sort((a, b) => {
    const orderDiff = getStageSortOrder(a) - getStageSortOrder(b);
    if (orderDiff !== 0) {
      return orderDiff;
    }
    return Number(a.created_at || 0) - Number(b.created_at || 0);
  });

const selectCurrentStage = (stages: StageRecord[]): StageRecord | null => {
  const sortedStages = sortStagesByOrder(stages);
  const activeStages = sortedStages.filter((stage) => stage.status === "active");
  if (activeStages.length > 0) {
    return activeStages[activeStages.length - 1];
  }

  const openStages = sortedStages.filter(
    (stage) => !NON_CURRENT_STAGE_STATUSES.has(stage.status || ""),
  );
  if (openStages.length > 0) {
    return openStages[openStages.length - 1];
  }

  return null;
};

const getNextStageOrder = (stages: StageRecord[]) => {
  if (stages.length === 0) {
    return 0;
  }
  return Math.max(...stages.map(getStageSortOrder)) + 1;
};

const insertStage = async (
  executor: StageDbExecutor,
  goalId: string,
  title: string,
  status: string,
  sortOrder: number,
  startDate: string | null,
  endDate: string | null,
): Promise<StageRecord | null> => {
  const stageId = buildStageId();
  const now = Date.now();
  await executor.runAsync(
    "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    stageId,
    goalId,
    title,
    "",
    status,
    sortOrder,
    startDate,
    endDate,
    now,
    null,
  );
  return (await executor.getFirstAsync(
    "SELECT * FROM stages WHERE id = ?",
    stageId,
  )) as StageRecord | null;
};

const markOnlyStageAsActive = async (
  executor: StageDbExecutor,
  goalId: string,
  stage: StageRecord,
) => {
  if (stage.status !== "active") {
    await executor.runAsync("UPDATE stages SET status = ? WHERE id = ?", "active", stage.id);
  }
  await executor.runAsync(
    "UPDATE stages SET status = ? WHERE plan_id = ? AND id != ? AND status = ?",
    "future",
    goalId,
    stage.id,
    "active",
  );
};

const assignLooseGoalProjectsToStage = async (
  executor: StageDbExecutor,
  goalId: string,
  stageId: string,
) => {
  await executor.runAsync(
    `UPDATE plans
        SET stage_id = ?, updated_at = ?
      WHERE parent_id = ?
        AND type = 'project'
        AND deleted_at IS NULL
        AND (
          stage_id IS NULL
          OR stage_id = ''
          OR stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)
        )`,
    stageId,
    Date.now(),
    goalId,
    goalId,
  );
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
  return runQueuedStageWrite(async () => {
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
  });
};

export const updateStage = async (
  id: string,
  title: string,
  description: string | null | undefined,
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  images: StageImageInput = null,
): Promise<void> => {
  await runQueuedStageWrite(async () => {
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
  });
};

export const deleteStage = async (stageId: string): Promise<boolean> => {
  try {
    return await runQueuedStageWrite(async () => {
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
    });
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
      let primaryStage = selectCurrentStage(stages);

      if (!primaryStage) {
        primaryStage = await insertStage(
          executor,
          goalId,
          fallbackTitle,
          "active",
          getNextStageOrder(stages),
          fallbackStartDate,
          fallbackEndDate,
        );
        stages = primaryStage ? [primaryStage] : [];
      }

      if (!primaryStage) {
        return null;
      }

      await markOnlyStageAsActive(executor, goalId, primaryStage);
      await assignLooseGoalProjectsToStage(executor, goalId, primaryStage.id);

      // Backfill: legacy stages may lack start_date
      if (!primaryStage.start_date) {
        const backfillDate =
          fallbackStartDate ||
          (primaryStage.created_at
            ? new Date(primaryStage.created_at).toISOString().slice(0, 10)
            : getTodayDate());
        await executor.runAsync(
          "UPDATE stages SET start_date = ? WHERE id = ? AND start_date IS NULL",
          backfillDate,
          primaryStage.id,
        );
        primaryStage = { ...primaryStage, start_date: backfillDate };
      }

      return { ...primaryStage, status: "active" };
    });
  } catch (e) {
    console.error("ensureSingleStageForGoal failed:", e);
    return null;
  }
};

export const advanceGoalStage = async (
  goalId: string,
  options: AdvanceGoalStageOptions = {},
): Promise<StageRecord | null> => {
  try {
    return await runStageWriteTransaction(async (executor) => {
      const stages = (await executor.getAllAsync(
        "SELECT * FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
        goalId,
      )) as StageRecord[];
      const currentStage = selectCurrentStage(stages);
      const today = getTodayDate();
      const closeDate = options.closeDate || today;
      const nextStartDate = options.nextStartDate || today;
      const nextTitle = (options.nextTitle || "").trim() || "下一阶段";

      if (currentStage) {
        await executor.runAsync(
          "UPDATE stages SET status = ?, end_date = ? WHERE id = ?",
          "completed",
          closeDate,
          currentStage.id,
        );
      }

      await executor.runAsync(
        "UPDATE stages SET status = ? WHERE plan_id = ? AND status = ?",
        "future",
        goalId,
        "active",
      );

      const nextStage = await insertStage(
        executor,
        goalId,
        nextTitle,
        "active",
        getNextStageOrder(stages),
        nextStartDate,
        options.nextEndDate || null,
      );

      if (!nextStage) {
        return null;
      }

      if (options.carryOpenProjects && currentStage) {
        await executor.runAsync(
          `UPDATE plans
              SET stage_id = ?, updated_at = ?
            WHERE parent_id = ?
              AND type = 'project'
              AND deleted_at IS NULL
              AND stage_id = ?
              AND (status IS NULL OR status NOT IN ${OPEN_PROJECT_STATUS_SQL})`,
          nextStage.id,
          Date.now(),
          goalId,
          currentStage.id,
        );
      }

      await assignLooseGoalProjectsToStage(executor, goalId, nextStage.id);

      return nextStage;
    });
  } catch (e) {
    console.error("advanceGoalStage failed:", e);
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
