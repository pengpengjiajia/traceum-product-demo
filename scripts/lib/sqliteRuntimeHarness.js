const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const rootDir = process.cwd();
const SQLITE_BINARY = "sqlite3";
const CURRENT_DDL_PATH = "src/shared/database/schema/databaseDdl.js";
const CURRENT_INDEX_PATH = "src/shared/database/schema/databaseIndexes.js";
const MIGRATION_GUARD_PATHS = [
  "src/shared/database/migrations/runCoreMigrations.js",
  "src/shared/database/migrations/compatibilityColumns.js",
];
const BACKUP_SCHEMA_PATH = "src/shared/database/backupSchema.js";
const PLANNING_CONFIG_PATH = "src/shared/database/planningProjectionConfig.js";
const GOAL_FALLBACK_X = 900;
const GOAL_FALLBACK_Y = 900;

const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const extractTemplateLiteral = (relativePath, exportName) => {
  const source = readSource(relativePath);
  const match = source.match(
    new RegExp("export const " + exportName + " = `([\\s\\S]*?)`;"),
  );

  if (!match) {
    throw new Error(`Cannot find template literal export ${exportName} in ${relativePath}`);
  }

  return match[1];
};

const extractStringArray = (relativePath, exportName) => {
  const source = readSource(relativePath);
  const match = source.match(
    new RegExp(`export const ${exportName} = \\[(.*?)\\];`, "s"),
  );

  if (!match) {
    throw new Error(`Cannot find string array export ${exportName} in ${relativePath}`);
  }

  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((entry) => entry[1]);
};

const extractPlanningBoardId = () => {
  const source = readSource(PLANNING_CONFIG_PATH);
  const match = source.match(/export const DEFAULT_PLANNING_BOARD_ID = "([^"]+)";/);

  if (!match) {
    throw new Error("Cannot find DEFAULT_PLANNING_BOARD_ID");
  }

  return match[1];
};

const resolvePlanningBoardId = (boardId) => boardId || extractPlanningBoardId();

const extractMigrationColumnGuards = () => {
  const source = MIGRATION_GUARD_PATHS.map(readSource).join("\n");
  return [...source.matchAll(
    /addColumnIfNotExists\(db,\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)"\);/g,
  )].map((match) => ({
    table: match[1],
    column: match[2],
    definition: match[3],
  }));
};

const ensureSqliteBinary = () => {
  try {
    childProcess.execFileSync(SQLITE_BINARY, ["--version"], { encoding: "utf8" });
  } catch (error) {
    throw new Error(`sqlite3 CLI is required for runtime audits: ${error.message}`);
  }
};

const runSqlite = (args, options = {}) =>
  childProcess.execFileSync(SQLITE_BINARY, args, {
    encoding: "utf8",
    ...options,
  });

const execSql = (dbPath, sql) => {
  runSqlite([dbPath], { input: `${sql.trim()}\n` });
};

const queryRows = (dbPath, sql) => {
  const output = runSqlite(["-json", dbPath, sql]).trim();
  return output ? JSON.parse(output) : [];
};

const queryFirst = (dbPath, sql) => queryRows(dbPath, sql)[0] || null;

const tableExists = (dbPath, table) => {
  const row = queryFirst(
    dbPath,
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name = '${table}'`,
  );
  return Boolean(row?.name);
};

const getTableColumns = (dbPath, table) =>
  queryRows(dbPath, `PRAGMA table_info(${table})`).map((column) => column.name);

const sqlLiteral = (value) => {
  if (value == null) {
    return "NULL";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }

  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }

  return `'${String(value).replace(/'/g, "''")}'`;
};

const createTempDb = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
  const dbPath = path.join(dir, "runtime.sqlite");
  fs.closeSync(fs.openSync(dbPath, "w"));
  return { dir, dbPath };
};

const removeTempDb = (dir) => {
  fs.rmSync(dir, { recursive: true, force: true });
};

const applyFixture = (dbPath, relativePath) => {
  execSql(dbPath, readSource(relativePath));
};

const applyCurrentSchema = (dbPath) => {
  execSql(dbPath, extractTemplateLiteral(CURRENT_DDL_PATH, "DATABASE_DDL_SQL"));
  execSql(dbPath, extractTemplateLiteral(CURRENT_INDEX_PATH, "DATABASE_INDEX_SQL"));
};

