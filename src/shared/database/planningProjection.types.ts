import type { GoalRecord, HabitRecord, ProjectRecord } from "./plans/planTypes";

export interface PlanningGoalRecord extends GoalRecord {
  type: "goal";
  board_x?: number | null;
  board_y?: number | null;
}

export interface PlanningProjectRecord extends ProjectRecord {
  type: "project";
  board_x?: number | null;
  board_y?: number | null;
}

export type PlanningActionRecord = Pick<HabitRecord, "id" | "title" | "status">;

export interface PlanningProjectionRecord {
  board_id: string;
  plan_id: string;
  x: number;
  y: number;
  created_at?: number | null;
  updated_at?: number | null;
}

export type PlanningBoardCard = PlanningGoalRecord | PlanningProjectRecord;

export type PlanningActionMap = Record<string, PlanningActionRecord[]>;

export interface PlanningBoardLink {
  source_id: string;
  target_id: string;
  label?: string | null;
  source_port?: string | null;
  target_port?: string | null;
}
