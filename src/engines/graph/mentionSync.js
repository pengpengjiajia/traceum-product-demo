/**
 * mentionSync.js — @提及链接同步 + 反向链接查询
 *
 * 职责：
 * - syncMentionLinks: 从文本解析 @Name → 同步 links 表
 * - getBacklinks: 查询指向目标的所有反向链接
 * - getLinkedPlansForThought: 查询想法种植出的规划
 */

import { db } from "@shared/database/core";
import { searchNodes } from "./nodeOps";
import { createMentionLink, deleteLink, getAllLinksFromSource } from "./linkCrud";

/**
 * 通用 @提及 → 链接同步函数
 * 从文本内容中提取所有 @Name，搜索匹配的实体，然后：
 * 1. 为新增的 @提及 创建链接
 * 2. 删除已移除的 @提及 对应的链接
 *
 * @param {string} sourceId - 来源实体的 ID
 * @param {string} sourceType - 来源实体的类型 (如 'plan', 'thought', 'stage', 'category', 'item')
 * @param {string} content - 包含 @提及 的文本内容
 */
export const syncMentionLinks = async (sourceId, sourceType, content) => {
  try {
    if (!sourceId || !content) return;

    // 1. 用正则提取所有 @Name
    const matches = [...content.matchAll(/@([^\s@]+)/g)];
    const currentTargets = new Map(); // key: "targetId:targetType", value: {id, type}

    // 2. 逐个搜索匹配的实体
    for (const m of matches) {
      let name = m[1];
      // 去除末尾的中英文标点
      name = name.replace(/[.,;!?，。；！？]+$/, "");
      if (!name) continue;

      // 搜索所有实体类型（想法、实体、规划、阶段、分类）
      const results = await searchNodes(name);
      // 精确匹配标题（不区分大小写）
      const exactMatch = results.find(
        (r) => r.title.toLowerCase() === name.toLowerCase(),
      );

      if (exactMatch) {
        // 确定实际的 targetType —— plan 类型细化为 goal/project/habit
        let targetType = exactMatch.type;
        if (targetType === "plan") targetType = exactMatch.subtype || "habit";

        // 不允许链接自己
        if (String(exactMatch.id) === String(sourceId)) continue;

        const key = `${exactMatch.id}:${targetType}`;
        currentTargets.set(key, {
          id: String(exactMatch.id),
          type: targetType,
        });
      }
    }

    // 3. 获取当前已有的链接
    const existingLinks = await getAllLinksFromSource(sourceId);

    // 4. 添加新链接（当前文本中有，数据库中没有的）
    for (const [key, target] of currentTargets.entries()) {
      const alreadyExists = existingLinks.some(
        (l) =>
          String(l.target_id) === target.id && l.target_type === target.type,
      );
      if (!alreadyExists) {
        await createMentionLink(sourceId, sourceType, target.id, target.type);
      }
    }

    // 5. 删除过时链接（数据库中有，但当前文本中已移除的）
    // 只清理 link_origin='mention' 的链接，保护种植/手动/系统链接
    const managedTypes = [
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
    ];
    for (const link of existingLinks) {
      if (!managedTypes.includes(link.target_type)) continue;
      // 保护非 mention 来源的链接（种植、手动、系统）
      if (link.link_origin && link.link_origin !== 'mention') continue;

      const key = `${link.target_id}:${link.target_type}`;
      if (!currentTargets.has(key)) {
        await deleteLink(sourceId, link.target_id, link.target_type, 'mention');
      }
    }
  } catch (e) {
    console.error("[syncMentionLinks] 同步失败:", e);
  }
};

// --- 反向链接系统 (Backlinks System) ---

/**
 * 获取指向 targetId 的所有反向链接
 * 支持多种来源类型：想法、行动、项目、目标等
 * 每条结果包含 source_type 字段，供 UI 区分图标/标签
 *
 * @param {string} targetId - 被引用的实体ID
 * @returns {Array} 反向链接列表，每项含 { id, title, content, date, source_type, ... }
 */
export const getBacklinks = async (targetId) => {
  try {
    // 查询所有通过 @提及 指向 targetId 的链接，UNION 多表获取详情
    // ★ 只返回 link_origin='mention' 的链接，排除手动关联(manual)、种植(plant)等
    const results = await db.getAllAsync(
      `
      SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at,
             'thought' as source_type
      FROM links l
      JOIN thoughts t ON l.source_id = t.id
      WHERE l.target_id = ? AND l.source_type = 'thought' AND l.link_origin = 'mention'

      UNION ALL

      SELECT p.id, p.title, p.content, p.start_date as date, p.created_at, p.updated_at,
             p.type as source_type
      FROM links l
      JOIN plans p ON l.source_id = p.id
      WHERE l.target_id = ? AND l.source_type IN ('goal','project','habit','plan') AND l.link_origin = 'mention'

      UNION ALL

      SELECT s.id, s.title, '' as content, NULL as date, s.created_at, NULL as updated_at,
             'stage' as source_type
      FROM links l
      JOIN stages s ON l.source_id = s.id
      WHERE l.target_id = ? AND l.source_type = 'stage' AND l.link_origin = 'mention'

      UNION ALL

      SELECT i.id, i.title, i.biography as content, i.date, i.created_at, NULL as updated_at,
             'item' as source_type
      FROM links l
      JOIN items i ON l.source_id = i.id
      WHERE l.target_id = ? AND l.source_type = 'item' AND l.link_origin = 'mention'

      ORDER BY date DESC, updated_at DESC
      `,
      targetId, targetId, targetId, targetId,
    );
    return results;
  } catch (e) {
    console.error("Error getBacklinks:", e);
    return [];
  }
};

/**
 * 获取实体的手动关联小记（link_origin = 'manual'）
 * 与 getBacklinks（只返回 mention）互补，用于实体详情页的"实体小记"区域
 *
 * @param {string} itemId - 实体ID
 * @returns {Array} 手动关联的想法列表
 */
export const getItemManualNotes = async (itemId) => {
  try {
    const results = await db.getAllAsync(
      `SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at,
              t.images, t.type, 'thought' as source_type
       FROM links l
       JOIN thoughts t ON l.source_id = t.id
       WHERE l.target_id = ? AND l.target_type = 'item'
         AND l.link_origin = 'manual'
         AND t.deleted_at IS NULL
       ORDER BY t.created_at DESC`,
      itemId,
    );
    return results;
  } catch (e) {
    console.error("Error getItemManualNotes:", e);
    return [];
  }
};

/**
 * 查询想法已种植出的规划（行动/项目/目标）
 * 通过 links 表查找 source_type='thought' → target_type IN ('goal','project','habit') 的关联
 *
 * @param {string} thoughtId - 想法 ID
 * @returns {Array} 关联的规划列表，每项含 { id, title, type, status, ... }
 */
export const getLinkedPlansForThought = async (thoughtId) => {
  try {
    const results = await db.getAllAsync(
      `
      SELECT p.id, p.title, p.type, p.status, p.created_at
      FROM links l
      JOIN plans p ON l.target_id = p.id
      WHERE l.source_id = ? AND l.source_type = 'thought' AND l.target_type IN ('goal','project','habit')
      ORDER BY p.created_at DESC
      `,
      thoughtId,
    );
    return results;
  } catch (e) {
    console.error("Error getLinkedPlansForThought:", e);
    return [];
  }
};
