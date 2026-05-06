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
  getFirstAsync: async (sql, ...params) =>
    require("./lib/sqliteRuntimeHarness").queryFirst(dbPath, bindSql(sql, params)),
  runAsync: async (sql, ...params) => {
    execSql(dbPath, bindSql(sql, params));
  },
  withTransactionAsync: async (callback) => callback(),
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

const loadLifecycleCleanupModule = () => {
  const source = readSource("src/shared/database/lifecycleCleanup.js");
  const transformed = `${source.replace(/export const (\w+) =/g, "const $1 =")}
module.exports = {
  collectThoughtTreeIds,
  collectThoughtTreeWithRootIds,
  collectItemTreeIds,
  collectItemTreeWithRootIds,
  deleteLinksForNodeIds,
  hardDeleteThoughtTree,
  hardDeleteItemTree,
};`;
  const sandbox = { module: { exports: {} }, exports: {} };
  vm.runInNewContext(transformed, sandbox, {
    filename: "src/shared/database/lifecycleCleanup.js",
  });
  return sandbox.module.exports;
};

const loadCategoriesModule = (dbAdapter) => {
  const source = readSource("src/shared/database/categories.js");
  const transformed = `${source
    .replace(/^import .*;\n/gm, "")
    .replace(/export const (\w+) =/g, "const $1 =")}
module.exports = {
  deleteCategory,
  WAREHOUSE_UNCATEGORIZED_ID,
};`;
  const sandbox = {
    module: { exports: {} },
    exports: {},
    console,
    db: dbAdapter,
  };
  vm.runInNewContext(transformed, sandbox, {
    filename: "src/shared/database/categories.js",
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

    INSERT INTO thoughts (id, title, type, board_group_id, created_at)
    VALUES
      ('__planning_board__', '规划空间', 'board', NULL, 1),
      ('thought_stage_group_ref', '阶段组引用', 'thought', 'group_stage_tree', 11);

    INSERT INTO categories (id, title, domain, created_at)
    VALUES ('cat_tree', '分类', 'warehouse', 1);

    INSERT INTO items (id, category_id, title, created_at)
    VALUES
      ('item_tree', 'cat_tree', '实体', 1),
      ('item_other', 'cat_tree', '保留实体', 2);

    INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    VALUES
      ('__planning_board__', 'goal_tree', 1, 1, 10, 10),
      ('__planning_board__', 'project_tree', 2, 2, 10, 10),
      ('__planning_board__', 'unrelated_plan', 9, 9, 10, 10);

    INSERT INTO board_thought_items (board_id, thought_id, x, y, board_group_id, created_at, updated_at)
    VALUES ('__planning_board__', 'thought_stage_group_ref', 3, 3, 'group_stage_tree', 11, 11);

    INSERT INTO board_item_items (board_id, item_id, x, y, board_group_id, created_at, updated_at)
    VALUES ('__planning_board__', 'item_tree', 4, 4, 'group_stage_tree', 11, 11);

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
      ('link_stage_group_tree', 'group_group_stage_tree', 'group', 'plan_project_tree', 'plan', 'whiteboard', 10),
      ('link_unrelated', 'plan_unrelated_plan', 'plan', 'item_other', 'item', 'manual', 10);
    `,
  );
};

const seedLifecycleCleanupFixture = (dbPath) => {
  execSql(
    dbPath,
    `
    INSERT INTO categories (id, title, domain, created_at)
    VALUES ('cat_lifecycle', '分类', 'warehouse', 1);

    INSERT INTO items (id, category_id, parent_id, title, created_at)
    VALUES
      ('item_tree_root', 'cat_lifecycle', NULL, '实体', 1),
      ('item_tree_child', 'cat_lifecycle', 'item_tree_root', '子实体', 2),
      ('item_tree_leaf', 'cat_lifecycle', 'item_tree_child', '孙实体', 3),
      ('item_keep', 'cat_lifecycle', NULL, '保留实体', 4);

    INSERT INTO thoughts (id, title, type, parent_id, created_at)
    VALUES
      ('thought_board_root', '白板', 'board', NULL, 1),
      ('thought_tree_child', '白板内想法', 'thought', 'thought_board_root', 2),
      ('thought_tree_leaf', '白板内子想法', 'thought', 'thought_tree_child', 3),
      ('thought_keep', '保留想法', 'thought', NULL, 4),
      ('thought_group_outside', '外部分组引用', 'thought', NULL, 5),
      ('item_projection_board', '实体投影白板', 'board', NULL, 6);

    INSERT INTO plans (id, type, title, status, created_at)
    VALUES ('habit_keep', 'habit', '保留行动', 'todo', 1);

    INSERT INTO board_groups (id, board_id, title, x, y, width, height, created_at)
    VALUES ('group_lifecycle', 'thought_board_root', '分组', 0, 0, 100, 100, 1);

    UPDATE thoughts SET board_group_id = 'group_lifecycle' WHERE id = 'thought_group_outside';

    INSERT INTO board_notes (id, board_id, text, x, y, created_at)
    VALUES ('note_lifecycle', 'thought_board_root', '便签', 0, 0, 1);

    INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    VALUES ('thought_board_root', 'habit_keep', 0, 0, 1, 1);

    INSERT INTO board_thought_items (board_id, thought_id, x, y, board_group_id, created_at, updated_at)
    VALUES ('thought_board_root', 'thought_tree_child', 0, 0, 'group_lifecycle', 1, 1);

    INSERT INTO board_item_items (board_id, item_id, x, y, board_group_id, created_at, updated_at)
    VALUES
      ('thought_board_root', 'item_tree_child', 0, 0, 'group_lifecycle', 1, 1),
      ('item_projection_board', 'item_tree_leaf', 0, 0, NULL, 1, 1);

    INSERT INTO thought_logs (id, thought_id, content, created_at)
    VALUES ('thought_log_lifecycle', 'thought_tree_child', '日志', 1);

    INSERT INTO moment_meta (thought_id, time_point, mood, date)
    VALUES ('thought_tree_child', '12:00', 3, '2026-04-27');

    INSERT INTO habit_items (id, habit_id, item_id, created_at)
    VALUES ('habit_item_lifecycle', 'habit_keep', 'item_tree_child', 1);

    INSERT INTO item_logs (id, item_id, related_id, action_type, date, created_at)
    VALUES ('item_log_lifecycle', 'item_tree_leaf', 'habit_keep', 'use', '2026-04-27', 1);

    INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
    VALUES
      ('link_thought_lifecycle', 'thought_tree_child', 'thought', 'item_keep', 'item', 'manual', 1),
      ('link_group_lifecycle', 'group_group_lifecycle', 'group', 'thought_keep', 'thought', 'whiteboard', 1),
      ('link_entity_lifecycle', 'entity_item_tree_child', 'item', 'thought_keep', 'thought', 'manual', 1),
      ('link_item_lifecycle', 'item_tree_leaf', 'item', 'thought_keep', 'thought', 'manual', 1),
      ('link_keep_lifecycle', 'thought_keep', 'thought', 'item_keep', 'item', 'manual', 1);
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
    assertCount(temp.dbPath, "hard delete clears stage group thought refs", "SELECT COUNT(*) AS count FROM thoughts WHERE id = 'thought_stage_group_ref' AND board_group_id IS NULL", 1);
    assertCount(temp.dbPath, "hard delete clears stage group projection refs", "SELECT COUNT(*) AS count FROM board_thought_items WHERE thought_id = 'thought_stage_group_ref' AND board_group_id IS NULL", 1);
    assertCount(temp.dbPath, "hard delete clears stage group item projection refs", "SELECT COUNT(*) AS count FROM board_item_items WHERE item_id = 'item_tree' AND board_group_id IS NULL", 1);
    assertCount(temp.dbPath, "hard delete removes projection rows for deleted plans", "SELECT COUNT(*) AS count FROM planning_board_items WHERE plan_id IN ('goal_tree', 'project_tree', 'habit_tree')", 0);
    assertCount(temp.dbPath, "hard delete keeps unrelated projection rows", "SELECT COUNT(*) AS count FROM planning_board_items WHERE plan_id = 'unrelated_plan'", 1);
    assertCount(temp.dbPath, "hard delete removes raw/prefixed/stage/group links", "SELECT COUNT(*) AS count FROM links WHERE id IN ('link_prefixed_tree', 'link_raw_tree', 'link_stage_tree', 'link_stage_group_tree')", 0);
    assertCount(temp.dbPath, "hard delete keeps unrelated links", "SELECT COUNT(*) AS count FROM links WHERE id = 'link_unrelated'", 1);
  } finally {
    removeTempDb(temp.dir);
  }
};

const runLifecycleCleanupChecks = async () => {
  const { hardDeleteThoughtTree, hardDeleteItemTree } = loadLifecycleCleanupModule();
  const temp = createTempDb("app-lifecycle-cleanup");
  try {
    applyCurrentSchema(temp.dbPath);
    seedLifecycleCleanupFixture(temp.dbPath);
    const db = createDbAdapter(temp.dbPath);

    await hardDeleteThoughtTree(db, "thought_board_root");
    assertCount(
      temp.dbPath,
      "thought hard delete removes recursive thought tree",
      "SELECT COUNT(*) AS count FROM thoughts WHERE id IN ('thought_board_root', 'thought_tree_child', 'thought_tree_leaf')",
      0,
    );
    assertCount(temp.dbPath, "thought hard delete keeps unrelated thought", "SELECT COUNT(*) AS count FROM thoughts WHERE id = 'thought_keep'", 1);
    assertCount(temp.dbPath, "thought hard delete removes board groups", "SELECT COUNT(*) AS count FROM board_groups WHERE id = 'group_lifecycle'", 0);
    assertCount(temp.dbPath, "thought hard delete clears external board group refs", "SELECT COUNT(*) AS count FROM thoughts WHERE id = 'thought_group_outside' AND board_group_id IS NULL", 1);
    assertCount(temp.dbPath, "thought hard delete removes board notes", "SELECT COUNT(*) AS count FROM board_notes WHERE id = 'note_lifecycle'", 0);
    assertCount(temp.dbPath, "thought hard delete removes board projections", "SELECT COUNT(*) AS count FROM board_thought_items WHERE board_id = 'thought_board_root' OR thought_id = 'thought_tree_child'", 0);
    assertCount(temp.dbPath, "thought hard delete removes item board projections", "SELECT COUNT(*) AS count FROM board_item_items WHERE board_id = 'thought_board_root'", 0);
    assertCount(temp.dbPath, "thought hard delete removes planning board projections", "SELECT COUNT(*) AS count FROM planning_board_items WHERE board_id = 'thought_board_root'", 0);
    assertCount(temp.dbPath, "thought hard delete removes logs", "SELECT COUNT(*) AS count FROM thought_logs WHERE id = 'thought_log_lifecycle'", 0);
    assertCount(temp.dbPath, "thought hard delete removes moment meta", "SELECT COUNT(*) AS count FROM moment_meta WHERE thought_id = 'thought_tree_child'", 0);
    assertCount(temp.dbPath, "thought hard delete removes raw and group links", "SELECT COUNT(*) AS count FROM links WHERE id IN ('link_thought_lifecycle', 'link_group_lifecycle')", 0);
    assertCount(temp.dbPath, "thought hard delete keeps unrelated links", "SELECT COUNT(*) AS count FROM links WHERE id = 'link_keep_lifecycle'", 1);

    await hardDeleteItemTree(db, "item_tree_root");
    assertCount(
      temp.dbPath,
      "item hard delete removes recursive item tree",
      "SELECT COUNT(*) AS count FROM items WHERE id IN ('item_tree_root', 'item_tree_child', 'item_tree_leaf')",
      0,
    );
    assertCount(temp.dbPath, "item hard delete keeps unrelated item", "SELECT COUNT(*) AS count FROM items WHERE id = 'item_keep'", 1);
    assertCount(temp.dbPath, "item hard delete removes habit item links", "SELECT COUNT(*) AS count FROM habit_items WHERE id = 'habit_item_lifecycle'", 0);
    assertCount(temp.dbPath, "item hard delete removes item logs", "SELECT COUNT(*) AS count FROM item_logs WHERE id = 'item_log_lifecycle'", 0);
    assertCount(temp.dbPath, "item hard delete removes item board projections", "SELECT COUNT(*) AS count FROM board_item_items WHERE item_id IN ('item_tree_root', 'item_tree_child', 'item_tree_leaf')", 0);
    assertCount(temp.dbPath, "item hard delete removes raw and prefixed entity links", "SELECT COUNT(*) AS count FROM links WHERE id IN ('link_entity_lifecycle', 'link_item_lifecycle')", 0);
  } finally {
    removeTempDb(temp.dir);
  }
};

const runCategoryDeleteChecks = async () => {
  const temp = createTempDb("app-category-delete-recycle");
  try {
    applyCurrentSchema(temp.dbPath);
    execSql(
      temp.dbPath,
      `
      INSERT INTO categories (id, title, parent_id, domain, display_order, created_at)
      VALUES
        ('cat_warehouse_uncategorized', '未分类', NULL, 'warehouse', -1, 1),
        ('cat_delete_root', '地点', NULL, 'warehouse', 0, 1),
        ('cat_delete_child', '曾经', 'cat_delete_root', 'warehouse', 1, 1),
        ('cat_keep', '保留', NULL, 'warehouse', 2, 1);

      INSERT INTO items (id, category_id, parent_id, title, created_at, updated_at, deleted_at)
      VALUES
        ('item_delete_root', 'cat_delete_child', NULL, '厦门', 10, 10, NULL),
        ('item_delete_child', NULL, 'item_delete_root', '厦门子实体', 11, 11, NULL),
        ('item_already_deleted', 'cat_delete_child', NULL, '旧删除实体', 12, 12, 777),
        ('item_keep', 'cat_keep', NULL, '保留实体', 13, 13, NULL);

      INSERT INTO thoughts (id, title, type, status, created_at)
      VALUES ('board_category_delete', '分类白板', 'board', 'active', 1);

      INSERT INTO board_groups (id, board_id, title, x, y, width, height, category_id, created_at)
      VALUES ('group_category_delete', 'board_category_delete', '地点组', 0, 0, 100, 100, 'cat_delete_child', 1);
      `,
    );

    const db = createDbAdapter(temp.dbPath);
    const { deleteCategory, WAREHOUSE_UNCATEGORIZED_ID } = loadCategoriesModule(db);
    await deleteCategory("cat_delete_root");

    assertCount(
      temp.dbPath,
      "warehouse category delete removes title tree",
      "SELECT COUNT(*) AS count FROM categories WHERE id IN ('cat_delete_root', 'cat_delete_child')",
      0,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete soft deletes root item",
      "SELECT COUNT(*) AS count FROM items WHERE id = 'item_delete_root' AND deleted_at IS NOT NULL",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete soft deletes child item",
      "SELECT COUNT(*) AS count FROM items WHERE id = 'item_delete_child' AND deleted_at IS NOT NULL",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete preserves previous recycle timestamp",
      "SELECT COUNT(*) AS count FROM items WHERE id = 'item_already_deleted' AND deleted_at = 777",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete moves roots to uncategorized for restore",
      `SELECT COUNT(*) AS count FROM items WHERE id IN ('item_delete_root', 'item_already_deleted') AND category_id = '${WAREHOUSE_UNCATEGORIZED_ID}'`,
      2,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete keeps stack children categoryless",
      "SELECT COUNT(*) AS count FROM items WHERE id = 'item_delete_child' AND category_id IS NULL AND parent_id = 'item_delete_root'",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete keeps unrelated item active",
      "SELECT COUNT(*) AS count FROM items WHERE id = 'item_keep' AND category_id = 'cat_keep' AND deleted_at IS NULL",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete clears board group category ref",
      "SELECT COUNT(*) AS count FROM board_groups WHERE id = 'group_category_delete' AND category_id IS NULL",
      1,
    );
    assertCount(
      temp.dbPath,
      "warehouse category delete leaves no item category hard orphan",
      `SELECT COUNT(*) AS count
         FROM items i
        WHERE i.category_id IS NOT NULL
          AND i.category_id != ''
          AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = i.category_id)`,
      0,
    );
  } finally {
    removeTempDb(temp.dir);
  }
};

const runStaticContractChecks = () => {
  const planCrudSource = readSource("src/shared/database/plans/planCrud.js");
  const projectsSource = readSource("src/shared/database/plans/projects.ts");
  const recycleSource = readSource("src/shared/database/recycleBin.js");
  const cleanupSource = readSource("src/shared/database/maintenance/runRecycleCleanup.js");
  const categorySource = readSource("src/shared/database/categories.js");
  const graphNodesSource = readSource("src/shared/database/graphNodes.ts");

  [
    [planCrudSource, "softDeletePlanTree", "deletePlan must use recursive soft delete"],
    [projectsSource, "softDeletePlanTree", "deleteProject must use recursive soft delete"],
    [recycleSource, "restorePlanTree", "recycle restore must restore the full plan tree"],
    [recycleSource, "hardDeletePlanTree", "recycle permanent delete must hard delete the full plan tree"],
    [cleanupSource, "hardDeletePlanTree", "automatic recycle cleanup must hard delete the full plan tree"],
    [recycleSource, "hardDeleteThoughtTree", "recycle permanent delete must use shared thought hard delete"],
    [recycleSource, "hardDeleteItemTree", "recycle permanent delete must use shared item hard delete"],
    [cleanupSource, "hardDeleteThoughtTree", "automatic recycle cleanup must use shared thought hard delete"],
    [cleanupSource, "hardDeleteItemTree", "automatic recycle cleanup must use shared item hard delete"],
    [categorySource, "deleted_at = COALESCE(deleted_at, ?)", "warehouse category delete must soft delete items into recycle bin"],
    [categorySource, "category_id = ?", "warehouse category delete must rewrite root item category before deleting categories"],
    [categorySource, "WAREHOUSE_UNCATEGORIZED_ID", "warehouse category delete must move roots to uncategorized for restore safety"],
    [categorySource, "UPDATE thoughts SET parent_id = ? WHERE parent_id IN", "thought category delete must move all children away from deleted category tree"],
    [graphNodesSource, "hardDeleteThoughtTree", "graph node delete must use shared thought hard delete"],
  ].forEach(([source, snippet, label]) => {
    if (!source.includes(snippet)) failures.push(label);
  });

  if (categorySource.includes("hardDeleteItemTree")) {
    failures.push("warehouse category delete must not hard delete items");
  }
};

(async () => {
  try {
    ensureSqliteBinary();
    runStaticContractChecks();
    await runRuntimeChecks();
    await runLifecycleCleanupChecks();
    await runCategoryDeleteChecks();
  } catch (error) {
    failures.push(error.message);
  }

  if (failures.length > 0) {
    console.error("Database integrity contract audit failed.");
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(
    "Database integrity contract OK: plan/thought/item cleanup and warehouse category recycle behavior are dependency-safe.",
  );
})();
