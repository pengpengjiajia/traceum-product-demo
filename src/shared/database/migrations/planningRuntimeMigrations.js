export const ensureDefaultGoalStages = async (db) => {
  const goals = await db.getAllAsync('SELECT * FROM plans WHERE type = "goal"');
  for (const goal of goals) {
    const stagesCount = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM stages WHERE plan_id = ?",
      goal.id,
    );
    if (stagesCount.count === 0) {
      const stageId =
        "stage_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const now = Date.now();
      await db.runAsync(
        "INSERT INTO stages (id, plan_id, title, description, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        stageId,
        goal.id,
        "第一阶段：启程",
        goal.content || "",
        "active",
        0,
        now,
      );
      await db.runAsync(
        'UPDATE plans SET stage_id = ? WHERE parent_id = ? AND type = "project"',
        stageId,
        goal.id,
      );
    }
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
