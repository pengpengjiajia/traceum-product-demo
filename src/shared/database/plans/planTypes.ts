export type PlanKind = "goal" | "project" | "habit";

export type PlanStatus =
  | "todo"
  | "in_progress"
  | "done"
  | "farewell"
  | "active"
  | "overachieved"
  | string;

export type FrequencyType =
  | "none"
  | "daily"
  | "weekly"
  | "interval"
  | string;

export interface PlanRecord {
  id: string;
  type: PlanKind;
  title: string;
  content?: string | null;
  status?: PlanStatus | null;
  parent_id?: string | null;
  stage_id?: string | null;
  color_type?: string | null;
  frequency_type?: FrequencyType | null;
  frequency_value?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  date?: string | null;
  images?: string | string[] | null;
  board_id?: string | null;
  board_parent_id?: string | null;
  board_x?: number | null;
  board_y?: number | null;
  deleted_at?: number | null;
  created_at?: number | null;
  updated_at?: number | null;
  [key: string]: unknown;
}

export interface GoalRecord extends PlanRecord {
  type: "goal";
}

export interface ProjectRecord extends PlanRecord {
  type: "project";
  total_tasks?: number;
  completed_tasks?: number;
}

export interface HabitRecord extends PlanRecord {
  type: "habit";
  isCheckedToday?: boolean;
  streak?: number;
}

export interface StageRecord {
  id: string;
  plan_id: string;
  title: string;
  description?: string | null;
  status?: string | null;
  sort_order?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  images?: string | string[] | null;
  created_at?: number | null;
  [key: string]: unknown;
}

export interface GoalMilestoneRecord {
  id: string;
  plan_id: string;
  title?: string | null;
  content?: string | null;
  type?: string | null;
  created_at?: number | null;
  updated_at?: number | null;
  [key: string]: unknown;
}

export interface PlanIdRow {
  id: string;
}
