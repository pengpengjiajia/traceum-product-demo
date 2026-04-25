import { db } from "./core";

interface GoalIdRow {
  id: string;
}

/**
 * 旧目标白板兼容层。
 *
 * 仅用于把历史 goal board_id 反查回 goal，供 WhiteboardScreen
 * 将旧入口重定向到统一规划空间。
 */
export const getGoalIdByBoardId = async (
  boardId: string,
): Promise<string | null> => {
  try {
    const row = (await db.getFirstAsync(
      "SELECT id FROM plans WHERE board_id = ? AND type = 'goal'",
      boardId,
    )) as GoalIdRow | null;
    return row?.id ?? null;
  } catch (e) {
    console.error("getGoalIdByBoardId failed:", e);
    return null;
  }
};
