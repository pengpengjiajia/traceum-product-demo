PRAGMA journal_mode = DELETE;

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

INSERT INTO plans (
  id, type, title, content, status, start_date, end_date, created_at, updated_at, parent_id,
  color_type, phase, unit_template, frequency_type, start_time, end_time, images, board_x,
  board_y, board_parent_id
) VALUES
(
  'goal_runtime_panorama', 'goal', '规划目标', '从旧库迁移过来的目标', 'todo',
  '2026-04-01', '2026-08-01', 1713100000000, 1713100001000, NULL,
  'pure', 'haze', NULL, 'daily', NULL, NULL, '[]', 120, 80, NULL
),
(
  'project_runtime_panorama', 'project', '规划项目', '旧项目', 'in_progress',
  '2026-04-05', '2026-07-01', 1713100002000, 1713100003000, 'goal_runtime_panorama',
  'health', 'haze', NULL, 'daily', NULL, NULL, '[]', 360, 120, NULL
),
(
  'habit_runtime_panorama', 'habit', '规划行动', '旧行动', 'todo',
  '2026-04-06', '2026-04-30', 1713100004000, 1713100005000, 'project_runtime_panorama',
  'health', 'haze', '次', 'daily', '09:00', '10:00', '[]', NULL, NULL, NULL
);

INSERT INTO links (
  id, source_id, source_type, target_id, target_type, link_origin, label, created_at
) VALUES (
  'link_runtime_plan_types',
  'goal_runtime_panorama',
  'plan',
  'project_runtime_panorama',
  'plan',
  'mention',
  NULL,
  1713100006000
);
