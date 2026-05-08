PRAGMA journal_mode = DELETE;

CREATE TABLE thoughts (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT,
  content TEXT,
  status TEXT,
  created_at INTEGER,
  updated_at INTEGER,
  color TEXT,
  date TEXT,
  images TEXT,
  type TEXT DEFAULT 'thought',
  parent_id TEXT,
  is_pinned INTEGER DEFAULT 0,
  sort_order INTEGER,
  chapter_id TEXT,
  board_x REAL,
  board_y REAL,
  board_group_id TEXT
);

CREATE TABLE items (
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
  board_x REAL,
  board_y REAL
);

CREATE TABLE plans (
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
  board_parent_id TEXT
);

CREATE TABLE links (
  id TEXT PRIMARY KEY NOT NULL,
  source_id TEXT NOT NULL,
  source_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  link_origin TEXT NOT NULL DEFAULT 'unknown',
  label TEXT,
  created_at INTEGER,
  UNIQUE(source_id, target_id, link_origin)
);

CREATE TABLE stages (
  id TEXT PRIMARY KEY NOT NULL,
  plan_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'future',
  created_at INTEGER
);

CREATE TABLE board_groups (
  id TEXT PRIMARY KEY NOT NULL,
  board_id TEXT NOT NULL,
  title TEXT DEFAULT '',
  x REAL DEFAULT 0,
  y REAL DEFAULT 0,
  width REAL DEFAULT 300,
  height REAL DEFAULT 200,
  created_at INTEGER
);

INSERT INTO thoughts (
  id, title, content, status, created_at, updated_at, color, date, images,
  type, parent_id, is_pinned, sort_order, chapter_id, board_x, board_y, board_group_id
) VALUES (
  'th_legacy_runtime', '旧想法', '保留旧内容', 'seed', 1713000000000, 1713000001000,
  '#8899aa', '2026-04-10', '[]', 'thought', NULL, 0, 1, NULL, NULL, NULL, NULL
);

INSERT INTO items (
  id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack,
  biography, created_at, updated_at, dusty_date, display_order, is_pinned, type, author,
  link, purchase_reason, expected_value, purchase_tags, expected_tags, cooling_off_date,
  custom_fields, basic_properties, board_x, board_y
) VALUES (
  'item_legacy_runtime', NULL, NULL, '旧实体', '', NULL, '2026-04-11', NULL, 'active', 0,
  '', 1713000002000, 1713000003000, NULL, 0, 0, 'physical', NULL,
  NULL, NULL, NULL, NULL, NULL, NULL,
  NULL, NULL, NULL, NULL
);

INSERT INTO plans (
  id, type, title, content, status, start_date, end_date, created_at, updated_at, parent_id,
  target_value, color_type, custom_color, stage_id, phase, unit_template, frequency_type,
  frequency_value, start_time, end_time, images, root_text, root_thought_id, root_item_id,
  farewell_reflection, apple_event_id, apple_reminder_id, location, board_id, board_x,
  board_y, board_parent_id
) VALUES (
  'goal_legacy_runtime', 'goal', '旧目标', '旧目标内容', 'todo', '2026-04-01', '2026-05-01',
  1713000004000, 1713000005000, NULL, 0, 'pure', NULL, NULL, 'haze', NULL, 'daily',
  NULL, NULL, NULL, '[]', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 10, 20, NULL
);

INSERT INTO links (
  id, source_id, source_type, target_id, target_type, link_origin, label, created_at
) VALUES (
  'link_legacy_runtime', 'goal_legacy_runtime', 'goal', 'th_legacy_runtime', 'thought',
  'mention', NULL, 1713000006000
);

INSERT INTO stages (
  id, plan_id, title, description, status, created_at
) VALUES (
  'stage_legacy_runtime', 'goal_legacy_runtime', '旧阶段', '旧阶段描述', 'active', 1713000007000
);
