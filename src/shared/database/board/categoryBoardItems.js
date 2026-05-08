import { db } from "../core";
import { normalizeWarehouseCategoryId, resolveUncategorizedSince } from "../categories";

const collectDescendantCategoryIds = async (parentId) => {
  const children = await db.getAllAsync(
    "SELECT id FROM categories WHERE parent_id = ?",
    parentId,
  );
  let ids = children.map((child) => child.id);
  for (const childId of [...ids]) {
    const grandchildren = await collectDescendantCategoryIds(childId);
    ids = ids.concat(grandchildren);
  }
  return ids;
};

export const getCategoryBoardItems = async (categoryId) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCategoryIds = [categoryId, ...descendantIds];
    const placeholders = allCategoryIds.map(() => "?").join(",");
    return await db.getAllAsync(
      `SELECT * FROM items WHERE category_id IN (${placeholders}) AND (deleted_at IS NULL) ORDER BY created_at ASC`,
      ...allCategoryIds,
    );
  } catch (e) {
    console.error("getCategoryBoardItems failed:", e);
    return [];
  }
};

export const getUncategorizedBoardItems = async (maxAgeDays = null) => {
  try {
    const hasCutoff = maxAgeDays && maxAgeDays > 0;
    const sql = `SELECT i.* FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
         AND i.parent_id IS NULL
         AND (i.status IS NULL OR i.status != '告别')
         AND i.deleted_at IS NULL
         ${hasCutoff ? "AND i.created_at > ?" : ""}
       ORDER BY i.created_at ASC`;
    return hasCutoff
      ? await db.getAllAsync(sql, Date.now() - maxAgeDays * 86400000)
      : await db.getAllAsync(sql);
  } catch (e) {
    console.error("getUncategorizedBoardItems failed:", e);
    return [];
  }
};

export const ensureUncategorizedItemPositions = async () => {
  try {
    const items = await db.getAllAsync(
      `SELECT i.id FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
         AND i.parent_id IS NULL
         AND (i.status IS NULL OR i.status != '告别')
         AND (i.board_x IS NULL OR i.board_y IS NULL)
       ORDER BY i.created_at ASC`,
    );
    if (items.length === 0) return true;

    const existing = await db.getFirstAsync(
      `SELECT MAX(i.board_y) as maxY FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类') AND i.board_x IS NOT NULL`,
    );
    const cols = 3;
    const spacingX = 200;
    const spacingY = 180;
    const startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1400;

    for (let index = 0; index < items.length; index++) {
      await db.runAsync(
        "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
        startX + (index % cols) * spacingX,
        startY + Math.floor(index / cols) * spacingY,
        items[index].id,
      );
    }
    return true;
  } catch (e) {
    console.error("ensureUncategorizedItemPositions failed:", e);
    return false;
  }
};

export const updateItemBoardPosition = async (itemId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
      x,
      y,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("updateItemBoardPosition failed:", e);
    return false;
  }
};

export const getBoardItemProjections = async (boardId) => {
  try {
    if (!boardId) return [];
    return await db.getAllAsync(
      `SELECT i.*,
              projection.x AS board_x,
              projection.y AS board_y,
              projection.board_group_id AS board_group_id,
              projection.created_at AS board_item_created_at,
              projection.updated_at AS board_projection_updated_at,
              'imported' AS board_item_origin
         FROM board_item_items projection
         JOIN items i ON i.id = projection.item_id
        WHERE projection.board_id = ?
          AND i.deleted_at IS NULL
        ORDER BY projection.created_at ASC`,
      boardId,
    );
  } catch (e) {
    console.error("getBoardItemProjections failed:", e);
    return [];
  }
};

export const importItemToBoard = async (itemId, boardId, x, y) => {
  try {
    if (!itemId || !boardId) return false;
    const sourceItem = await db.getFirstAsync(
      "SELECT id FROM items WHERE id = ? AND deleted_at IS NULL",
      itemId,
    );
    if (!sourceItem) return false;

    const now = Date.now();
    await db.runAsync(
      `INSERT INTO board_item_items
          (board_id, item_id, x, y, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(board_id, item_id) DO UPDATE SET
          x = excluded.x,
          y = excluded.y,
          updated_at = excluded.updated_at`,
      boardId,
      itemId,
      x,
      y,
      now,
      now,
    );
    return true;
  } catch (e) {
    console.error("importItemToBoard failed:", e);
    return false;
  }
};

