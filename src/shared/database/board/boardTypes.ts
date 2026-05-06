export interface BoardRecord {
  id: string;
  title: string;
  type: "board";
  status?: string | null;
  created_at?: number | null;
  updated_at?: number | null;
}

export interface CategoryBoardSummary {
  categoryId: string;
  categoryTitle: string;
  boardId: string;
  boardTitle: string;
  itemCount: number;
}

export interface BoardThoughtCardRecord {
  id: string;
  title?: string | null;
  parent_id?: string | null;
  board_x?: number | null;
  board_y?: number | null;
  board_group_id?: string | null;
  board_item_origin?: "private" | "imported";
  is_board_projection?: 0 | 1 | boolean;
  board_item_created_at?: number | null;
  board_projection_updated_at?: number | null;
  type?: "thought" | "board";
}

export interface BoardItemCardRecord {
  id: string;
  category_id?: string | null;
  title?: string | null;
  subtitle?: string | null;
  image?: string | null;
  status?: string | null;
  board_x?: number | null;
  board_y?: number | null;
  board_group_id?: string | null;
  board_item_origin?: "category" | "imported";
  board_item_created_at?: number | null;
  board_projection_updated_at?: number | null;
  deleted_at?: number | null;
}

export interface BoardPlanCardRecord {
  id: string;
  type: "goal" | "project" | "habit";
  title: string;
  status?: string | null;
  board_parent_id?: string | null;
  board_x?: number | null;
  board_y?: number | null;
  deleted_at?: number | null;
}

export interface BoardGroupRecord {
  id: string;
  board_id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  category_id?: string | null;
  stage_id?: string | null;
  created_at?: number | null;
}

export interface BoardNoteRecord {
  id: string;
  board_id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  created_at?: number | null;
}

export interface BoardLinkRecord {
  id?: string;
  source_id: string;
  source_type?: string | null;
  target_id: string;
  target_type?: string | null;
  link_origin?: string | null;
  label?: string | null;
  source_port?: string | null;
  target_port?: string | null;
}
