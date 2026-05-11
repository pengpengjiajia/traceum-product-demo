import { db } from "./core";
import { insertThought } from "./thoughts";
import { insertItem } from "./items";
import { THOUGHT_UNCATEGORIZED_ID, WAREHOUSE_UNCATEGORIZED_ID } from "./categories";
import { hardDeleteThoughtTree } from "./lifecycleCleanup";
import { getTodayDate } from "@shared/utils/date";

import type { GraphNodeRecord, LinkId, SearchNodeResult } from "./relationshipTypes";

const EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL = `
  AND NOT EXISTS (
    SELECT 1 FROM thoughts board_parent
    WHERE board_parent.id = thoughts.parent_id
      AND board_parent.type = 'board'
  )
`;
const EXCLUDE_ACTION_MOMENT_THOUGHTS_SQL = `
  AND NOT EXISTS (
    SELECT 1 FROM links l
    WHERE l.target_id = thoughts.id
      AND l.target_type = 'thought'
      AND l.link_origin = 'action_moment'
  )
`;
const SEARCH_NODE_TYPE_ORDER: Record<string, number> = {
  thought: 0,
  item: 1,
  goal: 2,
  project: 3,
  habit: 4,
  stage: 5,
  category: 6,
};

const normalizeSearchText = (value: unknown): string =>
  String(value || "").trim().toLowerCase();

const getSearchNodeTypeRank = (item?: SearchNodeResult | null): number => {
  const key = item?.type === "plan" ? item?.subtype : item?.type;
  return key ? SEARCH_NODE_TYPE_ORDER[key] ?? 99 : 99;
};

const rankSearchNodes = (
  rows: SearchNodeResult[] | null | undefined,
  query: string,
): SearchNodeResult[] => {
  const normalizedQuery = normalizeSearchText(query);
  return (Array.isArray(rows) ? rows : [])
    .sort((a, b) => {
      const titleRank = (item: SearchNodeResult) => {
        const title = normalizeSearchText(item?.title);
        if (title === normalizedQuery) return 0;
        if (title.startsWith(normalizedQuery)) return 1;
        if (title.includes(normalizedQuery)) return 2;
        return 3;
      };
      return (
        titleRank(a) - titleRank(b) ||
        getSearchNodeTypeRank(a) - getSearchNodeTypeRank(b) ||
        String(a?.title || "").length - String(b?.title || "").length ||
        String(a?.title || "").localeCompare(String(b?.title || ""), "zh-Hans")
      );
    })
    .slice(0, 60);
};

export const getOrCreateNode = async (
  title: string,
  type: "thought" | "item" = "thought",
): Promise<GraphNodeRecord | null> => {
  try {
    if (type === "item") {
      const existingItem = (await db.getFirstAsync(
        "SELECT * FROM items WHERE title = ? AND deleted_at IS NULL",
        title,
      )) as GraphNodeRecord | null;
      if (existingItem) {
        return { ...existingItem, type: "item" };
      }

      const itemId = Date.now().toString();
      await insertItem(WAREHOUSE_UNCATEGORIZED_ID, {
        id: itemId,
        title,
        subtitle: "",
        image: null,
        date: getTodayDate(),
        price: null,
        status: null,
        isStack: false,
        dustyDate: null,
        purchaseReason: "",
        expectedValue: "",
        purchaseTags: [],
        expectedTags: [],
        customFields: [],
        basicProperties: [],
        biography: [],
      });
      return { id: itemId, title, type: "item" };
    }

    const existing = (await db.getFirstAsync(
      `
        SELECT * FROM thoughts
         WHERE title = ?
           AND deleted_at IS NULL
           AND type = 'thought'
           ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
      `,
      title,
    )) as GraphNodeRecord | null;
    if (existing) {
      return { ...existing, type: "thought" };
    }

    const now = Date.now();
    const dateStr = getTodayDate();
    const id = await insertThought(
      title,
      "",
      dateStr,
      [],
      "seed",
      "thought",
      THOUGHT_UNCATEGORIZED_ID,
    );
    return {
      id,
      title,
      type: "thought",
      status: "seed",
      created_at: now,
      updated_at: now,
    };
  } catch (e) {
    console.error("Error getOrCreateNode:", e);
    return null;
  }
};

