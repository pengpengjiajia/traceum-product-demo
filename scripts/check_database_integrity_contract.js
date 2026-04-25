const vm = require("vm");

const {
  applyCurrentSchema,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryFirst,
  readSource,
  removeTempDb,
  sqlLiteral,
} = require("./lib/sqliteRuntimeHarness");

const failures = [];

const bindSql = (sql, params) => {
  let index = 0;
  return sql.replace(/\?/g, () => sqlLiteral(params[index++]));
};

const createDbAdapter = (dbPath) => ({
  getAllAsync: async (sql, ...params) =>
    require("./lib/sqliteRuntimeHarness").queryRows(dbPath, bindSql(sql, params)),
  runAsync: async (sql, ...params) => {
    execSql(dbPath, bindSql(sql, params));
  },
});

const loadPlanTreeModule = () => {
  const source = readSource("src/shared/database/plans/planTree.js");
  const transformed = `${source.replace(/export const (\w+) =/g, "const $1 =")}
module.exports = {
  collectPlanDescendantIds,
  collectPlanTreeIds,
  softDeletePlanTree,
  restorePlanTree,
  hardDeletePlanTree,
};`;
  const sandbox = { module: { exports: {} }, exports: {} };
  vm.runInNewContext(transformed, sandbox, {
    filename: "src/shared/database/plans/planTree.js",
  });
  return sandbox.module.exports;
};

const count = (dbPath, sql) => queryFirst(dbPath, sql)?.count || 0;

const assertCount = (dbPath, label, sql, expected) => {
  const actual = count(dbPath, sql);
  if (actual !== expected) {
    failures.push(`${label}: expected ${expected}, received ${actual}`);
  }
};

const seedPlanTreeFixture = (dbPath) => {
  execSql(
    dbPath,
    `
    INSERT INTO plans (id, type, title, status, parent_id, stage_id, created_at, deleted_at)
    VALUES
      ('goal_tree', 'goal', '目标', 'todo', NULL, NULL, 1, NULL),
      ('project_tree', 'project', '项目', 'todo', 'goal_tree', 'stage_tree', 2, NULL),
      ('habit_tree', 'habit', '行动', 'todo', 'project_tree', NULL, 3, NULL),
      ('habit_leaf', 'habit', '深层行动', 'todo', 'habit_tree', NULL, 4, NULL),
      ('unrelated_plan', 'habit', '保留行动', 'todo', NULL, NULL, 5, NULL);

    INSERT INTO stages (id, plan_id, title, status, sort_order, created_at)
    VALUES ('stage_tree', 'goal_tree', '阶段', 'active', 0, 10);

    INSERT INTO board_groups (id, board_id, title, x, y, stage_id, created_at)
    VALUES ('group_stage_tree', '__planning_board__', '阶段组', 0, 0, 'stage_tree', 10);

    INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    VALUES
      ('__planning_board__', 'goal_tree', 1, 1, 10, 10),
      ('__planning_board__', 'project_tree', 2, 2, 10, 10),
      ('__planning_board__', 'unrelated_plan', 9, 9, 10, 10);

    INSERT INTO habit_logs (id, plan_id, date, created_at)
    VALUES ('habit_log_tree', 'habit_tree', '2026-04-25', 10);

    INSERT INTO plan_logs (id, plan_id, content, date, created_at)
    VALUES ('plan_log_tree', 'project_tree', 'log', '2026-04-25', 10);

    INSERT INTO focus_sessions (id, plan_id, date, duration, created_at)
    VALUES ('focus_tree', 'habit_tree', '2026-04-25', 30, 10);

    INSERT INTO habit_items (id, habit_id, item_id, created_at)
    VALUES ('habit_item_tree', 'habit_tree', 'item_tree', 10);

    INSERT INTO goal_milestones (id, plan_id, title, created_at)
    VALUES ('milestone_tree', 'project_tree', '里程碑', 10);

    INSERT INTO item_logs (id, item_id, related_id, action_type, date, created_at)
    VALUES ('item_log_tree', 'item_tree', 'habit_tree', 'action_checkin', '2026-04-25', 10);

    INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
    VALUES
      ('link_prefixed_tree', 'plan_goal_tree', 'plan', 'plan_project_tree', 'plan', 'auto_goal_project', 10),
      ('link_raw_tree', 'habit_tree', 'plan', 'item_tree', 'item', 'manual', 10),
      ('link_stage_tree', 'stage_tree', 'stage', 'plan_project_tree', 'plan', 'manual', 10),
      ('link_unrelated', 'plan_unrelated_plan', 'plan', 'item_other', 'item', 'manual', 10);
    `,
  );
};

