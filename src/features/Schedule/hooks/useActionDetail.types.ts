import type { HabitRecord, PlanRecord } from "@shared/database/contracts";

export type LogRow = {
  date: string;
  value?: number | null;
  unit?: string | null;
  [key: string]: unknown;
};

export type LinkedItem = {
  id: string;
  title?: string | null;
  [key: string]: unknown;
};

export type UserLabel = {
  id?: string;
  color_type?: string | null;
  label?: string | null;
  [key: string]: unknown;
};

export type HabitLike = HabitRecord & {
  unit_template?: string | null;
  location?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  frequency_type?: string | null;
  frequency_value?: string | null;
  unit_template_label?: string | null;
  color_type?: string | null;
  images?: string | null;
  content?: string | null;
};

export type ParentPlanLike = PlanRecord & {
  color_type?: string | null;
};

export type CreateCallback = (
  title: string,
  parentId: string | null,
  startDate: string,
  endDate: string,
  note: string,
  colorType: string,
  unit: string,
  frequencyType: string,
  frequencyValue: string,
  linkedItems: LinkedItem[],
  startTime: string | null,
  endTime: string | null,
  createOptions?: {
    images?: string[] | string | null;
    sourceThoughtId?: string | null;
  } | null,
) => void | Promise<void>;

export type CheckInCallback = (
  planId: string,
  date: string,
  value?: number | null,
  unit?: string | null,
) => void | Promise<void>;

export interface UseActionDetailParams {
  visible: boolean;
  onClose: (afterClose?: () => void) => void;
  habit?: HabitLike | null;
  parentPlan?: ParentPlanLike | null;
  habitLogs?: Set<string> | null;
  linkedItems?: LinkedItem[];
  onCheckIn?: CheckInCallback;
  onUpdate?: () => void;
  onDelete?: (habitId: string) => boolean | void | Promise<boolean | void>;
  onUpdateParent?: (parent: ParentPlanLike | null) => void;
  onUpdateItems?: (items: LinkedItem[]) => void;
  isCreateMode?: boolean;
  onCreate?: CreateCallback;
  initialTime?: string | null;
  initialDate?: string | null;
  initialTitle?: string | null;
  initialContent?: string | null;
  initialImages?: string[] | string | null;
}

export type AppleSyncAction = HabitLike & {
  start_time?: string | null;
  end_time?: string | null;
};
