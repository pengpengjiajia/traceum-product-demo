const fs = require("fs");
const path = require("path");

const {
  applyCurrentSchema,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryFirst,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");
const { ORPHAN_CHECKS: REUSABLE_ORPHAN_CHECKS } = require("./lib/databaseOrphanAudit");

const rootDir = process.cwd();
const failures = [];

const VALID_LINK_ORIGINS = [
  "mention",
  "manual",
  "plant",
  "whiteboard",
  "upgrade",
  "system",
  "auto_goal_project",
  "action_moment",
  "unknown",
];

const validNodeCte = `
  WITH valid_nodes(id) AS (
    SELECT id FROM thoughts
    UNION SELECT id FROM items
    UNION SELECT 'entity_' || id FROM items
    UNION SELECT id FROM plans
    UNION SELECT 'plan_' || id FROM plans
    UNION SELECT id FROM stages
    UNION SELECT id FROM categories
    UNION SELECT 'group_' || id FROM board_groups
  )
`;

const orphanChecks = [
  {
    label: "links_missing_source",
    sql: `
      ${validNodeCte}
      SELECT COUNT(*) AS count
        FROM links l
       WHERE NOT EXISTS (SELECT 1 FROM valid_nodes n WHERE n.id = l.source_id)
    `,
  },
  {
    label: "links_missing_target",
    sql: `
      ${validNodeCte}
      SELECT COUNT(*) AS count
        FROM links l
       WHERE NOT EXISTS (SELECT 1 FROM valid_nodes n WHERE n.id = l.target_id)
    `,
  },
  {
    label: "links_unknown_origin",
    sql: `
      SELECT COUNT(*) AS count
        FROM links
       WHERE link_origin NOT IN (${VALID_LINK_ORIGINS.map((origin) => `'${origin}'`).join(", ")})
    `,
  },
  {
    label: "links_legacy_encoded_type",
    sql: `
      SELECT COUNT(*) AS count
        FROM links
       WHERE source_type LIKE '%\\_%' ESCAPE '\\'
          OR target_type LIKE '%\\_%' ESCAPE '\\'
    `,
  },
  {
    label: "categories_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM categories c
       WHERE c.parent_id IS NOT NULL
         AND c.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories parent WHERE parent.id = c.parent_id)
    `,
  },
  {
    label: "thought_logs_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM thought_logs tl
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = tl.thought_id)
    `,
  },
  {
    label: "moment_meta_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM moment_meta mm
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = mm.thought_id)
    `,
  },
  {
    label: "moment_meta_missing_action",
    sql: `
      SELECT COUNT(*) AS count
        FROM moment_meta mm
       WHERE mm.action_id IS NOT NULL
         AND mm.action_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = mm.action_id)
    `,
  },
  {
    label: "habit_logs_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_logs h
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = h.plan_id)
    `,
  },
  {
    label: "plan_logs_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM plan_logs pl
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = pl.plan_id)
    `,
  },
  {
    label: "focus_sessions_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM focus_sessions fs
       WHERE fs.plan_id IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = fs.plan_id)
    `,
  },
  {
    label: "goal_milestones_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM goal_milestones gm
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = gm.plan_id)
    `,
  },
  {
    label: "stages_missing_goal",
    sql: `
      SELECT COUNT(*) AS count
        FROM stages s
       WHERE NOT EXISTS (
         SELECT 1 FROM plans p WHERE p.id = s.plan_id AND p.type = 'goal'
       )
    `,
  },
  {
    label: "habit_items_missing_habit",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_items hi
       WHERE NOT EXISTS (
         SELECT 1 FROM plans p WHERE p.id = hi.habit_id AND p.type = 'habit'
       )
    `,
  },
  {
    label: "habit_items_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_items hi
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = hi.item_id)
    `,
  },
  {
    label: "item_logs_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = il.item_id)
    `,
  },
  {
    label: "item_logs_missing_related_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE il.related_id IS NOT NULL
         AND il.related_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = il.related_id)
    `,
  },
  {
    label: "item_logs_missing_habit",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE il.habit_id IS NOT NULL
         AND il.habit_id != ''
         AND NOT EXISTS (
           SELECT 1 FROM plans p WHERE p.id = il.habit_id AND p.type = 'habit'
         )
    `,
  },
  {
    label: "planning_board_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM planning_board_items pbi
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = pbi.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "planning_board_items_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM planning_board_items pbi
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = pbi.plan_id)
    `,
  },
  {
    label: "board_thought_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bti.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_thought_items_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = bti.thought_id)
    `,
  },
  {
    label: "board_thought_items_missing_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE bti.board_group_id IS NOT NULL
         AND bti.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = bti.board_group_id)
    `,
  },
  {
    label: "board_item_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bii.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_item_items_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = bii.item_id)
    `,
  },
  {
    label: "board_item_items_missing_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE bii.board_group_id IS NOT NULL
         AND bii.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = bii.board_group_id)
    `,
  },
  {
    label: "board_groups_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bg.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_groups_missing_category",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE bg.category_id IS NOT NULL
         AND bg.category_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = bg.category_id)
    `,
  },
  {
    label: "board_groups_missing_stage",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE bg.stage_id IS NOT NULL
         AND bg.stage_id != ''
         AND NOT EXISTS (SELECT 1 FROM stages s WHERE s.id = bg.stage_id)
    `,
  },
  {
    label: "board_notes_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_notes bn
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bn.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "items_missing_category",
    sql: `
      SELECT COUNT(*) AS count
        FROM items i
       WHERE i.category_id IS NOT NULL
         AND i.category_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = i.category_id)
    `,
  },
  {
    label: "items_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM items i
       WHERE i.parent_id IS NOT NULL
         AND i.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM items parent WHERE parent.id = i.parent_id)
    `,
  },
  {
    label: "thoughts_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM thoughts t
       WHERE t.parent_id IS NOT NULL
         AND t.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM thoughts parent WHERE parent.id = t.parent_id)
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = t.parent_id)
    `,
  },
  {
    label: "thoughts_missing_board_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM thoughts t
       WHERE t.board_group_id IS NOT NULL
         AND t.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = t.board_group_id)
    `,
  },
  {
    label: "plans_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.parent_id IS NOT NULL
         AND p.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans parent WHERE parent.id = p.parent_id)
    `,
  },
  {
    label: "plans_missing_stage",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.stage_id IS NOT NULL
         AND p.stage_id != ''
         AND NOT EXISTS (SELECT 1 FROM stages s WHERE s.id = p.stage_id)
    `,
  },
  {
    label: "plans_missing_root_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.root_thought_id IS NOT NULL
         AND p.root_thought_id != ''
         AND NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = p.root_thought_id)
    `,
  },
  {
    label: "plans_missing_root_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.root_item_id IS NOT NULL
         AND p.root_item_id != ''
         AND NOT EXISTS (SELECT 1 FROM items i WHERE i.id = p.root_item_id)
    `,
  },
];

