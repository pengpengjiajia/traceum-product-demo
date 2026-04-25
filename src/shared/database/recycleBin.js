/**
 * recycleBin.js — 回收站 CRUD
 *
 * 查询/恢复/永久删除 已软删除的 thoughts / items / plans
 */

import { db } from './core';
import { hardDeletePlanTree, restorePlanTree } from './plans/planTree';

/**
 * 获取回收站所有条目（跨表 UNION，按删除时间倒序）
 */
export const getRecycleBinItems = async () => {
  try {
    return await db.getAllAsync(`
      SELECT id, title, type AS source_type, deleted_at, 'thoughts' AS source_table
        FROM thoughts WHERE deleted_at IS NOT NULL
      UNION ALL
      SELECT id, title, 'item' AS source_type, deleted_at, 'items' AS source_table
        FROM items WHERE deleted_at IS NOT NULL
      UNION ALL
      SELECT id, title, type AS source_type, deleted_at, 'plans' AS source_table
        FROM plans WHERE deleted_at IS NOT NULL
      ORDER BY deleted_at DESC
    `);
  } catch (e) {
    console.error('getRecycleBinItems failed:', e);
    return [];
  }
};

/**
 * 恢复单条数据
 */
export const restoreRecycleItem = async (sourceTable, id) => {
  try {
    await db.runAsync(
      `UPDATE ${sourceTable} SET deleted_at = NULL WHERE id = ?`, id
    );
    // 如果是想法/实体/计划，同时恢复其子记录
    if (sourceTable === 'thoughts') {
      await db.runAsync('UPDATE thoughts SET deleted_at = NULL WHERE parent_id = ?', id);
    } else if (sourceTable === 'items') {
      await db.runAsync('UPDATE items SET deleted_at = NULL WHERE parent_id = ?', id);
    } else if (sourceTable === 'plans') {
      await restorePlanTree(db, id);
    }
    return true;
  } catch (e) {
    console.error('restoreRecycleItem failed:', e);
    return false;
  }
};

/**
 * 永久删除单条数据（硬删除 + 级联清理）
 */
export const permanentlyDeleteItem = async (sourceTable, id) => {
  try {
    if (sourceTable === 'thoughts') {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM board_groups WHERE board_id = ?', id);
        await db.runAsync('DELETE FROM board_notes WHERE board_id = ?', id);
        await db.runAsync('DELETE FROM board_thought_items WHERE board_id = ? OR thought_id = ?', id, id);
        const children = await db.getAllAsync('SELECT id FROM thoughts WHERE parent_id = ?', id);
        for (const c of children) {
          await db.runAsync('DELETE FROM thought_logs WHERE thought_id = ?', c.id);
          await db.runAsync('DELETE FROM moment_meta WHERE thought_id = ?', c.id);
          await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', c.id, c.id);
          await db.runAsync('DELETE FROM board_thought_items WHERE thought_id = ?', c.id);
        }
        await db.runAsync('DELETE FROM thoughts WHERE parent_id = ?', id);
        await db.runAsync('DELETE FROM thought_logs WHERE thought_id = ?', id);
        await db.runAsync('DELETE FROM moment_meta WHERE thought_id = ?', id);
        await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', id, id);
        await db.runAsync('DELETE FROM thoughts WHERE id = ?', id);
      });
    } else if (sourceTable === 'items') {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', id, id);
        await db.runAsync('DELETE FROM habit_items WHERE item_id = ?', id);
        await db.runAsync('DELETE FROM item_logs WHERE item_id = ?', id);
        const children = await db.getAllAsync('SELECT id FROM items WHERE parent_id = ?', id);
        for (const c of children) {
          await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', c.id, c.id);
          await db.runAsync('DELETE FROM habit_items WHERE item_id = ?', c.id);
          await db.runAsync('DELETE FROM item_logs WHERE item_id = ?', c.id);
        }
        await db.runAsync('DELETE FROM items WHERE parent_id = ?', id);
        await db.runAsync('DELETE FROM items WHERE id = ?', id);
      });
    } else if (sourceTable === 'plans') {
      await db.withTransactionAsync(async () => {
        await hardDeletePlanTree(db, id);
      });
    }
    return true;
  } catch (e) {
    console.error('permanentlyDeleteItem failed:', e);
    return false;
  }
};

/**
 * 清空回收站（永久删除所有已软删除数据）
 */
export const emptyRecycleBin = async () => {
  try {
    const allItems = await getRecycleBinItems();
    for (const item of allItems) {
      await permanentlyDeleteItem(item.source_table, item.id);
    }
    return true;
  } catch (e) {
    console.error('emptyRecycleBin failed:', e);
    return false;
  }
};
