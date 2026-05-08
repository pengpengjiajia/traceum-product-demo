import { addColumnIfNotExists } from "./addColumnIfNotExists";
import { runOnceMigration } from "./migrationGuards";

const ensureFocusSessionsNullablePlanId = async (db) => {
  await runOnceMigration(db, "20260506_focus_sessions_nullable_plan_id", async () => {
    const columns = await db.getAllAsync("PRAGMA table_info(focus_sessions)");
    const planIdColumn = columns.find((column) => column.name === "plan_id");
    if (!planIdColumn || Number(planIdColumn.notnull) === 0) {
      return;
    }

    await db.execAsync(`
      DROP TABLE IF EXISTS focus_sessions_new;
      CREATE TABLE focus_sessions_new (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT,
        date TEXT NOT NULL,
        duration INTEGER NOT NULL,
        target_duration INTEGER,
        mode TEXT DEFAULT 'stopwatch',
        note TEXT,
        created_at INTEGER
      );
      INSERT INTO focus_sessions_new
        (id, plan_id, date, duration, target_duration, mode, note, created_at)
      SELECT
        id, plan_id, date, duration, target_duration, mode, note, created_at
      FROM focus_sessions;
      DROP TABLE focus_sessions;
      ALTER TABLE focus_sessions_new RENAME TO focus_sessions;
      CREATE INDEX IF NOT EXISTS idx_focus_plan ON focus_sessions(plan_id);
      CREATE INDEX IF NOT EXISTS idx_focus_date ON focus_sessions(plan_id, date);
    `);
  });
};

export const ensureCompatibilityColumns = async (db) => {
  await ensureFocusSessionsNullablePlanId(db);
  await addColumnIfNotExists(db, "thoughts", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT");
  await addColumnIfNotExists(db, "items", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "plans", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "plans", "images", "TEXT");
  await addColumnIfNotExists(db, "plans", "root_thought_id", "TEXT");
  await addColumnIfNotExists(db, "items", "uncategorized_since", "INTEGER");
  await addColumnIfNotExists(db, "items", "detail_template_id", "TEXT");
  await addColumnIfNotExists(db, "links", "source_port", "TEXT");
  await addColumnIfNotExists(db, "links", "target_port", "TEXT");
  await addColumnIfNotExists(db, "board_groups", "category_id", "TEXT");
  await addColumnIfNotExists(db, "board_groups", "stage_id", "TEXT");
  await addColumnIfNotExists(db, "stages", "sort_order", "INTEGER DEFAULT 0");
  await addColumnIfNotExists(db, "stages", "start_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "end_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "images", "TEXT");
};
