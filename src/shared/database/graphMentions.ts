import { db } from "./core";
import { searchNodes } from "./graphNodes";
import { createMentionLink, deleteLink, getAllLinksFromSource } from "./links";
import { extractMentionTitles } from "./mentionParser";

import type {
  BacklinkRecord,
  LinkEndpoint,
  LinkEntityType,
  LinkId,
  LinkedPlanRecord,
} from "./relationshipTypes";

const MENTION_MANAGED_TYPES = new Set<LinkEntityType>([
  "item",
  "thought",
  "goal",
  "project",
  "habit",
  "stage",
  "category",
  "diary",
  "node",
  "concept",
]);

export const syncMentionLinks = async (
  sourceId: LinkId | null | undefined,
  sourceType: LinkEntityType,
  content: unknown,
): Promise<void> => {
  try {
    if (!sourceId) return;

    const mentionNames = extractMentionTitles(content);
    const currentTargets = new Map<string, LinkEndpoint>();

    for (const name of mentionNames) {
      const results = await searchNodes(name);
      const exactMatch = results.find(
        (result) => result.title && result.title.toLowerCase() === name.toLowerCase(),
      );

      if (exactMatch) {
        let targetType: LinkEntityType = exactMatch.type;
        if (targetType === "plan") targetType = exactMatch.subtype || "habit";
        if (String(exactMatch.id) === String(sourceId)) continue;

        const key = `${exactMatch.id}:${targetType}`;
        currentTargets.set(key, {
          id: String(exactMatch.id),
          type: targetType,
        });
      }
    }

    const existingLinks = await getAllLinksFromSource(sourceId);

    for (const target of currentTargets.values()) {
      const alreadyExists = existingLinks.some(
        (link) =>
          String(link.target_id) === target.id &&
          link.target_type === target.type &&
          link.link_origin === "mention",
      );
      if (!alreadyExists) {
        await createMentionLink(sourceId, sourceType, target.id, target.type);
      }
    }

    for (const link of existingLinks) {
      if (!MENTION_MANAGED_TYPES.has(link.target_type)) continue;
      if (link.link_origin && link.link_origin !== "mention") continue;

      const key = `${link.target_id}:${link.target_type}`;
      if (!currentTargets.has(key)) {
        await deleteLink(sourceId, link.target_id, link.target_type, "mention", sourceType);
      }
    }
  } catch (e) {
    console.error("[syncMentionLinks] 同步失败:", e);
  }
};

export const getBacklinks = async (
  targetId: LinkId,
  targetType: LinkEntityType | null = null,
): Promise<BacklinkRecord[]> => {
  try {
    return (await db.getAllAsync(
      `
      SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at,
             'thought' as source_type
      FROM links l
      JOIN thoughts t ON l.source_id = t.id
      WHERE l.target_id = ?
        AND (? IS NULL OR l.target_type = ?)
        AND l.source_type = 'thought'
        AND l.link_origin = 'mention'
        AND t.deleted_at IS NULL

      UNION ALL

      SELECT p.id, p.title, p.content, p.start_date as date, p.created_at, p.updated_at,
             p.type as source_type
      FROM links l
      JOIN plans p ON l.source_id = p.id
      WHERE l.target_id = ?
        AND (? IS NULL OR l.target_type = ?)
        AND l.source_type IN ('goal','project','habit','plan')
        AND l.link_origin = 'mention'
        AND p.deleted_at IS NULL

      UNION ALL

      SELECT s.id, s.title, '' as content, NULL as date, s.created_at, NULL as updated_at,
             'stage' as source_type
      FROM links l
      JOIN stages s ON l.source_id = s.id
      JOIN plans stage_plan ON stage_plan.id = s.plan_id
      WHERE l.target_id = ?
        AND (? IS NULL OR l.target_type = ?)
        AND l.source_type = 'stage'
        AND l.link_origin = 'mention'
        AND stage_plan.deleted_at IS NULL

      UNION ALL

      SELECT i.id, i.title, i.biography as content, i.date, i.created_at, NULL as updated_at,
             'item' as source_type
      FROM links l
      JOIN items i ON l.source_id = i.id
      WHERE l.target_id = ?
        AND (? IS NULL OR l.target_type = ?)
        AND l.source_type = 'item'
        AND l.link_origin = 'mention'
        AND i.deleted_at IS NULL

      ORDER BY date DESC, updated_at DESC
      `,
      String(targetId),
      targetType,
      targetType,
      String(targetId),
      targetType,
      targetType,
      String(targetId),
      targetType,
      targetType,
      String(targetId),
      targetType,
      targetType,
    )) as BacklinkRecord[];
  } catch (e) {
    console.error("Error getBacklinks:", e);
    return [];
  }
};

export const getItemManualNotes = async (
  itemId: LinkId,
): Promise<BacklinkRecord[]> => {
  try {
    return (await db.getAllAsync(
      `SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at,
              t.images, t.type, 'thought' as source_type
       FROM links l
       JOIN thoughts t ON l.source_id = t.id
       WHERE l.target_id = ? AND l.target_type = 'item'
         AND l.link_origin = 'manual'
         AND t.deleted_at IS NULL
       ORDER BY t.created_at DESC`,
      String(itemId),
    )) as BacklinkRecord[];
  } catch (e) {
    console.error("Error getItemManualNotes:", e);
    return [];
  }
};

export const getLinkedPlansForThought = async (
  thoughtId: LinkId,
): Promise<LinkedPlanRecord[]> => {
  try {
    return (await db.getAllAsync(
      `
      SELECT p.id, p.title, p.type, p.status, p.created_at
      FROM links l
      JOIN plans p ON l.target_id = p.id
      WHERE l.source_id = ?
        AND l.source_type = 'thought'
        AND l.target_type IN ('goal','project','habit')
        AND l.link_origin = 'plant'
        AND p.deleted_at IS NULL
      ORDER BY p.created_at DESC
      `,
      String(thoughtId),
    )) as LinkedPlanRecord[];
  } catch (e) {
    console.error("Error getLinkedPlansForThought:", e);
    return [];
  }
};
