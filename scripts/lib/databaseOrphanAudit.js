const { queryFirst } = require("./sqliteRuntimeHarness");

const VALID_LINK_ORIGINS = [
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

const validNodeCte = `
  WITH valid_nodes(id) AS (
    SELECT id FROM thoughts
    UNION SELECT id FROM items
    UNION SELECT 'entity_' || id FROM items
    UNION SELECT id FROM plans
    UNION SELECT 'plan_' || id FROM plans
    UNION SELECT id FROM stages
    UNION SELECT id FROM categories
    UNION SELECT 'group_' || id FROM board_groups
  )
`;

const ORPHAN_CHECKS = [
  {
    label: "links_missing_source",
    sql: `
      ${validNodeCte}
      SELECT COUNT(*) AS count
        FROM links l
       WHERE NOT EXISTS (SELECT 1 FROM valid_nodes n WHERE n.id = l.source_id)
    `,
  },
  {
    label: "links_missing_target",
    sql: `
      ${validNodeCte}
      SELECT COUNT(*) AS count
        FROM links l
       WHERE NOT EXISTS (SELECT 1 FROM valid_nodes n WHERE n.id = l.target_id)
    `,
  },
  {
    label: "links_unknown_origin",
    sql: `
      SELECT COUNT(*) AS count
        FROM links
       WHERE link_origin NOT IN (${VALID_LINK_ORIGINS.map((origin) => `'${origin}'`).join(", ")})
    `,
  },
  {
    label: "links_legacy_encoded_type",
    sql: `
      SELECT COUNT(*) AS count
        FROM links
       WHERE source_type LIKE '%\\_%' ESCAPE '\\'
          OR target_type LIKE '%\\_%' ESCAPE '\\'
    `,
  },
  {
    label: "categories_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM categories c
       WHERE c.parent_id IS NOT NULL
         AND c.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories parent WHERE parent.id = c.parent_id)
    `,
  },
  {
    label: "thought_logs_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM thought_logs tl
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = tl.thought_id)
    `,
  },
  {
    label: "moment_meta_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM moment_meta mm
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = mm.thought_id)
    `,
  },
  {
    label: "moment_meta_missing_action",
    sql: `
      SELECT COUNT(*) AS count
        FROM moment_meta mm
       WHERE mm.action_id IS NOT NULL
         AND mm.action_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = mm.action_id)
    `,
  },
  {
    label: "habit_logs_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_logs h
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = h.plan_id)
    `,
  },
  {
    label: "plan_logs_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM plan_logs pl
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = pl.plan_id)
    `,
  },
  {
    label: "focus_sessions_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM focus_sessions fs
       WHERE fs.plan_id IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = fs.plan_id)
    `,
  },
  {
    label: "goal_milestones_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM goal_milestones gm
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = gm.plan_id)
    `,
  },
  {
    label: "stages_missing_goal",
    sql: `
      SELECT COUNT(*) AS count
        FROM stages s
       WHERE NOT EXISTS (
         SELECT 1 FROM plans p WHERE p.id = s.plan_id AND p.type = 'goal'
       )
    `,
  },
  {
    label: "habit_items_missing_habit",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_items hi
       WHERE NOT EXISTS (
         SELECT 1 FROM plans p WHERE p.id = hi.habit_id AND p.type = 'habit'
       )
    `,
  },
  {
    label: "habit_items_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM habit_items hi
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = hi.item_id)
    `,
  },
  {
    label: "item_logs_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = il.item_id)
    `,
  },
  {
    label: "item_logs_missing_related_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE il.related_id IS NOT NULL
         AND il.related_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = il.related_id)
    `,
  },
  {
    label: "item_logs_missing_habit",
    sql: `
      SELECT COUNT(*) AS count
        FROM item_logs il
       WHERE il.habit_id IS NOT NULL
         AND il.habit_id != ''
         AND NOT EXISTS (
           SELECT 1 FROM plans p WHERE p.id = il.habit_id AND p.type = 'habit'
         )
    `,
  },
  {
    label: "planning_board_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM planning_board_items pbi
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = pbi.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "planning_board_items_missing_plan",
    sql: `
      SELECT COUNT(*) AS count
        FROM planning_board_items pbi
       WHERE NOT EXISTS (SELECT 1 FROM plans p WHERE p.id = pbi.plan_id)
    `,
  },
  {
    label: "board_thought_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bti.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_thought_items_missing_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = bti.thought_id)
    `,
  },
  {
    label: "board_thought_items_missing_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_thought_items bti
       WHERE bti.board_group_id IS NOT NULL
         AND bti.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = bti.board_group_id)
    `,
  },
  {
    label: "board_item_items_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bii.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_item_items_missing_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.id = bii.item_id)
    `,
  },
  {
    label: "board_item_items_missing_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_item_items bii
       WHERE bii.board_group_id IS NOT NULL
         AND bii.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = bii.board_group_id)
    `,
  },
  {
    label: "board_groups_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bg.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "board_groups_missing_category",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE bg.category_id IS NOT NULL
         AND bg.category_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = bg.category_id)
    `,
  },
  {
    label: "board_groups_missing_stage",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_groups bg
       WHERE bg.stage_id IS NOT NULL
         AND bg.stage_id != ''
         AND NOT EXISTS (SELECT 1 FROM stages s WHERE s.id = bg.stage_id)
    `,
  },
  {
    label: "board_notes_missing_board",
    sql: `
      SELECT COUNT(*) AS count
        FROM board_notes bn
       WHERE NOT EXISTS (
         SELECT 1 FROM thoughts t WHERE t.id = bn.board_id AND t.type = 'board'
       )
    `,
  },
  {
    label: "items_missing_category",
    sql: `
      SELECT COUNT(*) AS count
        FROM items i
       WHERE i.category_id IS NOT NULL
         AND i.category_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = i.category_id)
    `,
  },
  {
    label: "items_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM items i
       WHERE i.parent_id IS NOT NULL
         AND i.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM items parent WHERE parent.id = i.parent_id)
    `,
  },
  {
    label: "thoughts_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM thoughts t
       WHERE t.parent_id IS NOT NULL
         AND t.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM thoughts parent WHERE parent.id = t.parent_id)
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = t.parent_id)
    `,
  },
  {
    label: "thoughts_missing_board_group",
    sql: `
      SELECT COUNT(*) AS count
        FROM thoughts t
       WHERE t.board_group_id IS NOT NULL
         AND t.board_group_id != ''
         AND NOT EXISTS (SELECT 1 FROM board_groups bg WHERE bg.id = t.board_group_id)
    `,
  },
  {
    label: "plans_missing_parent",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.parent_id IS NOT NULL
         AND p.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM plans parent WHERE parent.id = p.parent_id)
    `,
  },
  {
    label: "plans_missing_stage",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.stage_id IS NOT NULL
         AND p.stage_id != ''
         AND NOT EXISTS (SELECT 1 FROM stages s WHERE s.id = p.stage_id)
    `,
  },
  {
    label: "plans_missing_root_thought",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.root_thought_id IS NOT NULL
         AND p.root_thought_id != ''
         AND NOT EXISTS (SELECT 1 FROM thoughts t WHERE t.id = p.root_thought_id)
    `,
  },
  {
    label: "plans_missing_root_item",
    sql: `
      SELECT COUNT(*) AS count
        FROM plans p
       WHERE p.root_item_id IS NOT NULL
         AND p.root_item_id != ''
         AND NOT EXISTS (SELECT 1 FROM items i WHERE i.id = p.root_item_id)
    `,
  },
];

const collectOrphanCounts = (dbPath) =>
  Object.fromEntries(
    ORPHAN_CHECKS.map((check) => [
      check.label,
      Number(queryFirst(dbPath, check.sql)?.count || 0),
    ]),
  );

const collectViolations = (dbPath) =>
  Object.entries(collectOrphanCounts(dbPath)).filter(([, count]) => count > 0);

module.exports = {
  ORPHAN_CHECKS,
  VALID_LINK_ORIGINS,
  collectOrphanCounts,
  collectViolations,
};
