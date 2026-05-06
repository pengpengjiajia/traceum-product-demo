export type BackupTableName =
  | "categories"
  | "items"
  | "thoughts"
  | "thought_logs"
  | "moment_meta"
  | "links"
  | "plans"
  | "stages"
  | "goal_milestones"
  | "habit_logs"
  | "plan_logs"
  | "item_logs"
  | "habit_items"
  | "focus_sessions"
  | "board_groups"
  | "board_notes"
  | "planning_board_items"
  | "board_thought_items"
  | "board_item_items"
  | "color_labels"
  | "field_templates"
  | "detail_templates";

export type BackupAppSettings = Record<string, string | null>;

export type BackupRow = Record<string, unknown>;

export type BackupRowsByTable = Record<BackupTableName, BackupRow[]>;

export interface BackupPayloadData extends BackupRowsByTable {
  imagesBase64: Record<string, string>;
  appSettings: BackupAppSettings;
}

export interface BackupPayload {
  version: number;
  timestamp: number;
  data: BackupPayloadData;
}

export interface BackupFileExportResult {
  filePath: string;
  fileName: string;
  sizeBytes: number;
}
