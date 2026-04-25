import { db } from "../core";

export const createBoardNote = async (boardId, text, x, y, color = "yellow") => {
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 4);
    await db.runAsync(
      "INSERT INTO board_notes (id, board_id, text, x, y, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      boardId,
      text,
      x,
      y,
      color,
      Date.now(),
    );
    return id;
  } catch (e) {
    console.error("createBoardNote failed:", e);
    return null;
  }
};

export const getBoardNotes = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM board_notes WHERE board_id = ? ORDER BY created_at ASC",
      boardId,
    );
  } catch (e) {
    console.error("getBoardNotes failed:", e);
    return [];
  }
};

export const updateBoardNote = async (noteId, text, x, y) => {
  try {
    if (text === null || text === undefined) {
      await db.runAsync("UPDATE board_notes SET x = ?, y = ? WHERE id = ?", x, y, noteId);
    } else {
      await db.runAsync(
        "UPDATE board_notes SET text = ?, x = ?, y = ? WHERE id = ?",
        text,
        x,
        y,
        noteId,
      );
    }
    return true;
  } catch (e) {
    console.error("updateBoardNote failed:", e);
    return false;
  }
};

export const deleteBoardNote = async (noteId) => {
  try {
    await db.runAsync("DELETE FROM board_notes WHERE id = ?", noteId);
    return true;
  } catch (e) {
    console.error("deleteBoardNote failed:", e);
    return false;
  }
};
