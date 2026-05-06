export const DATABASE_DDL_SQL = `
  PRAGMA journal_mode = WAL;

  -- 实体系统
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    parent_id TEXT,
    subtitle TEXT,
    type TEXT DEFAULT 'single',
    content TEXT,
    images TEXT,
    date TEXT,
    created_at INTEGER,
    display_order INTEGER DEFAULT 0,
    domain TEXT DEFAULT 'warehouse',
    board_id TEXT
  );

  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT,
    parent_id TEXT,
    title TEXT,
    subtitle TEXT,
    image TEXT,
    date TEXT,
    price TEXT,
    status TEXT,
    is_stack INTEGER DEFAULT 0,
    biography TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    dusty_date TEXT,
    display_order INTEGER DEFAULT 0,
    is_pinned INTEGER DEFAULT 0,
    type TEXT DEFAULT 'physical',
    author TEXT,
    link TEXT,
    purchase_reason TEXT,
    expected_value TEXT,
    purchase_tags TEXT,
    expected_tags TEXT,
    cooling_off_date TEXT,
    custom_fields TEXT,
    basic_properties TEXT,
    detail_template_id TEXT,
    uncategorized_since INTEGER,
    board_x REAL,
    board_y REAL,
    deleted_at INTEGER DEFAULT NULL
  );

  -- 想法系统
  CREATE TABLE IF NOT EXISTS thoughts (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT,
    content TEXT,
    status TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    color TEXT,
    tag_label TEXT,
    date TEXT,
    images TEXT,
    type TEXT DEFAULT 'thought',
    parent_id TEXT,
    is_pinned INTEGER DEFAULT 0,
    sort_order INTEGER,
    chapter_id TEXT,
    board_x REAL,
    board_y REAL,
    board_group_id TEXT,
    deleted_at INTEGER DEFAULT NULL
  );

  CREATE TABLE IF NOT EXISTS thought_logs (
    id TEXT PRIMARY KEY NOT NULL,
    thought_id TEXT,
    content TEXT,
    date TEXT,
    images TEXT,
    created_at INTEGER,
    title TEXT
  );

  CREATE TABLE IF NOT EXISTS moment_meta (
    thought_id TEXT PRIMARY KEY NOT NULL,
    action_id TEXT,
    time_point TEXT NOT NULL,
    mood INTEGER,
    date TEXT NOT NULL,
    FOREIGN KEY (thought_id) REFERENCES thoughts(id) ON DELETE CASCADE
  );

  -- 关系图谱
  CREATE TABLE IF NOT EXISTS links (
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

  -- 规划系统
  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    status TEXT DEFAULT 'todo',
    start_date TEXT,
    end_date TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    parent_id TEXT,
    target_value INTEGER DEFAULT 0,
    color_type TEXT DEFAULT 'pure',
    custom_color TEXT,
    stage_id TEXT,
    phase TEXT DEFAULT 'haze',
    unit_template TEXT,
    frequency_type TEXT DEFAULT 'daily',
    frequency_value TEXT,
    start_time TEXT,
    end_time TEXT,
    images TEXT,
    root_text TEXT,
    root_thought_id TEXT,
    root_item_id TEXT,
    farewell_reflection TEXT,
    apple_event_id TEXT,
    apple_reminder_id TEXT,
    location TEXT,
    board_id TEXT,
    board_x REAL,
    board_y REAL,
    board_parent_id TEXT,
    deleted_at INTEGER DEFAULT NULL
  );

  CREATE TABLE IF NOT EXISTS stages (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'future',
    sort_order INTEGER DEFAULT 0,
    start_date TEXT,
    end_date TEXT,
    created_at INTEGER,
    images TEXT
  );

  CREATE TABLE IF NOT EXISTS goal_milestones (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL,
    title TEXT NOT NULL,
    is_completed INTEGER DEFAULT 0,
    target_date TEXT,
    start_date TEXT,
    end_date TEXT,
    type TEXT DEFAULT 'milestone',
    root_vision_id TEXT,
    created_at INTEGER
  );

  -- 日志系统
  CREATE TABLE IF NOT EXISTS habit_logs (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL,
    date TEXT NOT NULL,
    created_at INTEGER,
    value TEXT,
    unit TEXT,
    mood INTEGER,
    UNIQUE(plan_id, date)
  );

  CREATE TABLE IF NOT EXISTS plan_logs (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL,
    content TEXT,
    date TEXT,
    images TEXT,
    created_at INTEGER,
    log_type TEXT DEFAULT 'manual'
  );

  CREATE TABLE IF NOT EXISTS item_logs (
    id TEXT PRIMARY KEY NOT NULL,
    item_id TEXT NOT NULL,
    action_type TEXT,
    related_id TEXT,
    content TEXT,
    date TEXT,
    created_at INTEGER,
    title TEXT,
    value TEXT,
    unit TEXT,
    images TEXT,
    habit_id TEXT
  );

  -- 关联表
  CREATE TABLE IF NOT EXISTS habit_items (
    id TEXT PRIMARY KEY NOT NULL,
    habit_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    created_at INTEGER,
    unit TEXT,
    UNIQUE(habit_id, item_id)
  );

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT,
    date TEXT NOT NULL,
    duration INTEGER NOT NULL,
    target_duration INTEGER,
    mode TEXT DEFAULT 'stopwatch',
    note TEXT,
    created_at INTEGER
  );

  -- 白板系统
  CREATE TABLE IF NOT EXISTS board_groups (
    id TEXT PRIMARY KEY NOT NULL,
    board_id TEXT NOT NULL,
    title TEXT DEFAULT '',
    x REAL DEFAULT 0,
    y REAL DEFAULT 0,
    width REAL DEFAULT 300,
    height REAL DEFAULT 200,
    created_at INTEGER,
    category_id TEXT,
    stage_id TEXT
  );

  CREATE TABLE IF NOT EXISTS board_notes (
    id TEXT PRIMARY KEY NOT NULL,
    board_id TEXT NOT NULL,
    text TEXT DEFAULT '',
    x REAL DEFAULT 0,
    y REAL DEFAULT 0,
    color TEXT DEFAULT 'yellow',
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS planning_board_items (
    board_id TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    created_at INTEGER,
    updated_at INTEGER,
    PRIMARY KEY (board_id, plan_id)
  );

  CREATE TABLE IF NOT EXISTS board_thought_items (
    board_id TEXT NOT NULL,
    thought_id TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    board_group_id TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    PRIMARY KEY (board_id, thought_id)
  );

  CREATE TABLE IF NOT EXISTS board_item_items (
    board_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    board_group_id TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    PRIMARY KEY (board_id, item_id)
  );

  -- 配置表
  CREATE TABLE IF NOT EXISTS color_labels (
    key TEXT PRIMARY KEY NOT NULL,
    color TEXT NOT NULL,
    label TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS field_templates (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    preset_tags TEXT,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS detail_templates (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    info_fields TEXT,
    custom_blocks TEXT,
    created_at INTEGER
  );

  -- 系统迁移记录：不属于用户数据，不参与备份。
  CREATE TABLE IF NOT EXISTS migration_meta (
    key TEXT PRIMARY KEY NOT NULL,
    executed_at INTEGER NOT NULL
  );
`;