const addColumnIfMissing = (dbPath, table, column, definition) => {
  if (!tableExists(dbPath, table)) {
    return;
  }

  const columns = getTableColumns(dbPath, table);
  if (!columns.includes(column)) {
    execSql(
      dbPath,
      `ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`,
    );
  }
};

const applyMigrationColumnGuards = (dbPath) => {
  extractMigrationColumnGuards().forEach(({ table, column, definition }) => {
    addColumnIfMissing(dbPath, table, column, definition);
  });
};

const seedDefaultStagesForGoalsWithoutStages = (dbPath) => {
  const goals = queryRows(
    dbPath,
    "SELECT id, content FROM plans WHERE type = 'goal'",
  );

  goals.forEach((goal, index) => {
    const countRow = queryFirst(
      dbPath,
      `SELECT COUNT(*) AS count FROM stages WHERE plan_id = ${sqlLiteral(goal.id)}`,
    );
    if ((countRow?.count || 0) > 0) {
      return;
    }

    const stageId = `stage_runtime_${index}_${goal.id}`;
    const now = 1700000000000 + index;
    execSql(
      dbPath,
      `
      INSERT INTO stages (id, plan_id, title, description, status, sort_order, created_at)
      VALUES (
        ${sqlLiteral(stageId)},
        ${sqlLiteral(goal.id)},
        '第一阶段：启程',
        ${sqlLiteral(goal.content || "")},
        'active',
        0,
        ${now}
      );
      UPDATE plans
         SET stage_id = ${sqlLiteral(stageId)}
       WHERE parent_id = ${sqlLiteral(goal.id)}
         AND type = 'project';
      `,
    );
  });
};

const migratePlanLinkTypes = (dbPath) => {
  execSql(
    dbPath,
    `
    UPDATE links
       SET target_type = (
         SELECT p.type FROM plans p WHERE p.id = links.target_id
       )
     WHERE target_type = 'plan'
       AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.target_id);

    UPDATE links
       SET source_type = (
         SELECT p.type FROM plans p WHERE p.id = links.source_id
       )
     WHERE source_type = 'plan'
       AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.source_id);
    `,
  );
};

const migratePlanningProjection = (dbPath, planningBoardId) => {
  execSql(
    dbPath,
    `
    INSERT OR IGNORE INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
    SELECT ${sqlLiteral(planningBoardId)}, p.id, p.board_x, p.board_y,
           COALESCE(p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
           COALESCE(p.updated_at, p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
      FROM plans p
     WHERE (p.board_parent_id IS NULL OR p.board_parent_id = '')
       AND p.type IN ('goal', 'project')
       AND p.board_x IS NOT NULL
       AND p.board_y IS NOT NULL
       AND p.deleted_at IS NULL;
    `,
  );
};

const applyPlanningRuntimeMigrations = (dbPath) => {
  seedDefaultStagesForGoalsWithoutStages(dbPath);
  migratePlanLinkTypes(dbPath);
  migratePlanningProjection(dbPath, extractPlanningBoardId());
};

const ensurePlanningBoardThought = (dbPath) => {
  const existing = queryFirst(
    dbPath,
    "SELECT id, title, type FROM thoughts WHERE type = 'board' AND status = '__planning_board__' AND deleted_at IS NULL",
  );
  if (existing) {
    return existing;
  }

  const boardId = extractPlanningBoardId();
  const now = 1700000009000;
  execSql(
    dbPath,
    `
    INSERT INTO thoughts (id, title, type, status, created_at, updated_at)
    VALUES (${sqlLiteral(boardId)}, '规划空间', 'board', '__planning_board__', ${now}, ${now});
    `,
  );
  return { id: boardId, title: "规划空间", type: "board" };
};

const normalizeGoalProjection = (goal) => ({
  ...goal,
  type: "goal",
  board_x: goal.board_x ?? GOAL_FALLBACK_X,
  board_y: goal.board_y ?? GOAL_FALLBACK_Y,
});

const getPlanningGoalsData = (dbPath, boardId) => {
  const resolvedBoardId = resolvePlanningBoardId(boardId);
  return queryRows(
    dbPath,
    `
    SELECT p.*, p.color_type, projection.x AS board_x, projection.y AS board_y
      FROM plans p
      LEFT JOIN planning_board_items projection
        ON projection.plan_id = p.id
       AND projection.board_id = ${sqlLiteral(resolvedBoardId)}
     WHERE p.type = 'goal'
       AND (p.status IS NULL OR p.status NOT IN ('done','farewell'))
       AND p.deleted_at IS NULL
     ORDER BY p.created_at ASC
    `,
  ).map(normalizeGoalProjection);
};

