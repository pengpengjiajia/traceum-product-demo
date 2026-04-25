import { hardDeletePlanTree } from "../plans/planTree";

export const runRecycleCleanup = async ({ db, cutoff }) => {
  try {
    const expiredThoughts = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE deleted_at IS NOT NULL AND deleted_at < ?",
      cutoff,
    );

    for (const thought of expiredThoughts) {
      await db.runAsync("DELETE FROM board_groups WHERE board_id = ?", thought.id);
      await db.runAsync("DELETE FROM board_notes WHERE board_id = ?", thought.id);
      await db.runAsync(
        "DELETE FROM board_thought_items WHERE board_id = ? OR thought_id = ?",
        thought.id,
        thought.id,
      );
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", thought.id);
      await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", thought.id);
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? OR target_id = ?",
        thought.id,
        thought.id,
      );

      const children = await db.getAllAsync(
        "SELECT id FROM thoughts WHERE parent_id = ?",
        thought.id,
      );
      for (const child of children) {
        await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", child.id);
        await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", child.id);
        await db.runAsync(
          "DELETE FROM links WHERE source_id = ? OR target_id = ?",
          child.id,
          child.id,
        );
        await db.runAsync(
          "DELETE FROM board_thought_items WHERE thought_id = ?",
          child.id,
        );
      }

      await db.runAsync("DELETE FROM thoughts WHERE parent_id = ?", thought.id);
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", thought.id);
    }

    const expiredItems = await db.getAllAsync(
      "SELECT id FROM items WHERE deleted_at IS NOT NULL AND deleted_at < ?",
      cutoff,
    );
    for (const item of expiredItems) {
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? OR target_id = ?",
        item.id,
        item.id,
      );
      await db.runAsync("DELETE FROM habit_items WHERE item_id = ?", item.id);
      await db.runAsync("DELETE FROM item_logs WHERE item_id = ?", item.id);
      await db.runAsync("DELETE FROM items WHERE parent_id = ?", item.id);
      await db.runAsync("DELETE FROM items WHERE id = ?", item.id);
    }

    const expiredPlans = await db.getAllAsync(
      "SELECT id FROM plans WHERE deleted_at IS NOT NULL AND deleted_at < ?",
      cutoff,
    );
    for (const plan of expiredPlans) {
      await hardDeletePlanTree(db, plan.id);
    }
  } catch (error) {
    console.warn("recycleBin autoCleanup:", error);
  }
};
