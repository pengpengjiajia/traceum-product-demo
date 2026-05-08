import { db } from "./core";
import {
  getPlanningBoardCards,
  getPlanningGoals,
  getPlanningProjectsByGoal,
} from "./planningProjectionRead";
import { resolvePlanningBoardId } from "./planningProjectionConfig";

import type { PlanningBoardLink } from "./planningProjection.types";

interface ExistingLinkRow {
  id: string;
}

interface NodeIdRow {
  id: string;
}

export const ensurePlanningGoalLinks = async (): Promise<void> => {
  try {
    const goals = await getPlanningGoals();

    for (const goal of goals) {
      const projects = await getPlanningProjectsByGoal(goal.id);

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
    const thoughts = (await db.getAllAsync(
      `SELECT t.id
         FROM thoughts t
        WHERE t.parent_id = ?
          AND t.type = 'thought'
          AND t.deleted_at IS NULL
       UNION
       SELECT t.id
         FROM board_thought_items projection
         JOIN thoughts t ON t.id = projection.thought_id
        WHERE projection.board_id = ?
          AND t.deleted_at IS NULL`,
      resolvedBoardId,
      resolvedBoardId,
    )) as NodeIdRow[];
    const items = (await db.getAllAsync(
      `SELECT projection.item_id AS id
         FROM board_item_items projection
         JOIN items item ON item.id = projection.item_id
        WHERE projection.board_id = ?
          AND item.deleted_at IS NULL`,
      resolvedBoardId,
    )) as NodeIdRow[];

    if (
      planCards.length === 0 &&
      thoughts.length === 0 &&
      items.length === 0
    ) {
      return [];
    }

    const cardIds = Array.from(
      new Set([
        ...thoughts.map((thought) => String(thought.id)),
        ...items.map((item) => `entity_${item.id}`),
        ...planCards.map((card) => `plan_${card.id}`),
      ]),
    );
    const placeholders = cardIds.map(() => "?").join(",");

    return (await db.getAllAsync(
      `SELECT id, source_id, source_type, target_id, target_type, link_origin, label, source_port, target_port
       FROM links
       WHERE link_origin IN ('whiteboard', 'auto_goal_project')
         AND source_id IN (${placeholders})
         AND target_id IN (${placeholders})
       GROUP BY source_id, target_id`,
      ...cardIds,
      ...cardIds,
    )) as PlanningBoardLink[];
  } catch (e) {
    console.error("getPlanningBoardLinks failed:", e);
    return [];
  }
};
