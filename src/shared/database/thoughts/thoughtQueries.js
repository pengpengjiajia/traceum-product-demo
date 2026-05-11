import { db } from "../core";

const SEARCHABLE_THOUGHTS_WHERE = `
  type = 'thought'
  AND deleted_at IS NULL
  AND title IS NOT NULL
  AND TRIM(title) != ''
  AND title != '无题'
  AND title != '未分类'
  AND title != '.'
  AND NOT EXISTS (
    SELECT 1 FROM thoughts board_parent
    WHERE board_parent.id = thoughts.parent_id
      AND board_parent.type = 'board'
  )
  AND NOT EXISTS (
    SELECT 1 FROM links l
    WHERE l.target_id = thoughts.id
      AND l.target_type = 'thought'
      AND l.link_origin = 'action_moment'
  )
`;

export const searchThoughts = async (query) => {
  if (!query || query.trim() === "") {
    return await db.getAllAsync(
      `SELECT * FROM thoughts WHERE ${SEARCHABLE_THOUGHTS_WHERE} ORDER BY updated_at DESC LIMIT 50`,
    );
  }
  return await db.getAllAsync(
    `
      SELECT * FROM thoughts
       WHERE (title LIKE ? OR content LIKE ?)
         AND ${SEARCHABLE_THOUGHTS_WHERE}
       ORDER BY updated_at DESC
       LIMIT 30
    `,
    `%${query}%`,
    `%${query}%`,
  );
};

export const searchThoughtHomeCards = async (query, limit = 60) => {
  const trimmedQuery = query?.trim();
  if (!trimmedQuery) return [];

  const safeLimit = Math.max(1, Number(limit) || 60);
  const wildcard = `%${trimmedQuery}%`;
  return await db.getAllAsync(
    `
      SELECT *,
             (SELECT COUNT(*)
                FROM thoughts child
               WHERE child.parent_id = thoughts.id
                 AND child.deleted_at IS NULL
                 AND COALESCE(child.type, 'thought') = 'thought') AS child_count,
             (SELECT COUNT(*)
                FROM thought_logs tl
               WHERE tl.thought_id = thoughts.id) AS log_count,
             (SELECT COUNT(*)
                FROM links l
               WHERE l.target_id = thoughts.id) AS backlink_count
        FROM thoughts
       WHERE (title LIKE ? OR content LIKE ?)
         AND COALESCE(type, 'thought') IN ('thought', 'pile')
         AND deleted_at IS NULL
         AND title IS NOT NULL
         AND TRIM(title) != ''
         AND title != '无题'
         AND title != '未分类'
         AND title != '.'
         AND NOT EXISTS (
           SELECT 1 FROM thoughts board_parent
            WHERE board_parent.id = thoughts.parent_id
              AND board_parent.type = 'board'
         )
       ORDER BY is_pinned DESC, updated_at DESC, created_at DESC
       LIMIT ${safeLimit}
    `,
    wildcard,
    wildcard,
  );
};

export const getThoughtsLinkedToPlans = async () => {
  try {
    const rows = await db.getAllAsync(`
      SELECT t.id, t.title, t.content, t.updated_at,
             p.id AS plan_id, p.title AS plan_title, p.type AS plan_type
      FROM links l
      JOIN thoughts t ON l.source_id = t.id
      JOIN plans p ON l.target_id = p.id
      WHERE l.source_type = 'thought' AND l.target_type IN ('goal','project','habit')
        AND p.status != 'done' AND p.status != 'farewell'
      ORDER BY t.updated_at DESC
      LIMIT 15
    `);

    const grouped = {};
    for (const row of rows) {
      if (!grouped[row.plan_id]) {
        grouped[row.plan_id] = {
          planId: row.plan_id,
          planTitle: row.plan_title,
          planType: row.plan_type,
          thoughts: [],
        };
      }
      grouped[row.plan_id].thoughts.push({
        id: row.id,
        title: row.title,
        content: row.content,
        updated_at: row.updated_at,
      });
    }
    return Object.values(grouped);
  } catch (e) {
    console.error("getThoughtsLinkedToPlans failed:", e);
    return [];
  }
};

export const getPinnedPilesWithChildren = async () => {
  try {
    const piles = await db.getAllAsync(`
      SELECT pile.id, pile.title, pile.type, pile.is_pinned,
             COUNT(child.id) AS child_count,
             MAX(child.updated_at) AS latest_update
      FROM thoughts pile
      LEFT JOIN thoughts child ON child.parent_id = pile.id
      WHERE (pile.type = 'pile' OR pile.type = 'board')
        AND pile.is_pinned = 1
        AND pile.deleted_at IS NULL
      GROUP BY pile.id
      ORDER BY latest_update DESC
    `);
    if (!piles?.length) return [];

    const result = [];
    for (const pile of piles) {
      const children = await db.getAllAsync(
        "SELECT id, title, content, updated_at, board_x, board_y FROM thoughts WHERE parent_id = ? AND type = 'thought' ORDER BY updated_at DESC LIMIT 20",
        pile.id,
      );
      result.push({ ...pile, recentChildren: children });
    }
    return result;
  } catch (e) {
    console.error("getPinnedPilesWithChildren failed:", e);
    return [];
  }
};

export const getAllNonDiaryPiles = async () => {
  try {
    return (
      (await db.getAllAsync(`
        SELECT pile.id, pile.title, pile.is_pinned,
               COUNT(child.id) AS child_count
        FROM thoughts pile
        LEFT JOIN thoughts child ON child.parent_id = pile.id
        WHERE pile.type = 'pile'
        GROUP BY pile.id
        ORDER BY pile.is_pinned DESC, pile.updated_at DESC
      `)) || []
    );
  } catch (e) {
    console.error("getAllNonDiaryPiles failed:", e);
    return [];
  }
};
