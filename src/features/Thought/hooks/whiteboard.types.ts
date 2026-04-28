import type {
  Dispatch,
  MutableRefObject,
  SetStateAction,
} from "react";

import type {
  BoardGroupRecord,
  BoardItemCardRecord,
  BoardLinkRecord,
  BoardNoteRecord,
  BoardPlanCardRecord,
  BoardThoughtCardRecord,
} from "@shared/database/board/boardTypes";
import type {
  PlanningActionMap,
  PlanningBoardCard,
  PlanningBoardLink,
} from "@shared/database/planningProjection.types";

export type WhiteboardBoardType =
  | "thought"
  | "warehouse"
  | "panorama"
  | "legacy_goal";

export type WhiteboardCardId = string;
export type WhiteboardPort = "top" | "right" | "bottom" | "left";
export type WhiteboardLinkTargetType = "thought" | "item" | "plan" | "group";

export interface WhiteboardBoardLike {
  id?: string | null;
}

export interface WhiteboardNavigationLike {
  navigate: (routeName: string, params?: unknown) => void;
}

export interface WhiteboardViewportPosition {
  x: number;
  y: number;
  width?: number | null;
  height?: number | null;
}

export interface WhiteboardGroupFrameMetrics {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type WhiteboardCardPosMap = MutableRefObject<
  Record<string, WhiteboardViewportPosition>
>;

export type WhiteboardCardHeightMap = MutableRefObject<Record<string, number>>;

export interface WhiteboardTempLine {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromCardId?: WhiteboardCardId;
  fromSide?: WhiteboardPort;
}

export interface LatestItemNotePreview {
  title?: string | null;
  content?: string | null;
  created_at?: number | null;
}

export type LatestItemNotesMap = Record<string, LatestItemNotePreview>;

export interface WhiteboardThoughtCard extends BoardThoughtCardRecord {
  content?: string | null;
  date?: string | number | null;
  images?: string | string[] | null;
  color?: string | null;
  status?: string | null;
  created_at?: number | null;
  updated_at?: number | null;
}

export interface WhiteboardEntityCard extends BoardItemCardRecord {
  parent_id?: string | null;
  created_at?: number | null;
  updated_at?: number | null;
}

export interface WhiteboardLegacyPlanCard extends BoardPlanCardRecord {
  content?: string | null;
  stage_id?: string | null;
  start_date?: string | number | null;
  end_date?: string | number | null;
  created_at?: number | null;
  updated_at?: number | null;
  images?: string | string[] | null;
  color_type?: string | null;
}

export type WhiteboardPlanCard = WhiteboardLegacyPlanCard | PlanningBoardCard;
export type WhiteboardLink = BoardLinkRecord | PlanningBoardLink;
export type WhiteboardGroup = BoardGroupRecord;
export type WhiteboardNote = BoardNoteRecord;
export type WhiteboardPanoramaActionsMap = PlanningActionMap;

export type WhiteboardStateSetter<T> = Dispatch<SetStateAction<T>>;

export interface WhiteboardSavedBioItem {
  id: string;
  title?: string | null;
  content?: string | null;
  date?: string | number | null;
  images?: string[] | null;
  color?: string | null;
  tag_label?: string | null;
  tagLabel?: string | null;
}

export interface WhiteboardBestPortsResult {
  sp: WhiteboardPort;
  tp: WhiteboardPort;
}

export interface WhiteboardDragSnapshotEntry {
  x: number;
  y: number;
}

export type WhiteboardDragSnapshotMap = Record<
  string,
  WhiteboardDragSnapshotEntry
>;

export interface WhiteboardGroupDragPreview {
  groupId: string;
  dx: number;
  dy: number;
  thoughtIds: string[];
  entityIds: string[];
  planIds: string[];
}
