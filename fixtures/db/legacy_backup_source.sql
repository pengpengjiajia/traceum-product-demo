ALTER TABLE plans ADD COLUMN date TEXT;

INSERT INTO plans (
  id, type, title, content, status, start_date, end_date, created_at, updated_at, parent_id,
  color_type, stage_id, phase, unit_template, frequency_type, start_time, end_time, images,
  board_x, board_y, board_parent_id, deleted_at, date
) VALUES
(
  'goal_backup_runtime', 'goal', '备份目标', '备份恢复目标', 'todo',
  '2026-04-01', '2026-09-01', 1713200000000, 1713200001000, NULL,
  'pure', NULL, 'haze', NULL, 'daily', NULL, NULL, '[]',
  50, 80, NULL, NULL, '2026-04-01'
),
(
  'project_backup_runtime', 'project', '备份项目', '备份恢复项目', 'in_progress',
  '2026-04-02', '2026-06-02', 1713200002000, 1713200003000, 'goal_backup_runtime',
  'growth', 'stage_backup_runtime', 'haze', NULL, 'daily', NULL, NULL, '[]',
  160, 160, NULL, NULL, '2026-04-02'
),
(
  'habit_backup_runtime', 'habit', '备份行动', '备份恢复行动', 'todo',
  '2026-04-03', '2026-04-20', 1713200004000, 1713200005000, 'project_backup_runtime',
  'growth', NULL, 'haze', '次', 'daily', '07:30', '08:15', '["file://habit-runtime.png"]',
  NULL, NULL, NULL, NULL, '2026-04-17'
);

INSERT INTO stages (
  id, plan_id, title, description, status, sort_order, start_date, end_date, created_at, images
) VALUES (
  'stage_backup_runtime',
  'goal_backup_runtime',
  '备份阶段',
  '恢复后仍应保留',
  'active',
  1,
  '2026-04-01',
  '2026-05-15',
  1713200006000,
  '["file://stage-runtime.png"]'
);

INSERT INTO links (
  id, source_id, source_type, target_id, target_type, link_origin, label, created_at
) VALUES (
  'link_backup_runtime',
  'goal_backup_runtime',
  'goal',
  'project_backup_runtime',
  'project',
  'mention',
  NULL,
  1713200007000
);

INSERT INTO habit_logs (
  id, plan_id, date, created_at, value, unit, mood
) VALUES (
  'habit_log_backup_runtime',
  'habit_backup_runtime',
  '2026-04-17',
  1713200008000,
  '1',
  '次',
  3
);
