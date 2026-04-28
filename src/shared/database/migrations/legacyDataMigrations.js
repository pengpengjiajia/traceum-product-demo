import { runOnceMigration } from "./migrationGuards";

export const runEarlyLegacyDataMigrations = async (db) => {
  try {
    await runOnceMigration(db, "20260427_drop_tag_weights", async () => {
      await db.runAsync("DROP TABLE IF EXISTS tag_weights");
    });
  } catch (error) {
    console.warn("drop tag weights:", error);
  }

  try {
    await runOnceMigration(db, "20260425_backfill_thought_tag_labels", async () => {
      const rows = await db.getAllAsync(
        "SELECT id, color FROM thoughts WHERE tag_label IS NULL AND color LIKE 'custom|%|%'",
      );
      for (const row of rows) {
        const parts = String(row.color || "").split("|");
        const tagLabel = parts.slice(2).join("|").trim();
        if (tagLabel) {
          await db.runAsync("UPDATE thoughts SET tag_label = ? WHERE id = ?", tagLabel, row.id);
        }
      }
    });
  } catch (error) {
    console.warn("backfill thought tag labels:", error);
  }

  try {
    const diaryCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM diaries");
    if (diaryCount && diaryCount.count > 0) {
      const allDiaries = await db.getAllAsync("SELECT * FROM diaries");
      for (const diary of allDiaries) {
        const existing = await db.getFirstAsync(
          "SELECT id FROM thoughts WHERE id = ?",
          diary.id,
        );
        if (!existing) {
          await db.runAsync(
            "INSERT INTO thoughts (id, title, content, date, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            diary.id,
            diary.title,
            diary.content,
            diary.date,
            diary.images,
            diary.created_at,
            diary.created_at,
          );
        }
      }
      await db.runAsync(
        'UPDATE links SET source_type = "thought" WHERE source_type = "diary"',
      );
      await db.runAsync(
        'UPDATE links SET target_type = "thought" WHERE target_type = "diary"',
      );
      await db.runAsync("DELETE FROM diaries");
    }
  } catch (error) {
    console.warn("Diary migration:", error);
  }
};

export const pruneLegacyItemCheckinLogs = async (db) => {
  await runOnceMigration(
    db,
    "20260425_prune_legacy_item_checkin_logs",
    async () => {
      await db.runAsync(
        "DELETE FROM item_logs WHERE action_type IN ('use', 'action_checkin')",
      );
    },
  );
};

export const rebuildLegacyLinksTable = async (db) => {
  try {
    const tableInfo = await db.getFirstAsync(
      "SELECT sql FROM sqlite_master WHERE type='table' AND name='links'",
    );
    const desiredUnique =
      "UNIQUE(source_id, source_type, target_id, target_type, link_origin)";
    const normalizedSql = String(tableInfo?.sql || "").replace(/\s+/g, " ");
    if (!tableInfo?.sql || normalizedSql.includes(desiredUnique)) {
      return;
    }

    const columnRows = await db.getAllAsync("PRAGMA table_info(links)");
    const columns = new Set(columnRows.map((row) => row.name));
    const selectColumn = (name, fallback) => (columns.has(name) ? name : fallback);
    const coalesceColumn = (name, fallback) =>
      columns.has(name) ? `COALESCE(${name}, ${fallback})` : fallback;

    await db.execAsync(`
      DROP TABLE IF EXISTS links_new;
      CREATE TABLE IF NOT EXISTS links_new (
        id TEXT PRIMARY KEY NOT NULL,
        source_id TEXT NOT NULL,
        source_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        target_type TEXT NOT NULL,
        link_origin TEXT NOT NULL DEFAULT 'unknown',
        label TEXT,
        source_port TEXT,
        target_port TEXT,
        created_at INTEGER,
        UNIQUE(source_id, source_type, target_id, target_type, link_origin)
      );
      INSERT OR IGNORE INTO links_new
        (id, source_id, source_type, target_id, target_type, link_origin, label, source_port, target_port, created_at)
      SELECT
        ${coalesceColumn("id", "hex(randomblob(16))")},
        ${selectColumn("source_id", "''")},
        ${coalesceColumn("source_type", "'thought'")},
        ${selectColumn("target_id", "''")},
        ${coalesceColumn("target_type", "'thought'")},
        ${coalesceColumn("link_origin", "'mention'")},
        ${selectColumn("label", "NULL")},
        ${selectColumn("source_port", "NULL")},
        ${selectColumn("target_port", "NULL")},
        ${selectColumn("created_at", "NULL")}
      FROM links
      WHERE ${selectColumn("source_id", "''")} IS NOT NULL
        AND ${selectColumn("target_id", "''")} IS NOT NULL;
      DROP TABLE links;
      ALTER TABLE links_new RENAME TO links;
      CREATE INDEX IF NOT EXISTS idx_links_source ON links(source_id);
      CREATE INDEX IF NOT EXISTS idx_links_target ON links(target_id);
      CREATE INDEX IF NOT EXISTS idx_links_source_type ON links(source_id, source_type);
      CREATE INDEX IF NOT EXISTS idx_links_target_type ON links(target_id, target_type);
      CREATE INDEX IF NOT EXISTS idx_links_target_origin ON links(target_id, link_origin);
      CREATE INDEX IF NOT EXISTS idx_links_origin ON links(link_origin);
    `);
  } catch (error) {
    console.warn("Links UNIQUE migration:", error);
  }
};

export const cleanupLegacyLinks = async (db) => {
  try {
    await db.runAsync(
      "UPDATE links SET target_type = 'item', link_origin = 'manual' WHERE target_type = 'item_manual'",
    );
    await db.runAsync(`
      UPDATE links SET link_origin = 'upgrade'
      WHERE source_type IN ('plan', 'habit', 'project', 'goal')
        AND target_type IN ('plan', 'habit', 'project', 'goal')
        AND link_origin = 'mention'
    `);
  } catch (error) {
    console.warn("Links data cleanup:", error);
  }
};

export const normalizeLegacyBookletThoughts = async (db) => {
  try {
    await db.runAsync("UPDATE thoughts SET type = 'pile' WHERE type = 'booklet'");
  } catch (error) {
    console.warn("normalize legacy booklet thoughts:", error);
  }
};

export const repairThoughtParentReferences = async (db) => {
  try {
    await db.runAsync(`
      UPDATE thoughts SET parent_id = NULL
      WHERE parent_id IS NOT NULL AND parent_id != '' AND type = 'thought'
        AND parent_id NOT IN (SELECT id FROM thoughts)
        AND parent_id NOT IN (SELECT id FROM categories)
    `);
  } catch (error) {
    console.warn("revertOrphanedThoughts:", error);
  }
};

export const purgeLegacyDirtyRows = async (db) => {
  try {
    await runOnceMigration(db, "20260425_purge_legacy_dirty_rows", async () => {
      const invalidCond =
        "TRIM(IFNULL(title, '')) = '' OR title = '无题' OR title = '.'";
      const invalidCatCond = `(${invalidCond}) AND id != 'cat_thought_uncategorized' AND id != 'cat_thought_diary'`;
      await db.runAsync(
        `UPDATE thoughts SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(
        `UPDATE items SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(
        `UPDATE plans SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(`DELETE FROM categories WHERE ${invalidCatCond}`);
      await db.runAsync(`DELETE FROM stages WHERE ${invalidCond}`);
    });
  } catch (error) {
    console.warn("purgeLegacyDirtyData:", error);
  }
};
