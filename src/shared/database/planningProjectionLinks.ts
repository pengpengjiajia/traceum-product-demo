import { db } from "./core";
import { getPlanningBoardCards, getPlanningGoals } from "./planningProjectionRead";

import type { PlanningBoardLink } from "./planningProjection.types";
import type { PlanIdRow } from "./plans/planTypes";

interface ExistingLinkRow {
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
          "SELECT id FROM links WHERE source_id = ? AND target_id = ? AND link_origin = 'auto_goal_project'",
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
    const planCards = await getPlanningBoardCards(boardId);
    if (planCards.length === 0) {
      return [];
    }

    const cardIds = planCards.map((card) => `plan_${card.id}`);
    const placeholders = cardIds.map(() => "?").join(",");

    return (await db.getAllAsync(
      `SELECT source_id, target_id, label, source_port, target_port
       FROM links
       WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
      ...cardIds,
      ...cardIds,
    )) as PlanningBoardLink[];
  } catch (e) {
    console.error("getPlanningBoardLinks failed:", e);
    return [];
  }
};
