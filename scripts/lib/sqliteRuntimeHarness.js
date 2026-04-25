const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const rootDir = process.cwd();
const SQLITE_BINARY = "sqlite3";
const CURRENT_DDL_PATH = "src/shared/database/schema/databaseDdl.js";
const CURRENT_INDEX_PATH = "src/shared/database/schema/databaseIndexes.js";
const MIGRATION_PATH = "src/shared/database/migrations/runCoreMigrations.js";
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
  const source = readSource(MIGRATION_PATH);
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
           AND target_id = ${sqlLiteral(targetId)}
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
  if (cards.length === 0) {
    return [];
  }

  const cardIds = cards.map((card) => sqlLiteral(`plan_${card.id}`));
  const inList = cardIds.join(", ");
  return queryRows(
    dbPath,
    `
    SELECT source_id, target_id, label, source_port, target_port
      FROM links
     WHERE source_id IN (${inList}) OR target_id IN (${inList})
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

const restoreRowsByTable = (dbPath, rowsByTable) => {
  const backupTables = extractStringArray(BACKUP_SCHEMA_PATH, "BACKUP_TABLES");
  const clearOrder = extractStringArray(BACKUP_SCHEMA_PATH, "BACKUP_CLEAR_ORDER");
  const planningBoardId = extractPlanningBoardId();
  const normalizedRows = Object.fromEntries(
    backupTables.map((table) => [table, Array.isArray(rowsByTable?.[table]) ? rowsByTable[table] : []]),
  );

  addColumnIfMissing(dbPath, "plans", "date", "TEXT");
  addColumnIfMissing(dbPath, "plans", "images", "TEXT");

  if ((normalizedRows.planning_board_items || []).length === 0) {
    normalizedRows.planning_board_items = deriveLegacyPlanningProjectionRows(
      normalizedRows.plans || [],
      planningBoardId,
    );
  }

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