const collectOrphanCounts = (dbPath) =>
  Object.fromEntries(
    orphanChecks.map((check) => [
      check.label,
      Number(queryFirst(dbPath, check.sql)?.count || 0),
    ]),
  );

const collectViolations = (dbPath) =>
  Object.entries(collectOrphanCounts(dbPath)).filter(([, count]) => count > 0);

const seedCleanFixture = (dbPath) => {
  execSql(
    dbPath,
    `
    INSERT INTO categories (id, title, domain, created_at)
    VALUES
      ('cat_thought_uncategorized', '未分类', 'thought', 1),
      ('cat_warehouse_uncategorized', '未分类', 'warehouse', 1),
      ('cat_valid', '有效分类', 'warehouse', 1),
      ('cat_child_valid', '有效子分类', 'warehouse', 1);

    UPDATE categories SET parent_id = 'cat_valid' WHERE id = 'cat_child_valid';

    INSERT INTO items (id, category_id, parent_id, title, created_at, deleted_at)
    VALUES
      ('item_valid', 'cat_valid', NULL, '实体', 10, NULL),
      ('item_child_valid', 'cat_valid', 'item_valid', '子实体', 11, NULL);

    INSERT INTO thoughts (id, title, type, status, parent_id, created_at, deleted_at)
    VALUES
      ('board_valid', '白板', 'board', 'active', NULL, 10, NULL),
      ('thought_valid', '想法', 'thought', NULL, 'cat_thought_uncategorized', 11, NULL),
      ('thought_child_valid', '子想法', 'thought', NULL, 'thought_valid', 12, NULL),
      ('moment_valid', '此刻', 'moment', NULL, 'cat_thought_uncategorized', 13, NULL);

    INSERT INTO plans (id, type, title, status, parent_id, stage_id, root_thought_id, root_item_id, created_at, deleted_at)
    VALUES
      ('goal_valid', 'goal', '愿景', 'todo', NULL, NULL, 'thought_valid', 'item_valid', 20, NULL),
      ('project_valid', 'project', '项目', 'todo', 'goal_valid', 'stage_valid', NULL, NULL, 21, NULL),
      ('habit_valid', 'habit', '行动', 'todo', 'project_valid', NULL, NULL, NULL, 22, NULL);

    INSERT INTO stages (id, plan_id, title, status, sort_order, created_at)
    VALUES ('stage_valid', 'goal_valid', '阶段', 'active', 0, 30);

    INSERT INTO thought_logs (id, thought_id, title, content, created_at)
    VALUES ('thought_log_valid', 'thought_valid', '迭代', '内容', 40);

    INSERT INTO moment_meta (thought_id, action_id, time_point, mood, date)
    VALUES ('moment_valid', 'habit_valid', '11:00', 3, '2026-04-27');

    INSERT INTO habit_logs (id, plan_id, date, created_at)
    VALUES ('habit_log_valid', 'habit_valid', '2026-04-27', 50);

    INSERT INTO plan_logs (id, plan_id, content, date, created_at)
    VALUES ('plan_log_valid', 'project_valid', '日志', '2026-04-27', 51);

    INSERT INTO focus_sessions (id, plan_id, date, duration, created_at)
    VALUES ('focus_valid', 'habit_valid', '2026-04-27', 60, 52);

    INSERT INTO focus_sessions (id, plan_id, date, duration, created_at)
    VALUES ('focus_pure_valid', NULL, '2026-04-27', 120, 52);

    INSERT INTO goal_milestones (id, plan_id, title, created_at)
    VALUES ('milestone_valid', 'project_valid', '里程碑', 53);

    INSERT INTO habit_items (id, habit_id, item_id, created_at)
    VALUES ('habit_item_valid', 'habit_valid', 'item_valid', 54);

    INSERT INTO item_logs (id, item_id, action_type, related_id, habit_id, content, date, created_at)
    VALUES ('item_log_valid', 'item_valid', 'action_note', 'habit_valid', 'habit_valid', '记录', '2026-04-27', 55);

    INSERT INTO board_groups (id, board_id, title, x, y, width, height, created_at, category_id, stage_id)
    VALUES ('group_valid', 'board_valid', '分组', 0, 0, 300, 200, 60, 'cat_valid', 'stage_valid');

    INSERT INTO board_notes (id, board_id, text, x, y, created_at)
    VALUES ('note_valid', 'board_valid', '便签', 1, 1, 61);

    INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    VALUES ('board_valid', 'goal_valid', 1, 1, 62, 62);

    INSERT INTO board_thought_items (board_id, thought_id, x, y, board_group_id, created_at, updated_at)
    VALUES ('board_valid', 'thought_valid', 2, 2, 'group_valid', 63, 63);

    INSERT INTO board_item_items (board_id, item_id, x, y, board_group_id, created_at, updated_at)
    VALUES ('board_valid', 'item_valid', 3, 3, 'group_valid', 64, 64);

    INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
    VALUES
      ('link_valid_raw', 'thought_valid', 'thought', 'item_valid', 'item', 'mention', 70),
      ('link_valid_entity', 'entity_item_valid', 'item', 'plan_goal_valid', 'plan', 'whiteboard', 71),
      ('link_valid_group', 'group_group_valid', 'group', 'plan_project_valid', 'plan', 'whiteboard', 72),
      ('link_valid_stage', 'stage_valid', 'stage', 'plan_project_valid', 'plan', 'manual', 73);
    `,
  );
};

