import type { GoalRecord, ProjectRecord } from "@shared/database/contracts";

export type NavigationLike = {
  navigate: (screen: string, params?: Record<string, unknown>) => void;
};

export type ThoughtLike = {
  id: string;
  title?: string | null;
  content?: string | null;
  [key: string]: unknown;
};

export type StageThoughtProjectGroup = {
  project: ProjectRecord;
  thoughts: ThoughtLike[];
};

export type StageThoughtGroup = {
  stage: { id: string; title: string };
  projectThoughts: StageThoughtProjectGroup[];
};

export type GoalLike = GoalRecord & {
  root_thought_id?: string | null;
  content?: string | null;
};

export interface UseVisionDetailParams {
  goal: GoalLike | null;
  visible: boolean;
  onClose?: (afterClose?: () => void) => void;
  onUpdate?: () => void;
  onOpenPlan?: (project: ProjectRecord) => void;
  onDelete?: (goalId: string) => void;
  nativeStack?: boolean;
}

export interface VisionBioItem {
  id: string;
  title: string;
  content: string;
  date: string;
  images: string[];
  type?: string;
}

export type LoadProjectBacklinksFn = (projectId: string) => Promise<ThoughtLike[]>;

export type GroupedProjectsResult = {
  grouped: Record<string, ProjectRecord[]>;
  orphans: ProjectRecord[];
};
