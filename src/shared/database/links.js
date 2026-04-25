import { db } from "./core";

export const createLink = async (
  sourceId,
  sourceType,
  targetId,
  targetType,
  linkOrigin,
  sourcePort = null,
  targetPort = null,
) => {
  if (!linkOrigin) {
    console.error(
      '[createLink] FATAL: linkOrigin is required. Defaulting to "unknown".',
      new Error().stack,
    );
    linkOrigin = "unknown";
  }
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, source_port, target_port, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      sourceId,
      sourceType,
      targetId,
      targetType,
      linkOrigin,
      sourcePort,
      targetPort,
      Date.now(),
    );
  } catch (e) {
    console.error("Error createLink:", e);
  }
};

export const createMentionLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, "mention");

export const createManualLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, "manual");

export const createWhiteboardLink = (
  sourceId,
  sourceType,
  targetId,
  targetType,
  sourcePort = null,
  targetPort = null,
) =>
  createLink(
    sourceId,
    sourceType,
    targetId,
    targetType,
    "whiteboard",
    sourcePort,
    targetPort,
  );

export const createPlantLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, "plant");

export const updateLinkLabel = async (sourceId, targetId, label) => {
  try {
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label,
      sourceId,
      targetId,
    );
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label,
      targetId,
      sourceId,
    );
    return true;
  } catch (e) {
    console.error("updateLinkLabel failed:", e);
    return false;
  }
};

export const getEntityLinks = async (sourceId) => {
  try {
    return await db.getAllAsync(
      `
        SELECT i.*
        FROM links l
        JOIN items i ON l.target_id = i.id
        WHERE l.source_id = ? AND l.target_type = 'item'
      `,
      sourceId,
    );
  } catch (e) {
    console.error("Error getEntityLinks:", e);
    return [];
  }
};

export const getAllLinksFromSource = async (sourceId) => {
  try {
    return await db.getAllAsync("SELECT * FROM links WHERE source_id = ?", sourceId);
  } catch (e) {
    console.error("Error getAllLinksFromSource:", e);
    return [];
  }
};

export const deleteLink = async (
  sourceId,
  targetId,
  targetType,
  linkOrigin = null,
) => {
  try {
    if (linkOrigin) {
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ? AND link_origin = ?",
        sourceId,
        targetId,
        targetType,
        linkOrigin,
      );
      return;
    }

    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ?",
      sourceId,
      targetId,
      targetType,
    );
  } catch (e) {
    console.error("Error deleteLink:", e);
  }
};