const seedOrphanFixture = (dbPath) => {
  seedCleanFixture(dbPath);
  execSql(
    dbPath,
    `
    INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
    VALUES
      ('link_missing_source', 'missing_source', 'thought', 'item_valid', 'item', 'manual', 80),
      ('link_missing_target', 'thought_valid', 'thought', 'missing_target', 'item', 'manual', 81),
      ('link_unknown_origin', 'thought_valid', 'thought', 'item_valid', 'item', 'mystery', 82),
      ('link_legacy_type', 'thought_valid', 'thought', 'item_valid', 'item_manual', 'manual', 83);

    INSERT INTO categories (id, title, domain, parent_id, created_at)
    VALUES ('cat_missing_parent', '孤儿子分类', 'warehouse', 'missing_category_parent', 84);

    INSERT INTO thought_logs (id, thought_id, title, created_at)
    VALUES ('thought_log_orphan', 'missing_thought', '孤儿', 90);

    INSERT INTO moment_meta (thought_id, action_id, time_point, mood, date)
    VALUES
      ('missing_moment_thought', 'habit_valid', '12:00', 2, '2026-04-27'),
      ('thought_valid', 'missing_action', '12:30', 2, '2026-04-27');

    INSERT INTO habit_logs (id, plan_id, date, created_at)
    VALUES ('habit_log_orphan', 'missing_plan', '2026-04-27', 91);

    INSERT INTO plan_logs (id, plan_id, content, date, created_at)
    VALUES ('plan_log_orphan', 'missing_plan', '孤儿', '2026-04-27', 92);

    INSERT INTO focus_sessions (id, plan_id, date, duration, created_at)
    VALUES ('focus_orphan', 'missing_plan', '2026-04-27', 1, 93);

    INSERT INTO goal_milestones (id, plan_id, title, created_at)
    VALUES ('milestone_orphan', 'missing_plan', '孤儿', 94);

    INSERT INTO stages (id, plan_id, title, status, sort_order, created_at)
    VALUES ('stage_orphan', 'missing_goal', '孤儿阶段', 'active', 1, 95);

    INSERT INTO habit_items (id, habit_id, item_id, created_at)
    VALUES
      ('habit_item_missing_habit', 'missing_habit', 'item_valid', 96),
      ('habit_item_missing_item', 'habit_valid', 'missing_item', 97);

    INSERT INTO item_logs (id, item_id, action_type, related_id, habit_id, content, date, created_at)
    VALUES
      ('item_log_missing_item', 'missing_item', 'manual', NULL, NULL, '孤儿', '2026-04-27', 98),
      ('item_log_missing_related', 'item_valid', 'action_note', 'missing_plan', NULL, '孤儿', '2026-04-27', 99),
      ('item_log_missing_habit', 'item_valid', 'action_note', NULL, 'missing_habit', '孤儿', '2026-04-27', 100);

    INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    VALUES
      ('missing_board', 'goal_valid', 0, 0, 101, 101),
      ('board_valid', 'missing_plan', 0, 0, 102, 102);

    INSERT INTO board_thought_items (board_id, thought_id, x, y, board_group_id, created_at, updated_at)
    VALUES
      ('missing_board', 'thought_valid', 0, 0, NULL, 103, 103),
      ('board_valid', 'missing_thought', 0, 0, NULL, 104, 104),
      ('board_valid', 'thought_child_valid', 0, 0, 'missing_group', 105, 105);

    INSERT INTO board_item_items (board_id, item_id, x, y, board_group_id, created_at, updated_at)
    VALUES
      ('missing_board', 'item_valid', 0, 0, NULL, 105, 105),
      ('board_valid', 'missing_item', 0, 0, NULL, 105, 105),
      ('board_valid', 'item_child_valid', 0, 0, 'missing_group', 105, 105);

    INSERT INTO board_groups (id, board_id, title, x, y, width, height, created_at, category_id, stage_id)
    VALUES
      ('group_missing_board', 'missing_board', '孤儿', 0, 0, 100, 100, 106, NULL, NULL),
      ('group_missing_category', 'board_valid', '孤儿', 0, 0, 100, 100, 107, 'missing_category', NULL),
      ('group_missing_stage', 'board_valid', '孤儿', 0, 0, 100, 100, 108, NULL, 'missing_stage');

    INSERT INTO board_notes (id, board_id, text, x, y, created_at)
    VALUES ('note_orphan', 'missing_board', '孤儿', 0, 0, 109);

    INSERT INTO items (id, category_id, parent_id, title, created_at)
    VALUES
      ('item_missing_category', 'missing_category', NULL, '孤儿分类实体', 110),
      ('item_missing_parent', 'cat_valid', 'missing_item_parent', '孤儿父实体', 111);

    INSERT INTO thoughts (id, title, type, parent_id, created_at)
    VALUES
      ('thought_missing_parent', '孤儿想法', 'thought', 'missing_thought_parent', 112),
      ('thought_missing_group', '孤儿分组想法', 'thought', NULL, 113);

    UPDATE thoughts SET board_group_id = 'missing_board_group' WHERE id = 'thought_missing_group';

    INSERT INTO plans (id, type, title, status, parent_id, stage_id, root_thought_id, root_item_id, created_at)
    VALUES
      ('plan_missing_parent', 'project', '孤儿父规划', 'todo', 'missing_plan_parent', NULL, NULL, NULL, 114),
      ('plan_missing_stage', 'project', '孤儿阶段规划', 'todo', 'goal_valid', 'missing_stage', NULL, NULL, 115),
      ('plan_missing_root_thought', 'habit', '孤儿根想法', 'todo', 'project_valid', NULL, 'missing_thought', NULL, 116),
      ('plan_missing_root_item', 'habit', '孤儿根实体', 'todo', 'project_valid', NULL, NULL, 'missing_item', 117);
    `,
  );
};