const getPlanningProjectsByGoalData = (dbPath, goalId, boardId) => {
  const resolvedBoardId = resolvePlanningBoardId(boardId);
  return queryRows(
    dbPath,
    `
    SELECT p.*, projection.x AS board_x, projection.y AS board_y
      FROM plans p
      LEFT JOIN planning_board_items projection
        ON projection.plan_id = p.id
       AND projection.board_id = ${sqlLiteral(resolvedBoardId)}
     WHERE p.parent_id = ${sqlLiteral(goalId)}
       AND p.type = 'project'
       AND p.deleted_at IS NULL
     ORDER BY p.stage_id ASC, p.created_at ASC
    `,
  );
};

const getPlanningProjectActionsData = (dbPath, projectId) =>
  queryRows(
    dbPath,
    `
    SELECT id, title, status
      FROM plans
     WHERE parent_id = ${sqlLiteral(projectId)}
       AND type = 'habit'
       AND deleted_at IS NULL
     ORDER BY created_at ASC
    `,
  );

const getPlanningBoardCardsData = (dbPath, boardId) => {
  const resolvedBoardId = resolvePlanningBoardId(boardId);
  return queryRows(
    dbPath,
    `
    SELECT p.*, p.color_type, projection.x AS board_x, projection.y AS board_y
      FROM planning_board_items projection
      JOIN plans p ON p.id = projection.plan_id
     WHERE projection.board_id = ${sqlLiteral(resolvedBoardId)}
       AND p.type IN ('goal', 'project')
       AND p.deleted_at IS NULL
       AND (p.type != 'goal' OR p.status IS NULL OR p.status NOT IN ('done','farewell'))
     ORDER BY
       CASE p.type WHEN 'goal' THEN 0 ELSE 1 END,
       p.created_at ASC
    `,
  ).map((card) => (card.type === "goal" ? normalizeGoalProjection(card) : card));
};

const ensurePlanningGoalLinksData = (dbPath) => {
  const goals = getPlanningGoalsData(dbPath);

  goals.forEach((goal) => {
    const projects = queryRows(
      dbPath,
      `SELECT id FROM plans WHERE parent_id = ${sqlLiteral(goal.id)} AND type = 'project' AND deleted_at IS NULL`,
    );

    projects.forEach((project, index) => {
      const sourceId = `plan_${goal.id}`;
      const targetId = `plan_${project.id}`;
      const existing = queryFirst(
        dbPath,
        `
        SELECT id
          FROM links
         WHERE source_id = ${sqlLiteral(sourceId)}
           AND source_type = 'plan'
           AND target_id = ${sqlLiteral(targetId)}
           AND target_type = 'plan'
           AND link_origin = 'auto_goal_project'
        `,
      );

      if (!existing) {
        const createdAt = 1700000010000 + index;
        execSql(
          dbPath,
          `
          INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
          VALUES (
            ${sqlLiteral(`lnk_runtime_${goal.id}_${project.id}`)},
            ${sqlLiteral(sourceId)},
            'plan',
            ${sqlLiteral(targetId)},
            'plan',
            'auto_goal_project',
            ${createdAt}
          );
          `,
        );
      }
    });
  });
};

const getPlanningBoardLinksData = (dbPath, boardId) => {
  const cards = getPlanningBoardCardsData(dbPath, boardId);
  const groups = queryRows(
    dbPath,
    `SELECT id FROM board_groups WHERE board_id = ${sqlLiteral(boardId)}`,
  );
  if (cards.length === 0 && groups.length === 0) {
    return [];
  }

  const cardIds = [
    ...cards.map((card) => sqlLiteral(`plan_${card.id}`)),
    ...groups.map((group) => sqlLiteral(`group_${group.id}`)),
  ];
  const inList = cardIds.join(", ");
  return queryRows(
    dbPath,
    `
    SELECT id, source_id, source_type, target_id, target_type, link_origin, label, source_port, target_port
      FROM links
     WHERE link_origin IN ('whiteboard', 'auto_goal_project')
       AND source_id IN (${inList})
       AND target_id IN (${inList})
    `,
  );
};

