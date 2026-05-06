import type { GoalRecord, ProjectRecord } from "@shared/database/contracts";

export type NavigationLike = {
  navigate: (screen: string, params?: Record<string, unknown>) => void;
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
  onDelete?: (goalId: string) => boolean | void | Promise<boolean | void>;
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
