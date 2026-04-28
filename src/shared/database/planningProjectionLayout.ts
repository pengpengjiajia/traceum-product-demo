import { db } from "./core";
import { resolvePlanningBoardId } from "./planningProjectionConfig";
import { upsertPlanningCardProjection } from "./planningProjectionMutations";
import { getPlanningGoals } from "./planningProjectionRead";

import type { BoardGroupRecord } from "./board/boardTypes";
import type { PlanIdRow, StageRecord } from "./plans/planTypes";
import type { PlanningGoalRecord } from "./planningProjection.types";

type StageTitleRow = Pick<StageRecord, "id" | "title">;
type BoardStageGroupRow = Pick<BoardGroupRecord, "id" | "stage_id" | "created_at">;

const PLANNING_LAYOUT = {
  goalX: 760,
  stageStartX: 980,
  startY: 900,
  goalGapY: 680,
  groupWidth: 580,
  groupHeight: 430,
  stageGapX: 72,
  cardPaddingX: 44,
  cardPaddingY: 62,
  cardGapX: 248,
  cardGapY: 156,
} as const;

const createStageGroupId = () =>
  `sg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const getGoalStages = async (goalId: string): Promise<StageTitleRow[]> =>
  (await db.getAllAsync(
    "SELECT id, title FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
    goalId,
  )) as StageTitleRow[];

const getStageProjects = async (stageId: string): Promise<PlanIdRow[]> =>
  (await db.getAllAsync(
    "SELECT id FROM plans WHERE stage_id = ? AND type = 'project' AND deleted_at IS NULL ORDER BY created_at ASC",
    stageId,
  )) as PlanIdRow[];

const getOrphanProjects = async (goalId: string): Promise<PlanIdRow[]> =>
  (await db.getAllAsync(
    "SELECT id FROM plans WHERE parent_id = ? AND type = 'project' AND deleted_at IS NULL AND (stage_id IS NULL OR stage_id = '') ORDER BY created_at ASC",
    goalId,
  )) as PlanIdRow[];

const cleanupBoardGroupProjection = async (groupId: string) => {
  const groupNodeId = `group_${groupId}`;
  await db.runAsync(
    "UPDATE thoughts SET board_group_id = NULL WHERE board_group_id = ?",
    groupId,
  );
  await db.runAsync(
    "UPDATE board_thought_items SET board_group_id = NULL WHERE board_group_id = ?",
    groupId,
  );
  await db.runAsync(
    "DELETE FROM links WHERE link_origin = 'whiteboard' AND (source_id = ? OR target_id = ?)",
    groupNodeId,
    groupNodeId,
  );
  await db.runAsync("DELETE FROM board_groups WHERE id = ?", groupId);
};

const getExistingStageGroup = async (
  boardId: string,
  stageId: string,
): Promise<BoardStageGroupRow | null> => {
  const groups = (await db.getAllAsync(
    `SELECT id, stage_id, created_at
       FROM board_groups
      WHERE board_id = ?
        AND stage_id = ?
      ORDER BY COALESCE(created_at, 0) ASC, id ASC`,
    boardId,
    stageId,
  )) as BoardStageGroupRow[];

  const [canonicalGroup, ...duplicateGroups] = groups;
  for (const group of duplicateGroups) {
    await cleanupBoardGroupProjection(group.id);
  }

  return canonicalGroup || null;
};

const upsertStageGroup = async (
  boardId: string,
  stage: StageTitleRow,
  x: number,
  y: number,
) => {
  const existingGroup = await getExistingStageGroup(boardId, stage.id);

  if (existingGroup) {
    await db.runAsync(
      "UPDATE board_groups SET title = ?, x = ?, y = ? WHERE id = ?",
      stage.title,
      x,
      y,
      existingGroup.id,
    );
    return;
  }

  await db.runAsync(
    "INSERT INTO board_groups (id, board_id, title, x, y, width, height, stage_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    createStageGroupId(),
    boardId,
    stage.title,
    x,
    y,
    PLANNING_LAYOUT.groupWidth,
    PLANNING_LAYOUT.groupHeight,
    stage.id,
    Date.now(),
  );
};

const deleteInactivePlanProjectionRows = async (
  boardId: string,
  activePlanIds: Set<string>,
) => {
  const activePlanIdList = Array.from(activePlanIds);
  if (activePlanIdList.length > 0) {
    const placeholders = activePlanIdList.map(() => "?").join(",");
    await db.runAsync(
      `DELETE FROM planning_board_items
       WHERE board_id = ?
         AND plan_id NOT IN (${placeholders})`,
      boardId,
      ...activePlanIdList,
    );
    return;
  }

  await db.runAsync(
    "DELETE FROM planning_board_items WHERE board_id = ?",
    boardId,
  );
};

const deleteInactiveStageGroups = async (
  boardId: string,
  activeStageIds: Set<string>,
) => {
  const allStageGroups = (await db.getAllAsync(
    "SELECT id, stage_id FROM board_groups WHERE board_id = ? AND stage_id IS NOT NULL AND stage_id != ''",
    boardId,
  )) as BoardStageGroupRow[];

  for (const group of allStageGroups) {
    if (!group.stage_id || !activeStageIds.has(group.stage_id)) {
      await cleanupBoardGroupProjection(group.id);
    }
  }
};

export const ensurePlanningBoardLayout = async (
  boardId?: string | null,
): Promise<void> => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const goals = await getPlanningGoals(resolvedBoardId);

    if (goals.length === 0) {
      await db.runAsync(
        "DELETE FROM planning_board_items WHERE board_id = ?",
        resolvedBoardId,
      );
      await db.runAsync(
        "DELETE FROM board_groups WHERE board_id = ? AND stage_id IS NOT NULL",
        resolvedBoardId,
      );
      return;
    }

    const activePlanIds = new Set<string>();
    const activeStageIds = new Set<string>();

    for (let goalIndex = 0; goalIndex < goals.length; goalIndex += 1) {
      const goal = goals[goalIndex] as PlanningGoalRecord;
      const goalY = PLANNING_LAYOUT.startY + goalIndex * PLANNING_LAYOUT.goalGapY;
      activePlanIds.add(goal.id);

      await upsertPlanningCardProjection(
        resolvedBoardId,
        goal.id,
        PLANNING_LAYOUT.goalX,
        goalY,
      );

      const stages = await getGoalStages(goal.id);
      let visibleStageIndex = 0;
      for (let stageIndex = 0; stageIndex < stages.length; stageIndex += 1) {
        const stage = stages[stageIndex];
        const projects = await getStageProjects(stage.id);
        if (projects.length === 0) {
          continue;
        }

        const groupX =
          PLANNING_LAYOUT.stageStartX +
          visibleStageIndex * (PLANNING_LAYOUT.groupWidth + PLANNING_LAYOUT.stageGapX);
        const groupY = goalY;
        visibleStageIndex += 1;
        activeStageIds.add(stage.id);

        await upsertStageGroup(resolvedBoardId, stage, groupX, groupY);

        for (let projectIndex = 0; projectIndex < projects.length; projectIndex += 1) {
          const project = projects[projectIndex];
          activePlanIds.add(project.id);

          const cardX =
            groupX +
            PLANNING_LAYOUT.cardPaddingX +
            (projectIndex % 2) * PLANNING_LAYOUT.cardGapX;
          const cardY =
            groupY +
            PLANNING_LAYOUT.cardPaddingY +
            Math.floor(projectIndex / 2) * PLANNING_LAYOUT.cardGapY;

          await upsertPlanningCardProjection(
            resolvedBoardId,
            project.id,
            cardX,
            cardY,
          );
        }
      }

      const orphanProjects = await getOrphanProjects(goal.id);
      const orphanX =
        PLANNING_LAYOUT.stageStartX +
        visibleStageIndex * (PLANNING_LAYOUT.groupWidth + PLANNING_LAYOUT.stageGapX);

      for (let orphanIndex = 0; orphanIndex < orphanProjects.length; orphanIndex += 1) {
        const orphanProject = orphanProjects[orphanIndex];
        activePlanIds.add(orphanProject.id);

        await upsertPlanningCardProjection(
          resolvedBoardId,
          orphanProject.id,
          orphanX + (orphanIndex % 2) * PLANNING_LAYOUT.cardGapX,
          goalY +
            PLANNING_LAYOUT.cardPaddingY +
            Math.floor(orphanIndex / 2) * PLANNING_LAYOUT.cardGapY,
        );
      }
    }

    await deleteInactivePlanProjectionRows(resolvedBoardId, activePlanIds);
    await deleteInactiveStageGroups(resolvedBoardId, activeStageIds);
  } catch (error) {
    console.error("ensurePlanningBoardLayout failed:", error);
  }
};