const loadRowsByTable = (dbPath, tables) =>
  Object.fromEntries(
    tables.map((table) => [
      table,
      tableExists(dbPath, table)
        ? queryRows(dbPath, `SELECT * FROM ${table} ORDER BY rowid`)
        : [],
    ]),
  );

const deriveLegacyPlanningProjectionRows = (plans, planningBoardId) =>
  (plans || [])
    .filter(
      (plan) =>
        (plan.type === "goal" || plan.type === "project") &&
        (plan.board_parent_id == null || plan.board_parent_id === "") &&
        plan.board_x != null &&
        plan.board_y != null &&
        plan.deleted_at == null,
    )
    .map((plan) => ({
      board_id: planningBoardId,
      plan_id: plan.id,
      x: plan.board_x,
      y: plan.board_y,
      created_at: plan.created_at ?? 1700000000000,
      updated_at: plan.updated_at ?? plan.created_at ?? 1700000000000,
    }));

const insertRows = (dbPath, table, rows) => {
  if (!rows || rows.length === 0 || !tableExists(dbPath, table)) {
    return;
  }

  const tableColumns = new Set(getTableColumns(dbPath, table));
  const columns = Object.keys(rows[0]).filter((column) => tableColumns.has(column));
  if (columns.length === 0) {
    return;
  }

  rows.forEach((row) => {
    const values = columns.map((column) => sqlLiteral(row[column]));
    execSql(
      dbPath,
      `INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES (${values.join(", ")});`,
    );
  });
};

const LEGACY_TABLE_ALIASES = {
  thought_logs: ["thoughtLogs"],
  moment_meta: ["momentMeta"],
  goal_milestones: ["goalMilestones"],
  habit_logs: ["habitLogs"],
  plan_logs: ["planLogs"],
  item_logs: ["itemLogs"],
  habit_items: ["habitItems"],
  focus_sessions: ["focusSessions"],
  board_groups: ["boardGroups"],
  board_notes: ["boardNotes"],
  planning_board_items: ["planningBoardItems"],
  board_thought_items: ["boardThoughtItems"],
  color_labels: ["colorLabels"],
  field_templates: ["fieldTemplates"],
  detail_templates: ["detailTemplates"],
};

const optionalId = (value) => (value == null || value === "" ? null : String(value));
const idSetFromRows = (rows) =>
  new Set((rows || []).map((row) => optionalId(row.id)).filter(Boolean));
const buildTypedIdSet = (rows, type) =>
  new Set(
    (rows || [])
      .filter((row) => row.type === type)
      .map((row) => optionalId(row.id))
      .filter(Boolean),
  );
const readBackupRowsForTable = (rowsByTable, table) => {
  if (Array.isArray(rowsByTable?.[table])) {
    return rowsByTable[table];
  }
  const alias = (LEGACY_TABLE_ALIASES[table] || []).find((key) =>
    Array.isArray(rowsByTable?.[key]),
  );
  return alias ? rowsByTable[alias] : [];
};
const clearMissingRefs = (rows, fieldMap) =>
  (rows || []).map((row) => {
    let nextRow = row;
    Object.entries(fieldMap).forEach(([field, validIds]) => {
      const id = optionalId(nextRow[field]);
      if (id && !validIds.has(id)) {
        nextRow = { ...nextRow, [field]: null };
      }
    });
    return nextRow;
  });
const keepValidRefs = (rows, fieldMap) =>
  (rows || []).filter((row) =>
    Object.entries(fieldMap).every(([field, validIds]) => {
      const id = optionalId(row[field]);
      return Boolean(id && validIds.has(id));
    }),
  );
