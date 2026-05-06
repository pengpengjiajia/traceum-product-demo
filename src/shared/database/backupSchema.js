export const BACKUP_SCHEMA_VERSION = 14;

export const BACKUP_APP_SETTINGS_KEYS = [
  "user_theme_preference",
  "user_theme_preference_source",
  "apple_sync_calendar",
  "apple_sync_reminders",
  "uncategorized_sediment_days",
  "user_wallpaper_id",
  "user_wallpaper_source",
  "custom_wallpaper_colors",
];

export const NON_BACKUP_DATABASE_TABLES = ["links_new", "migration_meta"];

export const PERSISTED_DATABASE_TABLES = [
  "categories",
  "items",
  "thoughts",
  "thought_logs",
  "moment_meta",
  "links",
  "plans",
  "stages",
  "goal_milestones",
  "habit_logs",
  "plan_logs",
  "item_logs",
  "habit_items",
  "focus_sessions",
  "board_groups",
  "board_notes",
  "planning_board_items",
  "board_thought_items",
  "board_item_items",
  "color_labels",
  "field_templates",
  "detail_templates",
];

export const BACKUP_TABLES = [
  "categories",
  "items",
  "thoughts",
  "thought_logs",
  "moment_meta",
  "links",
  "plans",
  "stages",
  "goal_milestones",
  "habit_logs",
  "plan_logs",
  "item_logs",
  "habit_items",
  "focus_sessions",
  "board_groups",
  "board_notes",
  "planning_board_items",
  "board_thought_items",
  "board_item_items",
  "color_labels",
  "field_templates",
  "detail_templates",
];

export const BACKUP_CLEAR_ORDER = [
  "board_notes",
  "board_item_items",
  "board_thought_items",
  "board_groups",
  "planning_board_items",
  "habit_items",
  "item_logs",
  "plan_logs",
  "habit_logs",
  "goal_milestones",
  "stages",
  "focus_sessions",
  "moment_meta",
  "thought_logs",
  "links",
  "plans",
  "thoughts",
  "items",
  "categories",
  "color_labels",
  "field_templates",
  "detail_templates",
];

export const BACKUP_JSON_IMAGE_FIELDS = {
  categories: ["images"],
  thoughts: ["images"],
  thought_logs: ["images"],
  plans: ["images"],
  stages: ["images"],
  plan_logs: ["images"],
  item_logs: ["images"],
};

export const BACKUP_FILE_IMAGE_FIELDS = {
  items: ["image"],
};
