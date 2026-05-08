import { db } from "./core";
import { resolvePlanningBoardId } from "./planningProjectionConfig";
import { upsertPlanningCardProjection } from "./planningProjectionMutations";
import { getPlanningGoals } from "./planningProjectionRead";
import { getTodayDate } from "@shared/utils/date";

import type { PlanIdRow, StageRecord } from "./plans/planTypes";
import type { PlanningGoalRecord } from "./planningProjection.types";

type StageTitleRow = Pick<StageRecord, "id" | "title">;
type BoardStageGroupRow = { id: string; stage_id?: string | null };
type ExistingProjectionRow = { plan_id: string };
type StageProjectLane = {
  projects: PlanIdRow[];
};

const PLANNING_LAYOUT = {
  goalX: 760,
  stageStartX: 980,
  startY: 900,
  goalGapY: 680,
  stageLaneWidth: 580,
  stageGapX: 72,
  cardPaddingX: 44,
  cardPaddingY: 62,
  cardGapX: 248,
  cardGapY: 156,
} as const;

const CURRENT_PLAN_FILTER_SQL = `
      AND (
        status IS NULL
        OR (
          status != 'farewell'
          AND NOT (status = 'done' AND end_date IS NOT NULL AND end_date != '' AND end_date < ?)
        )
      )
      AND (start_date IS NULL OR start_date = '' OR start_date <= ?)
      AND (end_date IS NULL OR end_date = '' OR end_date >= ?)
`;
const CURRENT_STAGE_FILTER_SQL = `
      AND (status IS NULL OR status NOT IN ('completed','done','farewell'))
      AND (start_date IS NULL OR start_date = '' OR start_date <= ?)
      AND (end_date IS NULL OR end_date = '' OR end_date >= ?)
`;

const getPlanFilterParams = (): [string, string, string] => {
  const today = getTodayDate();
  return [today, today, today];
};

const getStageFilterParams = (): [string, string] => {
  const today = getTodayDate();
  return [today, today];
};

const normalizeStageLaneTitle = (title?: string | null) =>
  (title || "").trim().replace(/\s+/g, " ");

const getGoalStages = async (goalId: string): Promise<StageTitleRow[]> =>
  (await db.getAllAsync(
    `SELECT id, title
       FROM stages
      WHERE plan_id = ?
        ${CURRENT_STAGE_FILTER_SQL}
      ORDER BY sort_order ASC, created_at ASC`,
    goalId,
    ...getStageFilterParams(),
  )) as StageTitleRow[];

const getStageProjects = async (stageId: string): Promise<PlanIdRow[]> =>
  (await db.getAllAsync(
    `SELECT id
       FROM plans
      WHERE stage_id = ?
        AND type = 'project'
        AND deleted_at IS NULL
        ${CURRENT_PLAN_FILTER_SQL}
      ORDER BY created_at ASC`,
    stageId,
    ...getPlanFilterParams(),
  )) as PlanIdRow[];

const getOrphanProjects = async (
  goalId: string,
  coveredStageIds: string[] = [],
): Promise<PlanIdRow[]> => {
  // Projects whose stage_id is NULL/empty OR whose stage was already
  // filtered out (expired / completed / deleted) and thus not covered
  // by the active-stage loop. This mirrors the panorama's fallback
  // behavior that routes such projects to primaryStage or looseChildren.
  if (coveredStageIds.length === 0) {
    return (await db.getAllAsync(
      `SELECT id
         FROM plans
        WHERE parent_id = ?
          AND type = 'project'
          AND deleted_at IS NULL
          ${CURRENT_PLAN_FILTER_SQL}
        ORDER BY created_at ASC`,
      goalId,
      ...getPlanFilterParams(),
    )) as PlanIdRow[];
  }

  const placeholders = coveredStageIds.map(() => "?").join(",");
  return (await db.getAllAsync(
    `SELECT id
       FROM plans
      WHERE parent_id = ?
        AND type = 'project'
        AND deleted_at IS NULL
        AND (stage_id IS NULL OR stage_id = '' OR stage_id NOT IN (${placeholders}))
        ${CURRENT_PLAN_FILTER_SQL}
      ORDER BY created_at ASC`,
    goalId,
    ...coveredStageIds,
    ...getPlanFilterParams(),
  )) as PlanIdRow[];
};

