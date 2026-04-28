import { db } from "./core";
import { getPlanningBoardCards, getPlanningGoals } from "./planningProjectionRead";
import { resolvePlanningBoardId } from "./planningProjectionConfig";

import type { PlanningBoardLink } from "./planningProjection.types";
import type { PlanIdRow } from "./plans/planTypes";

interface ExistingLinkRow {
  id: string;
}

interface GroupIdRow {
  id: string;
}

export const ensurePlanningGoalLinks = async (): Promise<void> => {
  try {
    const goals = await getPlanningGoals();

    for (const goal of goals) {
      const projects = (await db.getAllAsync(
        "SELECT id FROM plans WHERE parent_id = ? AND type = 'project' AND deleted_at IS NULL",
        goal.id,
      )) as PlanIdRow[];

      for (const project of projects) {
        const sourceId = `plan_${goal.id}`;
        const targetId = `plan_${project.id}`;
        const existing = (await db.getFirstAsync(
          "SELECT id FROM links WHERE source_id = ? AND source_type = 'plan' AND target_id = ? AND target_type = 'plan' AND link_origin = 'auto_goal_project'",
          sourceId,
          targetId,
        )) as ExistingLinkRow | null;

        if (!existing) {
          const linkId =
            "lnk_" +
            Date.now().toString(36) +
            Math.random().toString(36).substring(2, 6);
          await db.runAsync(
            "INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at) VALUES (?, ?, 'plan', ?, 'plan', 'auto_goal_project', ?)",
            linkId,
            sourceId,
            targetId,
            Date.now(),
          );
        }
      }
    }
  } catch (e) {
    console.error("ensurePlanningGoalLinks failed:", e);
  }
};

export const getPlanningBoardLinks = async (
  boardId?: string | null,
): Promise<PlanningBoardLink[]> => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const planCards = await getPlanningBoardCards(boardId);
    const groups = (await db.getAllAsync(
      "SELECT id FROM board_groups WHERE board_id = ?",
      resolvedBoardId,
    )) as GroupIdRow[];

    if (planCards.length === 0 && groups.length === 0) {
      return [];
    }

    const cardIds = [
      ...planCards.map((card) => `plan_${card.id}`),
      ...groups.map((group) => `group_${group.id}`),
    ];
    const placeholders = cardIds.map(() => "?").join(",");

    return (await db.getAllAsync(
      `SELECT id, source_id, source_type, target_id, target_type, link_origin, label, source_port, target_port
       FROM links
       WHERE link_origin IN ('whiteboard', 'auto_goal_project')
         AND source_id IN (${placeholders})
         AND target_id IN (${placeholders})`,
      ...cardIds,
      ...cardIds,
    )) as PlanningBoardLink[];
  } catch (e) {
    console.error("getPlanningBoardLinks failed:", e);
    return [];
  }
};