export const updateItemBoardProjection = async (boardId, itemId, x, y) => {
  try {
    if (!boardId || !itemId) return false;
    await db.runAsync(
      `UPDATE board_item_items
          SET x = ?, y = ?, updated_at = ?
        WHERE board_id = ? AND item_id = ?`,
      x,
      y,
      Date.now(),
      boardId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("updateItemBoardProjection failed:", e);
    return false;
  }
};

export const removeItemProjectionFromBoard = async (boardId, itemId) => {
  try {
    if (!boardId || !itemId) return false;
    await db.runAsync(
      "DELETE FROM board_item_items WHERE board_id = ? AND item_id = ?",
      boardId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("removeItemProjectionFromBoard failed:", e);
    return false;
  }
};

export const removeItemFromBoard = async (itemId) => {
  try {
    await db.runAsync(
      "UPDATE items SET board_x = NULL, board_y = NULL WHERE id = ?",
      itemId,
    );
    return true;
  } catch (e) {
    console.error("removeItemFromBoard failed:", e);
    return false;
  }
};

export const ensureItemBoardPositions = async (categoryId, boardId = null) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCategoryIds = [categoryId, ...descendantIds];
    const placeholders = allCategoryIds.map(() => "?").join(",");
    const items = await db.getAllAsync(
      `SELECT id, category_id FROM items WHERE category_id IN (${placeholders}) AND (board_x IS NULL OR board_y IS NULL OR (board_x = 0 AND board_y = 0)) ORDER BY created_at ASC`,
      ...allCategoryIds,
    );
    if (items.length === 0) return true;

    const CARD_COLS = 3;
    const CARD_GAP_X = 170;
    const CARD_GAP_Y = 200;
    const CARD_PADDING_X = 30;
    const CARD_PADDING_Y = 50;
    const itemsByCategory = {};

    items.forEach((item) => {
      const categoryKey = String(item.category_id);
      if (!itemsByCategory[categoryKey]) itemsByCategory[categoryKey] = [];
      itemsByCategory[categoryKey].push(item);
    });

    for (const [catId, categoryItems] of Object.entries(itemsByCategory)) {
      const group = boardId
        ? await db.getFirstAsync(
            "SELECT id, x, y, width, height FROM board_groups WHERE board_id = ? AND category_id = ?",
            boardId,
            catId,
          )
        : await db.getFirstAsync(
            "SELECT id, x, y, width, height FROM board_groups WHERE category_id = ?",
            catId,
          );
      if (group) {
        const existingCount = await db.getFirstAsync(
          "SELECT COUNT(*) as cnt FROM items WHERE category_id = ? AND board_x IS NOT NULL AND board_y IS NOT NULL",
          catId,
        );
        let offset = existingCount?.cnt || 0;
        for (const item of categoryItems) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            group.x + CARD_PADDING_X + (offset % CARD_COLS) * CARD_GAP_X,
            group.y + CARD_PADDING_Y + Math.floor(offset / CARD_COLS) * CARD_GAP_Y,
            item.id,
          );
          offset++;
        }

        const totalItems = (existingCount?.cnt || 0) + categoryItems.length;
        const neededHeight =
          CARD_PADDING_Y + Math.ceil(totalItems / CARD_COLS) * CARD_GAP_Y + 30;
        if (neededHeight > group.height) {
          await db.runAsync(
            "UPDATE board_groups SET height = ? WHERE id = ?",
            neededHeight,
            group.id,
          );
        }
        continue;
      }

      const existing = await db.getFirstAsync(
        "SELECT MAX(board_y) as maxY FROM items WHERE category_id = ? AND board_x IS NOT NULL",
        catId,
      );
      const startX = 1000;
      const startY = existing?.maxY ? existing.maxY + CARD_GAP_Y : 1400;
      for (let index = 0; index < categoryItems.length; index++) {
        await db.runAsync(
          "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
          startX + (index % CARD_COLS) * CARD_GAP_X,
          startY + Math.floor(index / CARD_COLS) * CARD_GAP_Y,
          categoryItems[index].id,
        );
      }
    }
    return true;
  } catch (e) {
    console.error("ensureItemBoardPositions failed:", e);
    return false;
  }
};

