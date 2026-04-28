import { db } from "./core";

import type { LinkEntityType, LinkId, LinkOrigin, LinkRecord } from "./relationshipTypes";

export const createLink = async (
  sourceId: LinkId,
  sourceType: LinkEntityType,
  targetId: LinkId,
  targetType: LinkEntityType,
  linkOrigin: LinkOrigin,
  sourcePort: string | null = null,
  targetPort: string | null = null,
): Promise<void> => {
  let effectiveLinkOrigin = linkOrigin;
  if (!effectiveLinkOrigin) {
    console.error(
      '[createLink] FATAL: linkOrigin is required. Defaulting to "unknown".',
      new Error().stack,
    );
    effectiveLinkOrigin = "unknown";
  }
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, source_port, target_port, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      String(sourceId),
      sourceType,
      String(targetId),
      targetType,
      effectiveLinkOrigin,
      sourcePort,
      targetPort,
      Date.now(),
    );
  } catch (e) {
    console.error("Error createLink:", e);
  }
};

export const createMentionLink = (
  sourceId: LinkId,
  sourceType: LinkEntityType,
  targetId: LinkId,
  targetType: LinkEntityType,
): Promise<void> =>
  createLink(sourceId, sourceType, targetId, targetType, "mention");

export const createManualLink = (
  sourceId: LinkId,
  sourceType: LinkEntityType,
  targetId: LinkId,
  targetType: LinkEntityType,
): Promise<void> =>
  createLink(sourceId, sourceType, targetId, targetType, "manual");

export const createWhiteboardLink = (
  sourceId: LinkId,
  sourceType: LinkEntityType,
  targetId: LinkId,
  targetType: LinkEntityType,
  sourcePort: string | null = null,
  targetPort: string | null = null,
): Promise<void> =>
  createLink(
    sourceId,
    sourceType,
    targetId,
    targetType,
    "whiteboard",
    sourcePort,
    targetPort,
  );

export const createPlantLink = (
  sourceId: LinkId,
  sourceType: LinkEntityType,
  targetId: LinkId,
  targetType: LinkEntityType,
): Promise<void> =>
  createLink(sourceId, sourceType, targetId, targetType, "plant");

export const updateLinkLabel = async (
  sourceId: LinkId,
  targetId: LinkId,
  label: string | null,
  linkOrigin: LinkOrigin | null = null,
): Promise<boolean> => {
  try {
    const updateOneDirection = async (fromId: LinkId, toId: LinkId) => {
      const clauses = ["source_id = ?", "target_id = ?"];
      const params: Array<string | null> = [label, String(fromId), String(toId)];
      if (linkOrigin) {
        clauses.push("link_origin = ?");
        params.push(linkOrigin);
      }
      await db.runAsync(
        `UPDATE links SET label = ? WHERE ${clauses.join(" AND ")}`,
        ...params,
      );
    };

    await updateOneDirection(sourceId, targetId);
    await updateOneDirection(targetId, sourceId);
    return true;
  } catch (e) {
    console.error("updateLinkLabel failed:", e);
    return false;
  }
};

export const getEntityLinks = async (
  sourceId: LinkId,
): Promise<Record<string, unknown>[]> => {
  try {
    return (await db.getAllAsync(
      `
        SELECT i.*
        FROM links l
        JOIN items i ON l.target_id = i.id
        WHERE l.source_id = ? AND l.target_type = 'item'
      `,
      String(sourceId),
    )) as Record<string, unknown>[];
  } catch (e) {
    console.error("Error getEntityLinks:", e);
    return [];
  }
};

export const getAllLinksFromSource = async (
  sourceId: LinkId,
): Promise<LinkRecord[]> => {
  try {
    return (await db.getAllAsync(
      "SELECT * FROM links WHERE source_id = ?",
      String(sourceId),
    )) as LinkRecord[];
  } catch (e) {
    console.error("Error getAllLinksFromSource:", e);
    return [];
  }
};

export const deleteLink = async (
  sourceId: LinkId,
  targetId: LinkId,
  targetType: LinkEntityType,
  linkOrigin: LinkOrigin | null = null,
  sourceType: LinkEntityType | null = null,
): Promise<void> => {
  try {
    const clauses = ["source_id = ?", "target_id = ?", "target_type = ?"];
    const params: string[] = [String(sourceId), String(targetId), targetType];

    if (linkOrigin) {
      clauses.push("link_origin = ?");
      params.push(linkOrigin);
    }

    if (sourceType) {
      clauses.push("source_type = ?");
      params.push(sourceType);
    }

    await db.runAsync(
      `DELETE FROM links WHERE ${clauses.join(" AND ")}`,
      ...params,
    );
  } catch (e) {
    console.error("Error deleteLink:", e);
  }
};