export const getAllPiles = async (): Promise<GraphNodeRecord[]> => {
  try {
    return (await db.getAllAsync(
      "SELECT * FROM thoughts WHERE type = 'pile' ORDER BY is_pinned DESC, title ASC, updated_at DESC",
    )) as GraphNodeRecord[];
  } catch (e) {
    console.error("Error getAllPiles:", e);
    return [];
  }
};

export const getAllNodes = async (
  parentId?: LinkId | null,
): Promise<GraphNodeRecord[]> => {
  try {
    let query = `SELECT *, (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count,
       (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count,
       (SELECT COUNT(*) FROM links l WHERE l.target_id = thoughts.id) AS backlink_count
       FROM thoughts`;
    const params: LinkId[] = [];

    if (parentId !== undefined) {
      if (parentId === null) {
        query += ` WHERE (parent_id IS NULL OR parent_id = '' OR parent_id = 'cat_thought_uncategorized') AND deleted_at IS NULL
          AND title IS NOT NULL AND TRIM(title) != '' AND title != '\u65e0\u9898' AND title != '\u672a\u5206\u7c7b' AND title != '.'
          ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
          ${EXCLUDE_ACTION_MOMENT_THOUGHTS_SQL}
          AND NOT EXISTS (
            SELECT 1 FROM links l
            WHERE l.source_id = thoughts.id
              AND l.target_type = 'item'
              AND l.link_origin = 'manual'
          )`;
      } else {
        query +=
          ` WHERE parent_id = ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
            ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
            ${EXCLUDE_ACTION_MOMENT_THOUGHTS_SQL}`;
        params.push(String(parentId));
      }
    } else {
      query +=
        ` WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
          ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
          ${EXCLUDE_ACTION_MOMENT_THOUGHTS_SQL}`;
    }

    const thoughts = (await db.getAllAsync(
      query,
      ...params,
    )) as GraphNodeRecord[];
    return thoughts.map((thought) => ({
      ...thought,
      type: thought.type || "thought",
    })).sort((a, b) => {
      const aPinned = Number(a.is_pinned || 0);
      const bPinned = Number(b.is_pinned || 0);
      if (aPinned !== bPinned) return bPinned - aPinned;
      return Number(b.updated_at || 0) - Number(a.updated_at || 0);
    });
  } catch (e) {
    console.error("Error getAllNodes:", e);
    return [];
  }
};

export const searchNodes = async (query: string): Promise<SearchNodeResult[]> => {
  try {
    const trimmedQuery = String(query || "").trim();
    if (!trimmedQuery) return [];
    const sql = `
      SELECT id, title, 'thought' as type, NULL as subtype, NULL as status, NULL as start_date, NULL as end_date FROM thoughts WHERE (title LIKE ? OR content LIKE ?) AND type = 'thought' AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
      ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
      ${EXCLUDE_ACTION_MOMENT_THOUGHTS_SQL}
      UNION
      SELECT id, title, 'item' as type, NULL as subtype, NULL as status, NULL as start_date, NULL as end_date FROM items WHERE (title LIKE ? OR subtitle LIKE ? OR biography LIKE ? OR purchase_reason LIKE ? OR expected_value LIKE ? OR custom_fields LIKE ? OR basic_properties LIKE ?) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'plan' as type, type as subtype, status, start_date, end_date FROM plans WHERE (title LIKE ? OR content LIKE ? OR root_text LIKE ? OR location LIKE ?) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'stage' as type, NULL as subtype, status, start_date, end_date FROM stages WHERE (title LIKE ? OR description LIKE ?) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'category' as type, NULL as subtype, NULL as status, NULL as start_date, NULL as end_date FROM categories WHERE (title LIKE ? OR subtitle LIKE ? OR content LIKE ?) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
    `;
    const wildcard = `%${trimmedQuery}%`;
    const rows = (await db.getAllAsync(
      sql,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
    )) as SearchNodeResult[];
    return rankSearchNodes(rows, trimmedQuery);
  } catch (e) {
    console.error("Error searchNodes:", e);
    return [];
  }
};

export const deleteNode = async (id: LinkId): Promise<void> => {
  try {
    await db.withTransactionAsync(async () => {
      await hardDeleteThoughtTree(db, String(id));
    });
  } catch (e) {
    console.error("Error deleteNode:", e);
    throw e;
  }
};
