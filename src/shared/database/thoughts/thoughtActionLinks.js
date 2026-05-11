import { generateId } from "@shared/utils/idGen";

import { db } from "../core";
import { hardDeleteThoughtTree } from "../lifecycleCleanup";
import { safeParseImages } from "./thoughtsShared";

export const getActionLinkedThoughts = async (dateStr) => {
  try {
    const rows = await db.getAllAsync(
      `SELECT t.id, t.title, t.content, t.date, t.images, t.color, t.created_at,
              l.source_id as action_id,
              l.link_origin
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       WHERE l.source_type = 'habit'
         AND l.target_type = 'thought'
         AND l.link_origin IN ('system', 'action_moment')
         AND t.date = ?
         AND t.deleted_at IS NULL
       ORDER BY t.created_at ASC`,
      dateStr,
    );

    const map = {};
    rows.forEach((row) => {
      if (!map[row.action_id]) map[row.action_id] = [];
      map[row.action_id].push({
        id: row.id,
        title: row.title,
        content: row.content,
        date: row.date,
        images: safeParseImages(row.images),
        color: row.color,
        created_at: row.created_at,
        link_origin: row.link_origin,
      });
    });
    return map;
  } catch (e) {
    console.error("getActionLinkedThoughts failed:", e);
    return {};
  }
};

export const createActionThought = async (actionId, dateStr) => {
  try {
    const thoughtId = generateId();
    const now = Date.now();
    const linkId =
      "lnk_" + now.toString(36) + Math.random().toString(36).substring(2, 6);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO thoughts (id, title, content, date, status, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        thoughtId,
        "",
        "",
        dateStr,
        "seed",
        "thought",
        now,
        now,
      );

      await db.runAsync(
        `INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        linkId,
        actionId,
        "habit",
        thoughtId,
        "thought",
        "system",
        now,
      );
    });

    return {
      id: thoughtId,
      title: "",
      content: "",
      date: dateStr,
      status: "seed",
      type: "thought",
      created_at: now,
      updated_at: now,
      _linkedActionId: actionId,
    };
  } catch (e) {
    console.error("createActionThought failed:", e);
    return null;
  }
};

// ══════════════════════════════════════════════════════════════
//  行动记录 (action_moment) — 当下页日记记录模式专用
// ══════════════════════════════════════════════════════════════

/**
 * 查询同天同行动是否已有 action_moment thought。
 *   - 已有 → 返回已有 thought（带 id, title, content, images）
 *   - 没有 → 返回 null（由调用方决定是否创建）
 *
 * 不做 eager INSERT — 避免用户未输入任何内容时残留空 thought。
 * 实际创建发生在 saveActionMomentThought（onSave 回调中）。
 */
export const getExistingActionMomentThought = async (actionId, dateStr) => {
  try {
    const existing = await db.getFirstAsync(
      `SELECT t.id, t.title, t.content, t.images, t.date, t.created_at
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       WHERE l.source_id = ?
         AND l.source_type = 'habit'
         AND l.link_origin = 'action_moment'
         AND l.target_type = 'thought'
         AND t.date = ?
         AND t.deleted_at IS NULL
       LIMIT 1`,
      actionId,
      dateStr,
    );

    if (!existing) return null;

    return {
      id: existing.id,
      title: existing.title || "",
      content: existing.content || "",
      images: safeParseImages(existing.images),
      date: existing.date,
      created_at: existing.created_at,
    };
  } catch (e) {
    console.error("getExistingActionMomentThought failed:", e);
    return null;
  }
};


/**
 * Upsert 语义：
 *   - thoughtId 非空 → UPDATE（BioDetail debounce autosave 后续调用）
 *   - thoughtId 为空 → INSERT thought + INSERT link
 *
 * 数据方向：habit → thought, link_origin = 'action_moment'
 * 日期归属：thoughts.date = dateStr（selectedDate，支持历史补记）
 */
export const saveActionMomentThought = async ({
  actionId,
  dateStr,
  thoughtId,
  title,
  content,
  images,
}) => {
  try {
    const now = Date.now();
    let resultId = thoughtId;

    await db.withTransactionAsync(async () => {
      if (thoughtId) {
        await db.runAsync(
          `UPDATE thoughts SET title = ?, content = ?, images = ?, date = ?, updated_at = ?
           WHERE id = ?`,
          title || "",
          content || "",
          JSON.stringify(images || []),
          dateStr,
          now,
          thoughtId,
        );
        // 自修复：即使 link 缺失（备份恢复/首次创建异常），也能补全
        const linkId =
          "lnk_" +
          now.toString(36) +
          Math.random().toString(36).substring(2, 6);
        await db.runAsync(
          `INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          linkId,
          actionId,
          "habit",
          thoughtId,
          "thought",
          "action_moment",
          now,
        );
      } else {
        resultId = generateId();
        await db.runAsync(
          `INSERT INTO thoughts (id, title, content, date, images, status, type, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          resultId,
          title || "",
          content || "",
          dateStr,
          JSON.stringify(images || []),
          "seed",
          "thought",
          now,
          now,
        );

        const linkId =
          "lnk_" +
          now.toString(36) +
          Math.random().toString(36).substring(2, 6);
        await db.runAsync(
          `INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          linkId,
          actionId,
          "habit",
          resultId,
          "thought",
          "action_moment",
          now,
        );
      }
    });

    return resultId;
  } catch (e) {
    console.error("saveActionMomentThought failed:", e);
    return null;
  }
};

