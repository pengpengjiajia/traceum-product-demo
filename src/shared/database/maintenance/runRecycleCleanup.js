import {
  hardDeleteItemTree,
  hardDeleteThoughtTree,
} from "../lifecycleCleanup";
import { hardDeletePlanTree } from "../plans/planTree";

export const runRecycleCleanup = async ({ db, cutoff }) => {
  try {
    const expiredThoughts = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE deleted_at IS NOT NULL AND deleted_at < ?",
      cutoff,
    );

    for (const thought of expiredThoughts) {
      await hardDeleteThoughtTree(db, thought.id);
    }

    const expiredItems = await db.getAllAsync(
      "SELECT id FROM items WHERE deleted_at IS NOT NULL AND deleted_at < ?",
      cutoff,
    );
    for (const item of expiredItems) {
      await hardDeleteItemTree(db, item.id);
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
