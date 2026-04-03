/**
 * linkCrud.js — 链接 CRUD 操作
 *
 * 职责：创建/更新/查询/删除 links 表记录
 */

import { db } from "@shared/database/core";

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
    console.error('[createLink] FATAL: linkOrigin is required. Defaulting to "unknown".', new Error().stack);
    linkOrigin = 'unknown';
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

// ── 语义工厂函数 ──

/** @提及自动同步链接 */
export const createMentionLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, 'mention');

/** 用户手动关联（实体小记、导入卡片、biography迁移） */
export const createManualLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, 'manual');

/** 白板手绘连线 / 重连（固定端口） */
export const createWhiteboardLink = (sourceId, sourceType, targetId, targetType, sourcePort = null, targetPort = null) =>
  createLink(sourceId, sourceType, targetId, targetType, 'whiteboard', sourcePort, targetPort);

/** 想法→规划种植 */
export const createPlantLink = (sourceId, sourceType, targetId, targetType) =>
  createLink(sourceId, sourceType, targetId, targetType, 'plant');


export const updateLinkLabel = async (sourceId, targetId, label) => {
  try {
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label, sourceId, targetId
    );
    // 也尝试反向
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label, targetId, sourceId
    );
    return true;
  } catch (e) {
    console.error("updateLinkLabel failed:", e);
    return false;
  }
};

export const getEntityLinks = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      `
            SELECT i.* 
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_id = ? AND l.target_type = 'item'
        `,
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getEntityLinks:", e);
    return [];
  }
};

export const getAllLinksFromSource = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM links WHERE source_id = ?",
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getAllLinksFromSource:", e);
    return [];
  }
};

export const deleteLink = async (sourceId, targetId, targetType, linkOrigin = null) => {
  try {
    if (linkOrigin) {
      // 精确删除：只删指定来源的链接（保护其他来源）
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ? AND link_origin = ?",
        sourceId,
        targetId,
        targetType,
        linkOrigin,
      );
    } else {
      // 兜底：未指定来源时删除所有匹配的链接（向后兼容）
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ?",
        sourceId,
        targetId,
        targetType,
      );
    }
  } catch (e) {
    console.error("Error deleteLink:", e);
  }
};