const runRuntimeChecks = async () => {
  const { softDeletePlanTree, restorePlanTree, hardDeletePlanTree } = loadPlanTreeModule();
  const temp = createTempDb("app-db-integrity");
  try {
    applyCurrentSchema(temp.dbPath);
    seedPlanTreeFixture(temp.dbPath);
    const db = createDbAdapter(temp.dbPath);

    await softDeletePlanTree(db, "goal_tree", 12345);
    assertCount(
      temp.dbPath,
      "soft delete cascades through the full plan tree",
      "SELECT COUNT(*) AS count FROM plans WHERE id IN ('goal_tree', 'project_tree', 'habit_tree', 'habit_leaf') AND deleted_at = 12345",
      4,
    );

    await restorePlanTree(db, "goal_tree");
    assertCount(
      temp.dbPath,
      "restore cascades through the full plan tree",
      "SELECT COUNT(*) AS count FROM plans WHERE id IN ('goal_tree', 'project_tree', 'habit_tree', 'habit_leaf') AND deleted_at IS NULL",
      4,
    );

    await softDeletePlanTree(db, "goal_tree", 12345);
    await hardDeletePlanTree(db, "goal_tree");

    const planIds = "'goal_tree', 'project_tree', 'habit_tree', 'habit_leaf'";
    assertCount(temp.dbPath, "hard delete removes plan tree", `SELECT COUNT(*) AS count FROM plans WHERE id IN (${planIds})`, 0);
    assertCount(temp.dbPath, "hard delete keeps unrelated plan", "SELECT COUNT(*) AS count FROM plans WHERE id = 'unrelated_plan'", 1);
    assertCount(temp.dbPath, "hard delete removes habit logs", "SELECT COUNT(*) AS count FROM habit_logs WHERE id = 'habit_log_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes plan logs", "SELECT COUNT(*) AS count FROM plan_logs WHERE id = 'plan_log_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes focus sessions", "SELECT COUNT(*) AS count FROM focus_sessions WHERE id = 'focus_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes habit item links", "SELECT COUNT(*) AS count FROM habit_items WHERE id = 'habit_item_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes milestones", "SELECT COUNT(*) AS count FROM goal_milestones WHERE id = 'milestone_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes related item logs", "SELECT COUNT(*) AS count FROM item_logs WHERE id = 'item_log_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes stage rows", "SELECT COUNT(*) AS count FROM stages WHERE id = 'stage_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes stage groups", "SELECT COUNT(*) AS count FROM board_groups WHERE id = 'group_stage_tree'", 0);
    assertCount(temp.dbPath, "hard delete removes projection rows for deleted plans", "SELECT COUNT(*) AS count FROM planning_board_items WHERE plan_id IN ('goal_tree', 'project_tree', 'habit_tree')", 0);
    assertCount(temp.dbPath, "hard delete keeps unrelated projection rows", "SELECT COUNT(*) AS count FROM planning_board_items WHERE plan_id = 'unrelated_plan'", 1);
    assertCount(temp.dbPath, "hard delete removes raw/prefixed/stage links", "SELECT COUNT(*) AS count FROM links WHERE id IN ('link_prefixed_tree', 'link_raw_tree', 'link_stage_tree')", 0);
    assertCount(temp.dbPath, "hard delete keeps unrelated links", "SELECT COUNT(*) AS count FROM links WHERE id = 'link_unrelated'", 1);
  } finally {
    removeTempDb(temp.dir);
  }
};

const runStaticContractChecks = () => {
  const planCrudSource = readSource("src/shared/database/plans/planCrud.js");
  const projectsSource = readSource("src/shared/database/plans/projects.ts");
  const recycleSource = readSource("src/shared/database/recycleBin.js");
  const cleanupSource = readSource("src/shared/database/maintenance/runRecycleCleanup.js");

  [
    [planCrudSource, "softDeletePlanTree", "deletePlan must use recursive soft delete"],
    [projectsSource, "softDeletePlanTree", "deleteProject must use recursive soft delete"],
    [recycleSource, "restorePlanTree", "recycle restore must restore the full plan tree"],
    [recycleSource, "hardDeletePlanTree", "recycle permanent delete must hard delete the full plan tree"],
    [cleanupSource, "hardDeletePlanTree", "automatic recycle cleanup must hard delete the full plan tree"],
  ].forEach(([source, snippet, label]) => {
    if (!source.includes(snippet)) failures.push(label);
  });
};

(async () => {
  try {
    ensureSqliteBinary();
    runStaticContractChecks();
    await runRuntimeChecks();
  } catch (error) {
    failures.push(error.message);
  }

  if (failures.length > 0) {
    console.error("Database integrity contract audit failed.");
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(
    "Database integrity contract OK: plan tree soft delete, restore, hard delete, and dependent cleanup are recursive.",
  );
})();