export const ensureSubcategoryGroups = async (boardId, parentCategoryId) => {
  const GROUP_W = 520;
  const GROUP_H = 400;
  const GAP_X = 60;
  const GAP_Y = 60;
  const COLS = 2;
  const START_X = 900;
  const START_Y = 1300;
  const CARD_COLS = 3;
  const CARD_GAP_X = 170;
  const CARD_GAP_Y = 200;
  const CARD_PADDING_X = 30;
  const CARD_PADDING_Y = 50;
  let groupIndex = 0;

  const processCategory = async (categoryId) => {
    const subcategories = await db.getAllAsync(
      "SELECT id, title FROM categories WHERE parent_id = ? ORDER BY display_order ASC",
      categoryId,
    );
    for (const subcategory of subcategories) {
      const groupSlotIndex = groupIndex;
      groupIndex++;
      const existingGroup = await db.getFirstAsync(
        "SELECT id FROM board_groups WHERE board_id = ? AND category_id = ?",
        boardId,
        subcategory.id,
      );
      if (!existingGroup) {
        const col = groupSlotIndex % COLS;
        const row = Math.floor(groupSlotIndex / COLS);
        const groupX = START_X + col * (GROUP_W + GAP_X);
        const groupY = START_Y + row * (GROUP_H + GAP_Y);
        const groupId =
          "sg_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        await db.runAsync(
          "INSERT INTO board_groups (id, board_id, title, x, y, width, height, category_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          groupId,
          boardId,
          subcategory.title,
          groupX,
          groupY,
          GROUP_W,
          GROUP_H,
          subcategory.id,
          Date.now(),
        );

        const items = await db.getAllAsync(
          "SELECT id FROM items WHERE category_id = ? AND deleted_at IS NULL ORDER BY created_at ASC",
          subcategory.id,
        );
        for (let index = 0; index < items.length; index++) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            groupX + CARD_PADDING_X + (index % CARD_COLS) * CARD_GAP_X,
            groupY + CARD_PADDING_Y + Math.floor(index / CARD_COLS) * CARD_GAP_Y,
            items[index].id,
          );
        }

        if (items.length > 0) {
          const neededHeight =
            CARD_PADDING_Y + Math.ceil(items.length / CARD_COLS) * CARD_GAP_Y + 30;
          if (neededHeight > GROUP_H) {
            await db.runAsync(
              "UPDATE board_groups SET height = ? WHERE id = ?",
              neededHeight,
              groupId,
            );
          }
        }
      }

      await processCategory(subcategory.id);
    }
  };

  try {
    await processCategory(parentCategoryId);
  } catch (e) {
    console.error("ensureSubcategoryGroups failed:", e);
  }
};

export const moveItemToCategory = async (itemId, newCategoryId) => {
  try {
    const currentItem = await db.getFirstAsync(
      "SELECT category_id, uncategorized_since FROM items WHERE id = ?",
      itemId,
    );
    const targetCategoryId = normalizeWarehouseCategoryId(newCategoryId);
    const nextUncategorizedSince = resolveUncategorizedSince({
      previousCategoryId: currentItem?.category_id,
      previousUncategorizedSince: currentItem?.uncategorized_since,
      nextCategoryId: targetCategoryId,
    });
    await db.runAsync(
      "UPDATE items SET category_id = ?, uncategorized_since = ?, updated_at = ? WHERE id = ?",
      targetCategoryId,
      nextUncategorizedSince,
      Date.now(),
      itemId,
    );
    return true;
  } catch (e) {
    console.error("moveItemToCategory failed:", e);
    return false;
  }
};
