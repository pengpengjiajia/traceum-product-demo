import { db } from "../core";

export const createBoardGroup = async (boardId, title, x, y, width, height) => {
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 4);
    await db.runAsync(
      "INSERT INTO board_groups (id, board_id, title, x, y, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      boardId,
      title,
      x,
      y,
      width,
      height,
      Date.now(),
    );
    return id;
  } catch (e) {
    console.error("createBoardGroup failed:", e);
    return null;
  }
};

export const deleteBoardGroup = async (groupId) => {
  try {
    const groupNodeId = `group_${groupId}`;
    await db.runAsync(
      "UPDATE thoughts SET board_group_id = NULL WHERE board_group_id = ?",
      groupId,
    );
    await db.runAsync(
      "UPDATE board_thought_items SET board_group_id = NULL WHERE board_group_id = ?",
      groupId,
    );
    await db.runAsync(
      "UPDATE board_item_items SET board_group_id = NULL WHERE board_group_id = ?",
      groupId,
    );
    await db.runAsync(
      "DELETE FROM links WHERE link_origin = 'whiteboard' AND (source_id = ? OR target_id = ?)",
      groupNodeId,
      groupNodeId,
    );
    await db.runAsync("DELETE FROM board_groups WHERE id = ?", groupId);
    return true;
  } catch (e) {
    console.error("deleteBoardGroup failed:", e);
    return false;
  }
};

export const updateBoardGroupPosition = async (groupId, x, y) => {
  try {
    await db.runAsync("UPDATE board_groups SET x = ?, y = ? WHERE id = ?", x, y, groupId);
    return true;
  } catch (e) {
    console.error("updateBoardGroupPosition failed:", e);
    return false;
  }
};

export const updateBoardGroupSize = async (groupId, width, height) => {
  try {
    await db.runAsync(
      "UPDATE board_groups SET width = ?, height = ? WHERE id = ?",
      width,
      height,
      groupId,
    );
    return true;
  } catch (e) {
    console.error("updateBoardGroupSize failed:", e);
    return false;
  }
};

export const updateBoardGroupTitle = async (groupId, title) => {
  try {
    await db.runAsync("UPDATE board_groups SET title = ? WHERE id = ?", title, groupId);
    return true;
  } catch (e) {
    console.error("updateBoardGroupTitle failed:", e);
    return false;
  }
};

export const getBoardGroups = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM board_groups WHERE board_id = ? ORDER BY created_at ASC",
      boardId,
    );
  } catch (e) {
    console.error("getBoardGroups failed:", e);
    return [];
  }
};

export const assignCardsToGroup = async (cardIds, groupId) => {
  try {
    if (cardIds.length === 0) return true;
    const group = await db.getFirstAsync(
      "SELECT board_id FROM board_groups WHERE id = ?",
      groupId,
    );
    if (!group?.board_id) return false;

    const thoughtIds = cardIds.filter(
      (id) => !String(id).startsWith("entity_") && !String(id).startsWith("plan_"),
    );
    const entityIds = cardIds
      .filter((id) => String(id).startsWith("entity_"))
      .map((id) => String(id).replace("entity_", ""));
    const now = Date.now();
    if (thoughtIds.length > 0) {
      const thoughtPlaceholders = thoughtIds.map(() => "?").join(",");
      await db.runAsync(
        `
          UPDATE thoughts
             SET board_group_id = ?
           WHERE parent_id = ?
             AND id IN (${thoughtPlaceholders})
        `,
        groupId,
        group.board_id,
        ...thoughtIds,
      );
      await db.runAsync(
        `
          UPDATE board_thought_items
             SET board_group_id = ?, updated_at = ?
           WHERE board_id = ?
             AND thought_id IN (${thoughtPlaceholders})
        `,
        groupId,
        now,
        group.board_id,
        ...thoughtIds,
      );
    }
    if (entityIds.length > 0) {
      const entityPlaceholders = entityIds.map(() => "?").join(",");
      await db.runAsync(
        `
          UPDATE board_item_items
             SET board_group_id = ?, updated_at = ?
           WHERE board_id = ?
             AND item_id IN (${entityPlaceholders})
        `,
        groupId,
        now,
        group.board_id,
        ...entityIds,
      );
    }
    return true;
  } catch (e) {
    console.error("assignCardsToGroup failed:", e);
    return false;
  }
};

export const unassignCardFromGroup = async (cardId) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_group_id = NULL WHERE id = ?", cardId);
    return true;
  } catch (e) {
    console.error("unassignCardFromGroup failed:", e);
    return false;
  }
};
