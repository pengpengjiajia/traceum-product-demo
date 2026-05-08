import { db } from "./core";
import { resolvePlanningBoardId } from "./planningProjectionConfig";
import { getTodayDate } from "@shared/utils/date";

import type {
  PlanningActionMap,
  PlanningActionRecord,
  PlanningBoardCard,
  PlanningGoalRecord,
  PlanningProjectRecord,
} from "./planningProjection.types";

const GOAL_FALLBACK_X = 900;
const GOAL_FALLBACK_Y = 900;
const CURRENT_PLAN_FILTER_SQL = `
         AND (
           p.status IS NULL
           OR (
             p.status != 'farewell'
             AND NOT (p.status = 'done' AND p.end_date IS NOT NULL AND p.end_date != '' AND p.end_date < ?)
           )
         )
         AND (p.start_date IS NULL OR p.start_date = '' OR p.start_date <= ?)
         AND (p.end_date IS NULL OR p.end_date = '' OR p.end_date >= ?)
`;

const getCurrentPlanFilterParams = (): [string, string, string] => {
  const today = getTodayDate();
  return [today, today, today];
};

const normalizeGoalProjection = (
  goal: PlanningGoalRecord,
): PlanningGoalRecord => ({
  ...goal,
  type: "goal",
  board_x: goal.board_x ?? GOAL_FALLBACK_X,
  board_y: goal.board_y ?? GOAL_FALLBACK_Y,
});

export const getPlanningGoals = async (
  boardId?: string | null,
): Promise<PlanningGoalRecord[]> => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const currentParams = getCurrentPlanFilterParams();
    return (await db.getAllAsync(
      `SELECT p.*, p.color_type, projection.x AS board_x, projection.y AS board_y
       FROM plans p
       LEFT JOIN planning_board_items projection
         ON projection.plan_id = p.id
        AND projection.board_id = ?
       WHERE p.type = 'goal'
         ${CURRENT_PLAN_FILTER_SQL}
         AND p.deleted_at IS NULL
       ORDER BY p.created_at ASC`,
      resolvedBoardId,
      ...currentParams,
    )) as PlanningGoalRecord[];
  } catch (e) {
    console.error("getPlanningGoals failed:", e);
    return [];
  }
};

export const getPlanningProjectsByGoal = async (
  goalId: string,
  boardId?: string | null,
): Promise<PlanningProjectRecord[]> => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const currentParams = getCurrentPlanFilterParams();
    return (await db.getAllAsync(
      `SELECT p.*, projection.x AS board_x, projection.y AS board_y
       FROM plans p
       LEFT JOIN planning_board_items projection
         ON projection.plan_id = p.id
        AND projection.board_id = ?
       WHERE p.parent_id = ?
         AND p.type = 'project'
         ${CURRENT_PLAN_FILTER_SQL}
         AND p.deleted_at IS NULL
       ORDER BY p.stage_id ASC, p.created_at ASC`,
      resolvedBoardId,
      goalId,
      ...currentParams,
    )) as PlanningProjectRecord[];
  } catch (e) {
    console.error("getPlanningProjectsByGoal failed:", e);
    return [];
  }
};

export const getPlanningProjectActions = async (
  projectId: string,
): Promise<PlanningActionRecord[]> => {
  try {
    const currentParams = getCurrentPlanFilterParams();
    return (await db.getAllAsync(
      `SELECT id, title, status
       FROM plans p
       WHERE p.parent_id = ?
         AND p.type = 'habit'
         ${CURRENT_PLAN_FILTER_SQL}
         AND p.deleted_at IS NULL
       ORDER BY created_at ASC`,
      projectId,
      ...currentParams,
    )) as PlanningActionRecord[];
  } catch (e) {
    console.error("getPlanningProjectActions failed:", e);
    return [];
  }
};

export const getPlanningBoardCards = async (
  boardId?: string | null,
): Promise<PlanningBoardCard[]> => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const currentParams = getCurrentPlanFilterParams();
    const visibleCards = (await db.getAllAsync(
      `SELECT p.*, p.color_type, projection.x AS board_x, projection.y AS board_y
       FROM planning_board_items projection
       JOIN plans p ON p.id = projection.plan_id
       WHERE projection.board_id = ?
         AND p.type IN ('goal', 'project')
         AND p.deleted_at IS NULL
         ${CURRENT_PLAN_FILTER_SQL}
       ORDER BY
         CASE p.type WHEN 'goal' THEN 0 ELSE 1 END,
         p.created_at ASC`,
      resolvedBoardId,
      ...currentParams,
    )) as PlanningBoardCard[];

    return visibleCards.map((card) =>
      card.type === "goal"
        ? normalizeGoalProjection(card as PlanningGoalRecord)
        : card,
    );
  } catch (e) {
    console.error("getPlanningBoardCards failed:", e);
    return [];
  }
};

export const getPlanningActionMap = async (
  planCards: PlanningBoardCard[],
): Promise<PlanningActionMap> => {
  try {
    const actionEntries = await Promise.all(
      planCards
        .filter(
          (card): card is PlanningProjectRecord => card.type === "project",
        )
        .map(async (project) => [
          project.id,
          await getPlanningProjectActions(project.id),
        ] as const),
    );

    return Object.fromEntries(actionEntries) as PlanningActionMap;
  } catch (e) {
    console.error("getPlanningActionMap failed:", e);
    return {};
  }
};
