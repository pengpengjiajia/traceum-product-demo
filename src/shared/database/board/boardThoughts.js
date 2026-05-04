import { db } from "../core";

const BOARD_THOUGHT_PROJECTION_ORIGIN = "imported";
const BOARD_THOUGHT_PRIVATE_ORIGIN = "private";

const visibleThoughtWhere = `
  t.type = 'thought'
  AND t.deleted_at IS NULL
`;

const importableThoughtWhere = `
  ${visibleThoughtWhere}
  AND NOT EXISTS (
    SELECT 1 FROM thoughts board_parent
    WHERE board_parent.id = t.parent_id
      AND board_parent.type = 'board'
  )
`;

const getBoardThoughtIdRows = async (boardId) =>
  await db.getAllAsync(
    `
      SELECT id FROM thoughts
       WHERE parent_id = ?
         AND type = 'thought'
         AND deleted_at IS NULL
      UNION
      SELECT projection.thought_id AS id
        FROM board_thought_items projection
        JOIN thoughts t ON t.id = projection.thought_id
       WHERE projection.board_id = ?
         AND t.type = 'thought'
         AND t.deleted_at IS NULL
    `,
    boardId,
    boardId,
  );

const collectDescendantCategoryIdsForLinks = async (parentId) => {
  const children = await db.getAllAsync(
    "SELECT id FROM categories WHERE parent_id = ?",
    parentId,
  );
  let ids = children.map((child) => child.id);
  for (const childId of [...ids]) {
    const grandchildren = await collectDescendantCategoryIdsForLinks(childId);
    ids = ids.concat(grandchildren);
  }
  return ids;
};

const getVisibleWarehouseBoardItemRows = async (boardId, categoryId = null) => {
  const effectiveCategoryId =
    categoryId ||
    (
      await db.getFirstAsync(
        "SELECT id FROM categories WHERE board_id = ?",
        boardId,
      )
    )?.id ||
    null;

  if (effectiveCategoryId === "__uncategorized__" || boardId === "__uncategorized_board__") {
    return await db.getAllAsync(
      `SELECT i.id
         FROM items i
         LEFT JOIN categories c ON i.category_id = c.id
        WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
          AND i.parent_id IS NULL
          AND (i.status IS NULL OR i.status != '告别')
          AND i.deleted_at IS NULL
          AND i.board_x IS NOT NULL
          AND i.board_y IS NOT NULL`,
    );
  }

  if (!effectiveCategoryId) {
    return [];
  }

  const descendantIds = await collectDescendantCategoryIdsForLinks(effectiveCategoryId);
  const allCategoryIds = [effectiveCategoryId, ...descendantIds];
  const placeholders = allCategoryIds.map(() => "?").join(",");
  return await db.getAllAsync(
    `SELECT id
       FROM items
      WHERE category_id IN (${placeholders})
        AND deleted_at IS NULL
        AND board_x IS NOT NULL
        AND board_y IS NOT NULL`,
    ...allCategoryIds,
  );
};

export const ensureBoardPositions = async (pileId) => {
  try {
    const children = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'thought' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
      pileId,
    );
    if (children.length === 0) return true;

    const existing = await db.getFirstAsync(
      "SELECT MAX(board_y) as maxY FROM thoughts WHERE parent_id = ? AND type = 'thought' AND board_x IS NOT NULL",
      pileId,
    );
    const cols = 3;
    const spacingX = 200;
    const spacingY = 180;
    const startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1000;

    for (let index = 0; index < children.length; index++) {
      await db.runAsync(
        "UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?",
        startX + (index % cols) * spacingX,
        startY + Math.floor(index / cols) * spacingY,
        children[index].id,
      );
    }
    return true;
  } catch (e) {
    console.error("ensureBoardPositions failed:", e);
    return false;
  }
};

export const updateBoardPosition = async (thoughtId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?",
      x,
      y,
      thoughtId,
    );
    return true;
  } catch (e) {
    console.error("updateBoardPosition failed:", e);
    return false;
  }
};

