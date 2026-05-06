import { runOnceMigration } from "./migrationGuards";

export const ensureDefaultGoalStages = async (db) => {
  const goals = await db.getAllAsync('SELECT * FROM plans WHERE type = "goal"');
  for (const goal of goals) {
    const stages = await db.getAllAsync(
      "SELECT id, status FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
      goal.id,
    );
    const activeStages = stages.filter((stage) => stage.status === "active");
    const openStages = stages.filter(
      (stage) => !["completed", "done", "farewell", "future"].includes(stage.status),
    );
    let primaryStageId =
      activeStages[activeStages.length - 1]?.id ||
      openStages[openStages.length - 1]?.id ||
      null;

    if (!primaryStageId) {
      primaryStageId =
        "stage_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const now = Date.now();
      await db.runAsync(
        "INSERT INTO stages (id, plan_id, title, description, status, sort_order, start_date, end_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        primaryStageId,
        goal.id,
        "默认阶段",
        goal.content || "",
        "active",
        0,
        goal.start_date || null,
        goal.end_date || null,
        now,
      );
    }

    await db.runAsync("UPDATE stages SET status = 'active' WHERE id = ?", primaryStageId);
    await db.runAsync(
      "UPDATE stages SET status = 'future' WHERE plan_id = ? AND id != ? AND status = 'active'",
      goal.id,
      primaryStageId,
    );

    await db.runAsync(
      `UPDATE plans
          SET stage_id = ?, updated_at = ?
        WHERE parent_id = ?
          AND type = "project"
          AND deleted_at IS NULL
          AND (
            stage_id IS NULL
            OR stage_id = ''
            OR stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)
          )`,
      primaryStageId,
      Date.now(),
      goal.id,
      goal.id,
    );
  }
};

export const clearLegacyHabitUnitTemplates = async (db) => {
  try {
    await runOnceMigration(db, "clear_legacy_habit_unit_templates_v1", async () => {
      await db.runAsync(
        `UPDATE plans
            SET unit_template = NULL,
                updated_at = ?
          WHERE type = 'habit'
            AND unit_template IS NOT NULL
            AND TRIM(unit_template) != ''`,
        Date.now(),
      );
    });
  } catch (error) {
    console.warn("Clear legacy habit unit template migration:", error);
  }
};

export const migratePlanLinkTypes = async (db) => {
  try {
    const planLinks = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM links WHERE target_type = 'plan'",
    );
    if (planLinks && planLinks.count > 0) {
      await db.runAsync(`
        UPDATE links SET target_type = (
          SELECT p.type FROM plans p WHERE p.id = links.target_id
        ) WHERE target_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.target_id)
      `);
    }

    const planSourceLinks = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM links WHERE source_type = 'plan'",
    );
    if (planSourceLinks && planSourceLinks.count > 0) {
      await db.runAsync(`
        UPDATE links SET source_type = (
          SELECT p.type FROM plans p WHERE p.id = links.source_id
        ) WHERE source_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.source_id)
      `);
    }
  } catch (error) {
    console.warn("Link type migration:", error);
  }
};

export const migratePlanningProjection = async (db, planningBoardId) => {
  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
       SELECT ?, p.id, p.board_x, p.board_y,
              COALESCE(p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
              COALESCE(p.updated_at, p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
         FROM plans p
        WHERE (p.board_parent_id IS NULL OR p.board_parent_id = '')
          AND p.type IN ('goal', 'project')
          AND p.board_x IS NOT NULL
          AND p.board_y IS NOT NULL
          AND p.deleted_at IS NULL`,
      planningBoardId,
    );
  } catch (error) {
    console.warn("planning projection migration:", error);
  }
};