const sanitizeBackupRowsForRestore = (rows) => {
  let categoryIds = idSetFromRows(rows.categories);
  let itemIds = idSetFromRows(rows.items);
  let thoughtIds = idSetFromRows(rows.thoughts);
  let planIds = idSetFromRows(rows.plans);
  let goalIds = buildTypedIdSet(rows.plans, "goal");
  let habitIds = buildTypedIdSet(rows.plans, "habit");
  let stageIds = idSetFromRows(rows.stages);
  let boardIds = buildTypedIdSet(rows.thoughts, "board");
  let boardGroupIds = idSetFromRows(rows.board_groups);

  rows.categories = clearMissingRefs(rows.categories, { parent_id: categoryIds });
  categoryIds = idSetFromRows(rows.categories);

  rows.items = clearMissingRefs(rows.items, {
    category_id: categoryIds,
    parent_id: itemIds,
  });
  itemIds = idSetFromRows(rows.items);

  rows.thoughts = clearMissingRefs(rows.thoughts, {
    parent_id: new Set([...thoughtIds, ...categoryIds]),
    board_group_id: boardGroupIds,
  });
  thoughtIds = idSetFromRows(rows.thoughts);
  boardIds = buildTypedIdSet(rows.thoughts, "board");

  rows.plans = clearMissingRefs(rows.plans, {
    parent_id: planIds,
    stage_id: stageIds,
    root_thought_id: thoughtIds,
    root_item_id: itemIds,
  });
  planIds = idSetFromRows(rows.plans);
  goalIds = buildTypedIdSet(rows.plans, "goal");
  habitIds = buildTypedIdSet(rows.plans, "habit");

  rows.stages = keepValidRefs(rows.stages, { plan_id: goalIds });
  stageIds = idSetFromRows(rows.stages);
  rows.plans = clearMissingRefs(rows.plans, { stage_id: stageIds });

  rows.board_groups = keepValidRefs(rows.board_groups, { board_id: boardIds });
  rows.board_groups = clearMissingRefs(rows.board_groups, {
    category_id: categoryIds,
    stage_id: stageIds,
  });
  boardGroupIds = idSetFromRows(rows.board_groups);

  rows.thoughts = clearMissingRefs(rows.thoughts, { board_group_id: boardGroupIds });
  thoughtIds = idSetFromRows(rows.thoughts);
  boardIds = buildTypedIdSet(rows.thoughts, "board");

  rows.thought_logs = keepValidRefs(rows.thought_logs, { thought_id: thoughtIds });
  rows.moment_meta = keepValidRefs(rows.moment_meta, { thought_id: thoughtIds });
  rows.moment_meta = clearMissingRefs(rows.moment_meta, { action_id: planIds });
  rows.goal_milestones = keepValidRefs(rows.goal_milestones, { plan_id: planIds });
  rows.habit_logs = keepValidRefs(rows.habit_logs, { plan_id: planIds });
  rows.plan_logs = keepValidRefs(rows.plan_logs, { plan_id: planIds });
  rows.focus_sessions = clearMissingRefs(rows.focus_sessions, { plan_id: planIds });
  rows.item_logs = keepValidRefs(rows.item_logs, { item_id: itemIds });
  rows.item_logs = clearMissingRefs(rows.item_logs, {
    related_id: planIds,
    habit_id: habitIds,
  });
  rows.habit_items = keepValidRefs(rows.habit_items, {
    habit_id: habitIds,
    item_id: itemIds,
  });
  rows.board_notes = keepValidRefs(rows.board_notes, { board_id: boardIds });
  rows.planning_board_items = keepValidRefs(rows.planning_board_items, {
    board_id: boardIds,
    plan_id: planIds,
  });
  rows.board_thought_items = keepValidRefs(rows.board_thought_items, {
    board_id: boardIds,
    thought_id: thoughtIds,
  });
  rows.board_thought_items = clearMissingRefs(rows.board_thought_items, {
    board_group_id: boardGroupIds,
  });

  const validLinkNodeIds = new Set([
    ...thoughtIds,
    ...itemIds,
    ...[...itemIds].map((id) => `entity_${id}`),
    ...planIds,
    ...[...planIds].map((id) => `plan_${id}`),
    ...stageIds,
    ...categoryIds,
    ...[...boardGroupIds].map((id) => `group_${id}`),
  ]);
  rows.links = (rows.links || []).filter((row) => {
    const sourceId = optionalId(row.source_id);
    const targetId = optionalId(row.target_id);
    return sourceId && targetId && validLinkNodeIds.has(sourceId) && validLinkNodeIds.has(targetId);
  });
};