const assertCleanFixture = () => {
  const temp = createTempDb("app-db-orphans-clean");
  try {
    applyCurrentSchema(temp.dbPath);
    seedCleanFixture(temp.dbPath);

    const violations = collectViolations(temp.dbPath);
    if (violations.length > 0) {
      failures.push(
        `clean fixture should not have orphan rows: ${JSON.stringify(violations)}`,
      );
    }
  } finally {
    removeTempDb(temp.dir);
  }
};

const assertOrphanFixture = () => {
  const temp = createTempDb("app-db-orphans-dirty");
  try {
    applyCurrentSchema(temp.dbPath);
    seedOrphanFixture(temp.dbPath);

    const counts = collectOrphanCounts(temp.dbPath);
    const missed = orphanChecks
      .map((check) => check.label)
      .filter((label) => counts[label] <= 0);

    if (missed.length > 0) {
      failures.push(`orphan fixture did not trigger checks: ${missed.join(", ")}`);
    }
  } finally {
    removeTempDb(temp.dir);
  }
};

const assertStaticContracts = () => {
  const packageSource = readSource("package.json");
  const databaseContractPath = path.join(
    rootDir,
    "docs",
    "contracts",
    "database_contract.md",
  );
  const lifecycleSource = readSource(".agents/skills/sys-data-lifecycle/SKILL.md");
  const namingSource = readSource(".agents/skills/sys-naming-and-data/SKILL.md");

  if (!fs.existsSync(databaseContractPath)) {
    failures.push("docs/contracts/database_contract.md is required for database long-term safety");
  } else {
    const databaseContractSource = fs.readFileSync(databaseContractPath, "utf8");
    [
      "npm run audit:db-orphans",
      "硬孤儿",
      "新增表有门禁",
      "PERSISTED_DATABASE_TABLES",
    ].forEach((snippet) => {
      if (!databaseContractSource.includes(snippet)) {
        failures.push(`database_contract.md missing long-term safety snippet: ${snippet}`);
      }
    });
  }

  [
    '"audit:db-orphans": "node scripts/check_database_orphan_contract.js"',
    '"audit:db-file": "node scripts/audit_database_file.js"',
    "npm run audit:db-orphans",
    "audit:db-file",
  ].forEach((snippet) => {
    if (!packageSource.includes(snippet)) {
      failures.push(`package.json missing db orphan gate snippet: ${snippet}`);
    }
  });

  [
    "audit:db-orphans",
    "硬孤儿",
  ].forEach((snippet) => {
    if (!lifecycleSource.includes(snippet)) {
      failures.push(`sys-data-lifecycle missing orphan audit contract: ${snippet}`);
    }
  });

  if (!namingSource.includes("docs/contracts/database_contract.md")) {
    failures.push("sys-naming-and-data should point to docs/contracts/database_contract.md");
  }

  if (!fs.existsSync(path.join(rootDir, "scripts", "lib", "databaseOrphanAudit.js"))) {
    failures.push("scripts/lib/databaseOrphanAudit.js is required for reusable orphan audits");
  }

  const fixtureLabels = orphanChecks.map((check) => check.label).sort();
  const reusableLabels = REUSABLE_ORPHAN_CHECKS.map((check) => check.label).sort();
  if (JSON.stringify(fixtureLabels) !== JSON.stringify(reusableLabels)) {
    failures.push("fixture orphan checks and reusable orphan audit labels must stay in sync");
  }
};

try {
  ensureSqliteBinary();
  assertCleanFixture();
  assertOrphanFixture();
  assertStaticContracts();
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Database orphan contract audit failed.");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  `Database orphan contract OK: ${orphanChecks.length} relationship and parent-reference checks detect hard orphan rows.`,
);