const ensurePlanningCardProjection = async (
  boardId: string,
  planId: string,
  x: number,
  y: number,
) => {
  const existing = (await db.getFirstAsync(
    "SELECT plan_id FROM planning_board_items WHERE board_id = ? AND plan_id = ?",
    boardId,
    planId,
  )) as ExistingProjectionRow | null;

  if (existing) {
    return;
  }

  await upsertPlanningCardProjection(boardId, planId, x, y);
};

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
    "UPDATE board_item_items SET board_group_id = NULL WHERE board_group_id = ?",
    groupId,
  );
  await db.runAsync(
    "DELETE FROM links WHERE link_origin = 'whiteboard' AND (source_id = ? OR target_id = ?)",
    groupNodeId,
    groupNodeId,
  );
  await db.runAsync("DELETE FROM board_groups WHERE id = ?", groupId);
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

const cleanupPlanningStageGroups = async (boardId: string) => {
  const stageGroups = (await db.getAllAsync(
    `SELECT id, stage_id
       FROM board_groups
      WHERE board_id = ?
        AND stage_id IS NOT NULL
        AND stage_id != ''`,
    boardId,
  )) as BoardStageGroupRow[];

  for (const group of stageGroups) {
    await cleanupBoardGroupProjection(group.id);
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
      await cleanupPlanningStageGroups(resolvedBoardId);
      return;
    }

    const activePlanIds = new Set<string>();

    for (let goalIndex = 0; goalIndex < goals.length; goalIndex += 1) {
      const goal = goals[goalIndex] as PlanningGoalRecord;
      const goalY = PLANNING_LAYOUT.startY + goalIndex * PLANNING_LAYOUT.goalGapY;
      activePlanIds.add(goal.id);

      await ensurePlanningCardProjection(
        resolvedBoardId,
        goal.id,
        PLANNING_LAYOUT.goalX,
        goalY,
      );

      const stages = await getGoalStages(goal.id);
      const stageLaneByTitle = new Map<string, StageProjectLane>();
      for (let stageIndex = 0; stageIndex < stages.length; stageIndex += 1) {
        const stage = stages[stageIndex];
        const projects = await getStageProjects(stage.id);
        if (projects.length === 0) {
          continue;
        }

        const laneKey = normalizeStageLaneTitle(stage.title) || stage.id;
        const existingLane = stageLaneByTitle.get(laneKey);
        if (existingLane) {
          existingLane.projects.push(...projects);
          continue;
        }
        stageLaneByTitle.set(laneKey, { projects: [...projects] });
      }

      const stageLanes = Array.from(stageLaneByTitle.values());
      let visibleStageIndex = 0;
      for (const lane of stageLanes) {
        const { projects } = lane;
        const laneX =
          PLANNING_LAYOUT.stageStartX +
          visibleStageIndex *
            (PLANNING_LAYOUT.stageLaneWidth + PLANNING_LAYOUT.stageGapX);
        const laneY = goalY;
        visibleStageIndex += 1;

        for (let projectIndex = 0; projectIndex < projects.length; projectIndex += 1) {
          const project = projects[projectIndex];
          activePlanIds.add(project.id);

          const cardX =
            laneX +
            PLANNING_LAYOUT.cardPaddingX +
            (projectIndex % 2) * PLANNING_LAYOUT.cardGapX;
          const cardY =
            laneY +
            PLANNING_LAYOUT.cardPaddingY +
            Math.floor(projectIndex / 2) * PLANNING_LAYOUT.cardGapY;

          await ensurePlanningCardProjection(
            resolvedBoardId,
            project.id,
            cardX,
            cardY,
          );
        }
      }

      const coveredStageIds = stages.map((s) => s.id);

      const orphanProjects = await getOrphanProjects(goal.id, coveredStageIds);
      const orphanX =
        PLANNING_LAYOUT.stageStartX +
        visibleStageIndex *
          (PLANNING_LAYOUT.stageLaneWidth + PLANNING_LAYOUT.stageGapX);

      for (let orphanIndex = 0; orphanIndex < orphanProjects.length; orphanIndex += 1) {
        const orphanProject = orphanProjects[orphanIndex];
        activePlanIds.add(orphanProject.id);

        await ensurePlanningCardProjection(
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
    await cleanupPlanningStageGroups(resolvedBoardId);
  } catch (error) {
    console.error("ensurePlanningBoardLayout failed:", error);
  }
};
