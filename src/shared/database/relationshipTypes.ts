export type LinkOrigin =
  | "mention"
  | "manual"
  | "plant"
  | "whiteboard"
  | "upgrade"
  | "system"
  | "auto_goal_project"
  | "action_moment"
  | "unknown";

export const LINK_ORIGINS: readonly LinkOrigin[] = [
  "mention",
  "manual",
  "plant",
  "whiteboard",
  "upgrade",
  "system",
  "auto_goal_project",
  "action_moment",
  "unknown",
];

export const isLinkOrigin = (value: unknown): value is LinkOrigin =>
  typeof value === "string" && LINK_ORIGINS.includes(value as LinkOrigin);

export type LinkEntityType =
  | "thought"
  | "diary"
  | "item"
  | "plan"
  | "goal"
  | "project"
  | "habit"
  | "stage"
  | "category"
  | "node"
  | "concept"
  | "group";

export type LinkId = string | number;

export interface LinkRecord {
  id: string;
  source_id: string;
  source_type: LinkEntityType;
  target_id: string;
  target_type: LinkEntityType;
  link_origin: LinkOrigin;
  label?: string | null;
  created_at?: number | null;
  source_port?: string | null;
  target_port?: string | null;
}

export interface LinkEndpoint {
  id: string;
  type: LinkEntityType;
}

export interface GraphNodeRecord {
  id: LinkId;
  title: string;
  type: LinkEntityType;
  subtype?: LinkEntityType | null;
  status?: string | null;
  created_at?: number | null;
  updated_at?: number | null;
  child_count?: number;
  log_count?: number;
  backlink_count?: number;
  is_pinned?: number | boolean | null;
  [key: string]: unknown;
}

export interface SearchNodeResult {
  id: LinkId;
  title: string | null;
  type: "thought" | "item" | "plan" | "stage" | "category";
  subtype: LinkEntityType | null;
  status?: string | null;
  start_date?: string | null;
  end_date?: string | null;
}

export interface BacklinkRecord {
  id: string;
  title: string | null;
  content: string | null;
  date: string | null;
  created_at: number | null;
  updated_at: number | null;
  source_type: LinkEntityType;
  images?: string | null;
  type?: string | null;
}

export interface LinkedPlanRecord {
  id: string;
  title: string | null;
  type: "goal" | "project" | "habit" | "plan";
  status: string | null;
  created_at: number | null;
}