const restoreRowsByTable = (dbPath, rowsByTable) => {
  const backupTables = extractStringArray(BACKUP_SCHEMA_PATH, "BACKUP_TABLES");
  const clearOrder = extractStringArray(BACKUP_SCHEMA_PATH, "BACKUP_CLEAR_ORDER");
  const planningBoardId = extractPlanningBoardId();
  const normalizedRows = Object.fromEntries(
    backupTables.map((table) => [table, readBackupRowsForTable(rowsByTable, table)]),
  );

  addColumnIfMissing(dbPath, "plans", "date", "TEXT");
  addColumnIfMissing(dbPath, "plans", "images", "TEXT");

  if ((normalizedRows.planning_board_items || []).length === 0) {
    normalizedRows.planning_board_items = deriveLegacyPlanningProjectionRows(
      normalizedRows.plans || [],
      planningBoardId,
    );
  }

  const ensureCategoryRow = (row) => {
    const categoryIds = new Set((normalizedRows.categories || []).map((entry) => entry.id));
    if (!row.id || categoryIds.has(row.id)) {
      return;
    }
    normalizedRows.categories = [
      ...(normalizedRows.categories || []),
      row,
    ];
  };

  const oldDiaryPile = (normalizedRows.thoughts || []).find(
    (row) => row.type === "pile" && row.status === "__diary_pile__" && row.deleted_at == null,
  );
  if (oldDiaryPile?.id) {
    ensureCategoryRow({
      id: "cat_thought_diary",
      title: oldDiaryPile.title || "日记本",
      parent_id: null,
      type: "single",
      domain: "thought",
      display_order: 9999,
      created_at: oldDiaryPile.created_at ?? 1700000000000,
    });
    normalizedRows.thoughts = (normalizedRows.thoughts || []).map((row) => {
      if (row.id === oldDiaryPile.id) {
        return { ...row, deleted_at: row.deleted_at ?? 1 };
      }
      if (row.type !== "pile" && row.parent_id === oldDiaryPile.id) {
        return { ...row, parent_id: "cat_thought_diary" };
      }
      return row;
    });
  }

  let categoryIds = new Set((normalizedRows.categories || []).map((row) => row.id));
  let thoughtIds = new Set((normalizedRows.thoughts || []).map((row) => row.id));
  const hasInvalidThoughtParent = (normalizedRows.thoughts || []).some((row) => {
    const parentId = row.parent_id;
    return (
      row.type === "thought" &&
      (!parentId || (!categoryIds.has(parentId) && !thoughtIds.has(parentId)))
    );
  });
  if (hasInvalidThoughtParent) {
    ensureCategoryRow({
      id: "cat_thought_uncategorized",
      title: "未分类",
      parent_id: null,
      type: "single",
      domain: "thought",
      display_order: -1,
      created_at: 1700000000000,
    });
    categoryIds = new Set((normalizedRows.categories || []).map((row) => row.id));
    thoughtIds = new Set((normalizedRows.thoughts || []).map((row) => row.id));
    normalizedRows.thoughts = (normalizedRows.thoughts || []).map((row) => {
      const parentId = row.parent_id;
      if (
        row.type !== "thought" ||
        (parentId && (categoryIds.has(parentId) || thoughtIds.has(parentId)))
      ) {
        return row;
      }
      return { ...row, parent_id: "cat_thought_uncategorized" };
    });
  }

  const needsPlanningBoard = (normalizedRows.planning_board_items || []).some(
    (row) => row.board_id === planningBoardId,
  );
  if (needsPlanningBoard && !thoughtIds.has(planningBoardId)) {
    normalizedRows.thoughts = [
      ...(normalizedRows.thoughts || []),
      {
        id: planningBoardId,
        title: "规划空间",
        type: "board",
        status: "__planning_board__",
        created_at: 1700000000000,
        updated_at: 1700000000000,
        deleted_at: null,
      },
    ];
  }

  sanitizeBackupRowsForRestore(normalizedRows);

  clearOrder.forEach((table) => {
    if (tableExists(dbPath, table)) {
      execSql(dbPath, `DELETE FROM ${table};`);
    }
  });

  backupTables.forEach((table) => {
    insertRows(dbPath, table, normalizedRows[table] || []);
  });
};

module.exports = {
  addColumnIfMissing,
  applyCurrentSchema,
  applyFixture,
  applyMigrationColumnGuards,
  applyPlanningRuntimeMigrations,
  createTempDb,
  deriveLegacyPlanningProjectionRows,
  ensurePlanningBoardThought,
  ensurePlanningGoalLinksData,
  ensureSqliteBinary,
  execSql,
  extractPlanningBoardId,
  extractStringArray,
  getPlanningBoardCardsData,
  getPlanningBoardLinksData,
  getPlanningGoalsData,
  getPlanningProjectActionsData,
  getPlanningProjectsByGoalData,
  getTableColumns,
  loadRowsByTable,
  queryFirst,
  queryRows,
  readSource,
  removeTempDb,
  restoreRowsByTable,
  sqlLiteral,
  tableExists,
};