/**
 * 按日期查询行动记录想法，LEFT JOIN plans 获取 action_title。
 * 返回 { [actionId]: [{ id, title, content, action_title, ... }] }
 */
export const getActionMomentThoughtsByDate = async (dateStr) => {
  try {
    const rows = await db.getAllAsync(
      `SELECT t.id, t.title, t.content, t.date, t.images, t.color, t.created_at,
              l.source_id AS action_id,
              p.title AS action_title,
              p.color_type AS action_color
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       LEFT JOIN plans p ON p.id = l.source_id
       WHERE l.source_type = 'habit'
         AND l.target_type = 'thought'
         AND l.link_origin = 'action_moment'
         AND t.date = ?
         AND t.deleted_at IS NULL
       ORDER BY t.created_at ASC`,
      dateStr,
    );

    const map = {};
    rows.forEach((row) => {
      if (!map[row.action_id]) map[row.action_id] = [];
      map[row.action_id].push({
        id: row.id,
        title: row.title,
        content: row.content,
        date: row.date,
        images: safeParseImages(row.images),
        color: row.color,
        created_at: row.created_at,
        action_id: row.action_id,
        action_title: row.action_title || null,
        action_color: row.action_color || null,
      });
    });
    return map;
  } catch (e) {
    console.error("getActionMomentThoughtsByDate failed:", e);
    return {};
  }
};

/**
 * 按行动 ID 查询该行动所有日期的 action_moment 记录。
 * 用于行动详情页「行动记录」展开列表。
 */
export const getActionMomentThoughtsByActionId = async (actionId) => {
  try {
    const rows = await db.getAllAsync(
      `SELECT t.id, t.content, t.images, t.date, t.created_at
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       WHERE l.source_id = ?
         AND l.source_type = 'habit'
         AND l.target_type = 'thought'
         AND l.link_origin = 'action_moment'
         AND t.deleted_at IS NULL
       ORDER BY t.date DESC, t.created_at DESC`,
      actionId,
    );

    return rows.map((row) => ({
      id: row.id,
      content: row.content,
      images: safeParseImages(row.images),
      date: row.date,
      created_at: row.created_at,
    }));
  } catch (e) {
    console.error("getActionMomentThoughtsByActionId failed:", e);
    return [];
  }
};

/**
 * 轻量 count 查询，用于行动详情页收起态显示总数。
 */
export const getActionMomentCountByActionId = async (actionId) => {
  try {
    const row = await db.getFirstAsync(
      `SELECT COUNT(*) AS count
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       WHERE l.source_id = ?
         AND l.source_type = 'habit'
         AND l.target_type = 'thought'
         AND l.link_origin = 'action_moment'
         AND t.deleted_at IS NULL`,
      actionId,
    );
    return row?.count || 0;
  } catch (e) {
    console.error("getActionMomentCountByActionId failed:", e);
    return 0;
  }
};

/**
 * 清理 autosave 后又清空的行动记录想法。
 * 硬删 thought + action_moment link（无软删需求，用户从未提交有效内容）。
 */
export const deleteEmptyActionMomentThought = async (thoughtId) => {
  try {
    await db.withTransactionAsync(async () => {
      // 使用 lifecycle cleanup 确保 links（含 mention）/ thought_logs / board_thought_items / moment_meta 全清
      await hardDeleteThoughtTree(db, thoughtId);
    });
  } catch (e) {
    console.error("deleteEmptyActionMomentThought failed:", e);
  }
};