export const getBoardLinks = async (boardId, categoryId = null) => {
  try {
    const thoughts = await getBoardThoughtIdRows(boardId);
    const items = await getVisibleWarehouseBoardItemRows(boardId, categoryId);
    const plans = await db.getAllAsync(
      "SELECT id FROM plans WHERE board_parent_id = ?",
      boardId,
    );
    const groups = await db.getAllAsync(
      "SELECT id FROM board_groups WHERE board_id = ?",
      boardId,
    );

    const boardCardIds = [];
    thoughts.forEach((thought) => boardCardIds.push(String(thought.id)));
    items.forEach((item) => boardCardIds.push(`entity_${item.id}`));
    plans.forEach((plan) => boardCardIds.push(`plan_${plan.id}`));
    groups.forEach((group) => boardCardIds.push(`group_${group.id}`));
    if (boardCardIds.length === 0) return [];

    const placeholders = boardCardIds.map(() => "?").join(",");
    return await db.getAllAsync(
      `SELECT id, source_id, source_type, target_id, target_type, link_origin, label, source_port, target_port
       FROM links
       WHERE link_origin = 'whiteboard'
         AND source_id IN (${placeholders})
         AND target_id IN (${placeholders})`,
      ...boardCardIds,
      ...boardCardIds,
    );
  } catch (e) {
    console.error("getBoardLinks failed:", e);
    return [];
  }
};

export const getBoardChildren = async (boardId) => {
  try {
    const privateCards = await db.getAllAsync(
      `
        SELECT t.*,
               '${BOARD_THOUGHT_PRIVATE_ORIGIN}' AS board_item_origin,
               0 AS is_board_projection,
               t.created_at AS board_item_created_at
          FROM thoughts t
         WHERE t.parent_id = ?
           AND t.type = 'thought'
           AND t.deleted_at IS NULL
      `,
      boardId,
    );
    const importedCards = await db.getAllAsync(
      `
        SELECT t.*,
               projection.x AS board_x,
               projection.y AS board_y,
               projection.board_group_id AS board_group_id,
               projection.created_at AS board_item_created_at,
               projection.updated_at AS board_projection_updated_at,
               '${BOARD_THOUGHT_PROJECTION_ORIGIN}' AS board_item_origin,
               1 AS is_board_projection
          FROM board_thought_items projection
          JOIN thoughts t ON t.id = projection.thought_id
         WHERE projection.board_id = ?
           AND ${visibleThoughtWhere}
      `,
      boardId,
    );

    return [...privateCards, ...importedCards].sort((a, b) => {
      const aCreatedAt = a.board_item_created_at || a.created_at || 0;
      const bCreatedAt = b.board_item_created_at || b.created_at || 0;
      return aCreatedAt - bCreatedAt;
    });
  } catch (e) {
    console.error("getBoardChildren failed:", e);
    return [];
  }
};

export const importCardToBoard = async (cardId, boardId, x, y) => {
  try {
    const sourceCard = await db.getFirstAsync(
      `SELECT t.id FROM thoughts t WHERE t.id = ? AND ${importableThoughtWhere}`,
      cardId,
    );
    if (!sourceCard) return false;

    const now = Date.now();
    await db.runAsync(
      `
        INSERT INTO board_thought_items
          (board_id, thought_id, x, y, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(board_id, thought_id) DO UPDATE SET
          x = excluded.x,
          y = excluded.y,
          updated_at = excluded.updated_at
      `,
      boardId,
      cardId,
      x,
      y,
      now,
      now,
    );
    return true;
  } catch (e) {
    console.error("importCardToBoard failed:", e);
    return false;
  }
};

export const updateThoughtBoardProjection = async (boardId, thoughtId, x, y) => {
  try {
    if (!boardId || !thoughtId) return false;
    await db.runAsync(
      `
        UPDATE board_thought_items
           SET x = ?, y = ?, updated_at = ?
         WHERE board_id = ? AND thought_id = ?
      `,
      x,
      y,
      Date.now(),
      boardId,
      thoughtId,
    );
    return true;
  } catch (e) {
    console.error("updateThoughtBoardProjection failed:", e);
    return false;
  }
};

export const removeThoughtFromBoard = async (boardId, thoughtId) => {
  try {
    if (!boardId || !thoughtId) return false;
    await db.runAsync(
      "DELETE FROM board_thought_items WHERE board_id = ? AND thought_id = ?",
      boardId,
      thoughtId,
    );
    return true;
  } catch (e) {
    console.error("removeThoughtFromBoard failed:", e);
    return false;
  }
};

export const updateThoughtProjectionGroup = async (boardId, thoughtId, groupId) => {
  try {
    if (!boardId || !thoughtId) return false;
    await db.runAsync(
      `
        UPDATE board_thought_items
           SET board_group_id = ?, updated_at = ?
         WHERE board_id = ? AND thought_id = ?
      `,
      groupId,
      Date.now(),
      boardId,
      thoughtId,
    );
    return true;
  } catch (e) {
    console.error("updateThoughtProjectionGroup failed:", e);
    return false;
  }
};
