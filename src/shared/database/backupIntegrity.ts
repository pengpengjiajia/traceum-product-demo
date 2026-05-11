import type {
  BackupRow,
  BackupRowsByTable,
  BackupTableName,
} from "./backup.types";

const VALID_LINK_ORIGINS = new Set([
  "mention",
  "manual",
  "plant",
  "whiteboard",
  "upgrade",
  "system",
  "auto_goal_project",
  "action_moment",
  "unknown",
]);

export const optionalId = (value: unknown): string | null => {
  if (value == null || value === "") {
    return null;
  }
  return String(value);
};

export const idSetFromRows = (rows: BackupRow[]): Set<string> =>
  new Set(rows.map((row) => optionalId(row.id)).filter((id): id is string => Boolean(id)));

const appendMissingRefFailures = ({
  failures,
  rows,
  table,
  field,
  validIds,
  required = false,
  rowFilter,
}: {
  failures: string[];
  rows: BackupRow[];
  table: BackupTableName;
  field: string;
  validIds: Set<string>;
  required?: boolean;
  rowFilter?: (row: BackupRow) => boolean;
}) => {
  rows.forEach((row) => {
    if (rowFilter && !rowFilter(row)) {
      return;
    }

    const id = optionalId(row[field]);
    if (!id) {
      if (required) {
        failures.push(`${table}.${field} is empty`);
      }
      return;
    }

    if (!validIds.has(id)) {
      failures.push(`${table}.${field} points to missing id: ${id}`);
    }
  });
};

const keepRowsWithValidRefs = ({
  rows,
  fields,
  validIdsByField,
}: {
  rows: BackupRow[];
  fields: string[];
  validIdsByField: Record<string, Set<string>>;
}) =>
  rows.filter((row) =>
    fields.every((field) => {
      const id = optionalId(row[field]);
      return Boolean(id && validIdsByField[field]?.has(id));
    }),
  );

const clearMissingOptionalRefs = ({
  rows,
  fields,
  validIdsByField,
}: {
  rows: BackupRow[];
  fields: string[];
  validIdsByField: Record<string, Set<string>>;
}) =>
  rows.map((row) => {
    let nextRow = row;
    fields.forEach((field) => {
      const id = optionalId(nextRow[field]);
      if (id && !validIdsByField[field]?.has(id)) {
        nextRow = { ...nextRow, [field]: null };
      }
    });
    return nextRow;
  });

const buildBoardIds = (thoughts: BackupRow[]) =>
  new Set(
    thoughts
      .filter((row) => row.type === "board")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );

const buildGoalIds = (plans: BackupRow[]) =>
  new Set(
    plans
      .filter((row) => row.type === "goal")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );

const buildHabitIds = (plans: BackupRow[]) =>
  new Set(
    plans
      .filter((row) => row.type === "habit")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );

const inferLinkType = ({
  id,
  thoughtIds,
  itemIds,
  planIds,
  stageIds,
  categoryIds,
  boardGroupIds,
}: {
  id: string | null;
  thoughtIds: Set<string>;
  itemIds: Set<string>;
  planIds: Set<string>;
  stageIds: Set<string>;
  categoryIds: Set<string>;
  boardGroupIds: Set<string>;
}) => {
  if (!id) {
    return "unknown";
  }
  if (thoughtIds.has(id)) {
    return "thought";
  }
  if (itemIds.has(id) || (id.startsWith("entity_") && itemIds.has(id.slice(7)))) {
    return "item";
  }
  if (planIds.has(id) || (id.startsWith("plan_") && planIds.has(id.slice(5)))) {
    return "plan";
  }
  if (stageIds.has(id)) {
    return "stage";
  }
  if (categoryIds.has(id)) {
    return "category";
  }
  if (id.startsWith("group_") && boardGroupIds.has(id.slice(6))) {
    return "group";
  }
  return "unknown";
};

const normalizeLinkType = (
  value: unknown,
  fallback: string,
) => {
  const type = optionalId(value);
  if (!type || type.includes("_")) {
    return fallback;
  }
  return type;
};

/**
 * Import is allowed to repair historical hard-orphan metadata before the
 * final integrity gate. Primary rows are preserved; dangling projection/log
 * rows are dropped and optional references are cleared because they cannot be
 * restored into a valid database.
 */
export const sanitizeBackupReferentialIntegrity = (rowsByTable: BackupRowsByTable) => {
  let categoryIds = idSetFromRows(rowsByTable.categories);
  let itemIds = idSetFromRows(rowsByTable.items);
  let thoughtIds = idSetFromRows(rowsByTable.thoughts);
  let planIds = idSetFromRows(rowsByTable.plans);
  let goalIds = buildGoalIds(rowsByTable.plans);
  let habitIds = buildHabitIds(rowsByTable.plans);
  let stageIds = idSetFromRows(rowsByTable.stages);
  let boardIds = buildBoardIds(rowsByTable.thoughts);
  let boardGroupIds = idSetFromRows(rowsByTable.board_groups);
  const thoughtOrCategoryIds = () => new Set([...thoughtIds, ...categoryIds]);

  rowsByTable.categories = clearMissingOptionalRefs({
    rows: rowsByTable.categories,
    fields: ["parent_id"],
    validIdsByField: { parent_id: categoryIds },
  });
  categoryIds = idSetFromRows(rowsByTable.categories);

  rowsByTable.items = clearMissingOptionalRefs({
    rows: rowsByTable.items,
    fields: ["category_id", "parent_id"],
    validIdsByField: { category_id: categoryIds, parent_id: itemIds },
  });
  itemIds = idSetFromRows(rowsByTable.items);

  rowsByTable.thoughts = clearMissingOptionalRefs({
    rows: rowsByTable.thoughts,
    fields: ["parent_id", "board_group_id"],
    validIdsByField: {
      parent_id: thoughtOrCategoryIds(),
      board_group_id: boardGroupIds,
    },
  });
  thoughtIds = idSetFromRows(rowsByTable.thoughts);
  boardIds = buildBoardIds(rowsByTable.thoughts);

  rowsByTable.plans = clearMissingOptionalRefs({
    rows: rowsByTable.plans,
    fields: ["parent_id", "stage_id", "root_thought_id", "root_item_id"],
    validIdsByField: {
      parent_id: planIds,
      stage_id: stageIds,
      root_thought_id: thoughtIds,
      root_item_id: itemIds,
    },
  });
  planIds = idSetFromRows(rowsByTable.plans);
  goalIds = buildGoalIds(rowsByTable.plans);
  habitIds = buildHabitIds(rowsByTable.plans);

  rowsByTable.stages = keepRowsWithValidRefs({
    rows: rowsByTable.stages,
    fields: ["plan_id"],
    validIdsByField: { plan_id: goalIds },
  });
  stageIds = idSetFromRows(rowsByTable.stages);
  rowsByTable.plans = clearMissingOptionalRefs({
    rows: rowsByTable.plans,
    fields: ["stage_id"],
    validIdsByField: { stage_id: stageIds },
  });

  rowsByTable.board_groups = keepRowsWithValidRefs({
    rows: rowsByTable.board_groups,
    fields: ["board_id"],
    validIdsByField: { board_id: boardIds },
  });
  rowsByTable.board_groups = clearMissingOptionalRefs({
    rows: rowsByTable.board_groups,
    fields: ["category_id", "stage_id"],
    validIdsByField: { category_id: categoryIds, stage_id: stageIds },
  });
  boardGroupIds = idSetFromRows(rowsByTable.board_groups);

  rowsByTable.thoughts = clearMissingOptionalRefs({
    rows: rowsByTable.thoughts,
    fields: ["board_group_id"],
    validIdsByField: { board_group_id: boardGroupIds },
  });
  thoughtIds = idSetFromRows(rowsByTable.thoughts);
  boardIds = buildBoardIds(rowsByTable.thoughts);

  rowsByTable.thought_logs = keepRowsWithValidRefs({
    rows: rowsByTable.thought_logs,
    fields: ["thought_id"],
    validIdsByField: { thought_id: thoughtIds },
  });
  rowsByTable.moment_meta = keepRowsWithValidRefs({
    rows: rowsByTable.moment_meta,
    fields: ["thought_id"],
    validIdsByField: { thought_id: thoughtIds },
  });
  rowsByTable.moment_meta = clearMissingOptionalRefs({
    rows: rowsByTable.moment_meta,
    fields: ["action_id"],
    validIdsByField: { action_id: planIds },
  });

  rowsByTable.goal_milestones = keepRowsWithValidRefs({
    rows: rowsByTable.goal_milestones,
    fields: ["plan_id"],
    validIdsByField: { plan_id: planIds },
  });
  rowsByTable.habit_logs = keepRowsWithValidRefs({
    rows: rowsByTable.habit_logs,
    fields: ["plan_id"],
    validIdsByField: { plan_id: planIds },
  });
  rowsByTable.plan_logs = keepRowsWithValidRefs({
    rows: rowsByTable.plan_logs,
    fields: ["plan_id"],
    validIdsByField: { plan_id: planIds },
  });
  rowsByTable.focus_sessions = clearMissingOptionalRefs({
    rows: rowsByTable.focus_sessions,
    fields: ["plan_id"],
    validIdsByField: { plan_id: planIds },
  });

  rowsByTable.item_logs = keepRowsWithValidRefs({
    rows: rowsByTable.item_logs,
    fields: ["item_id"],
    validIdsByField: { item_id: itemIds },
  });
  rowsByTable.item_logs = clearMissingOptionalRefs({
    rows: rowsByTable.item_logs,
    fields: ["related_id", "habit_id"],
    validIdsByField: { related_id: planIds, habit_id: habitIds },
  });
  rowsByTable.habit_items = keepRowsWithValidRefs({
    rows: rowsByTable.habit_items,
    fields: ["habit_id", "item_id"],
    validIdsByField: { habit_id: habitIds, item_id: itemIds },
  });

  rowsByTable.board_notes = keepRowsWithValidRefs({
    rows: rowsByTable.board_notes,
    fields: ["board_id"],
    validIdsByField: { board_id: boardIds },
  });
  rowsByTable.planning_board_items = keepRowsWithValidRefs({
    rows: rowsByTable.planning_board_items,
    fields: ["board_id", "plan_id"],
    validIdsByField: { board_id: boardIds, plan_id: planIds },
  });
  rowsByTable.board_thought_items = keepRowsWithValidRefs({
    rows: rowsByTable.board_thought_items,
    fields: ["board_id", "thought_id"],
    validIdsByField: { board_id: boardIds, thought_id: thoughtIds },
  });
  rowsByTable.board_thought_items = clearMissingOptionalRefs({
    rows: rowsByTable.board_thought_items,
    fields: ["board_group_id"],
    validIdsByField: { board_group_id: boardGroupIds },
  });
  rowsByTable.board_item_items = keepRowsWithValidRefs({
    rows: rowsByTable.board_item_items,
    fields: ["board_id", "item_id"],
    validIdsByField: { board_id: boardIds, item_id: itemIds },
  });
  rowsByTable.board_item_items = clearMissingOptionalRefs({
    rows: rowsByTable.board_item_items,
    fields: ["board_group_id"],
    validIdsByField: { board_group_id: boardGroupIds },
  });

  const validLinkNodeIds = new Set([
    ...thoughtIds,
    ...itemIds,
    ...Array.from(itemIds, (id) => `entity_${id}`),
    ...planIds,
    ...Array.from(planIds, (id) => `plan_${id}`),
    ...stageIds,
    ...categoryIds,
    ...Array.from(boardGroupIds, (id) => `group_${id}`),
  ]);

  rowsByTable.links = rowsByTable.links
    .filter((row) => {
      const sourceId = optionalId(row.source_id);
      const targetId = optionalId(row.target_id);
      return Boolean(
        sourceId &&
          targetId &&
          validLinkNodeIds.has(sourceId) &&
          validLinkNodeIds.has(targetId),
      );
    })
    .map((row) => {
      const sourceId = optionalId(row.source_id);
      const targetId = optionalId(row.target_id);
      const sourceType = inferLinkType({
        id: sourceId,
        thoughtIds,
        itemIds,
        planIds,
        stageIds,
        categoryIds,
        boardGroupIds,
      });
      const targetType = inferLinkType({
        id: targetId,
        thoughtIds,
        itemIds,
        planIds,
        stageIds,
        categoryIds,
        boardGroupIds,
      });
      const linkOrigin = optionalId(row.link_origin);
      return {
        ...row,
        source_type: normalizeLinkType(row.source_type, sourceType),
        target_type: normalizeLinkType(row.target_type, targetType),
        link_origin: linkOrigin && VALID_LINK_ORIGINS.has(linkOrigin) ? linkOrigin : "unknown",
      };
    });
};

export const assertBackupReferentialIntegrity = (rowsByTable: BackupRowsByTable) => {
  const failures: string[] = [];
  const categoryIds = idSetFromRows(rowsByTable.categories);
  const itemIds = idSetFromRows(rowsByTable.items);
  const thoughtIds = idSetFromRows(rowsByTable.thoughts);
  const boardIds = new Set(
    rowsByTable.thoughts
      .filter((row) => row.type === "board")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );
  const planIds = idSetFromRows(rowsByTable.plans);
  const goalIds = new Set(
    rowsByTable.plans
      .filter((row) => row.type === "goal")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );
  const habitIds = new Set(
    rowsByTable.plans
      .filter((row) => row.type === "habit")
      .map((row) => optionalId(row.id))
      .filter((id): id is string => Boolean(id)),
  );
  const stageIds = idSetFromRows(rowsByTable.stages);
  const boardGroupIds = idSetFromRows(rowsByTable.board_groups);
  const thoughtOrCategoryIds = new Set([...thoughtIds, ...categoryIds]);
  const validLinkNodeIds = new Set([
    ...thoughtIds,
    ...itemIds,
    ...Array.from(itemIds, (id) => `entity_${id}`),
    ...planIds,
    ...Array.from(planIds, (id) => `plan_${id}`),
    ...stageIds,
    ...categoryIds,
    ...Array.from(boardGroupIds, (id) => `group_${id}`),
  ]);

  appendMissingRefFailures({
    failures,
    rows: rowsByTable.categories,
    table: "categories",
    field: "parent_id",
    validIds: categoryIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.items,
    table: "items",
    field: "category_id",
    validIds: categoryIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.items,
    table: "items",
    field: "parent_id",
    validIds: itemIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.thoughts,
    table: "thoughts",
    field: "parent_id",
    validIds: thoughtOrCategoryIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.thoughts,
    table: "thoughts",
    field: "board_group_id",
    validIds: boardGroupIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.thought_logs,
    table: "thought_logs",
    field: "thought_id",
    validIds: thoughtIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.moment_meta,
    table: "moment_meta",
    field: "thought_id",
    validIds: thoughtIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.moment_meta,
    table: "moment_meta",
    field: "action_id",
    validIds: planIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.plans,
    table: "plans",
    field: "parent_id",
    validIds: planIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.plans,
    table: "plans",
    field: "stage_id",
    validIds: stageIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.plans,
    table: "plans",
    field: "root_thought_id",
    validIds: thoughtIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.plans,
    table: "plans",
    field: "root_item_id",
    validIds: itemIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.stages,
    table: "stages",
    field: "plan_id",
    validIds: goalIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.goal_milestones,
    table: "goal_milestones",
    field: "plan_id",
    validIds: planIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.habit_logs,
    table: "habit_logs",
    field: "plan_id",
    validIds: planIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.plan_logs,
    table: "plan_logs",
    field: "plan_id",
    validIds: planIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.focus_sessions,
    table: "focus_sessions",
    field: "plan_id",
    validIds: planIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.item_logs,
    table: "item_logs",
    field: "item_id",
    validIds: itemIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.item_logs,
    table: "item_logs",
    field: "related_id",
    validIds: planIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.item_logs,
    table: "item_logs",
    field: "habit_id",
    validIds: habitIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.habit_items,
    table: "habit_items",
    field: "habit_id",
    validIds: habitIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.habit_items,
    table: "habit_items",
    field: "item_id",
    validIds: itemIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_groups,
    table: "board_groups",
    field: "board_id",
    validIds: boardIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_groups,
    table: "board_groups",
    field: "category_id",
    validIds: categoryIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_groups,
    table: "board_groups",
    field: "stage_id",
    validIds: stageIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_notes,
    table: "board_notes",
    field: "board_id",
    validIds: boardIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.planning_board_items,
    table: "planning_board_items",
    field: "board_id",
    validIds: boardIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.planning_board_items,
    table: "planning_board_items",
    field: "plan_id",
    validIds: planIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_thought_items,
    table: "board_thought_items",
    field: "board_id",
    validIds: boardIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_thought_items,
    table: "board_thought_items",
    field: "thought_id",
    validIds: thoughtIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_thought_items,
    table: "board_thought_items",
    field: "board_group_id",
    validIds: boardGroupIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_item_items,
    table: "board_item_items",
    field: "board_id",
    validIds: boardIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_item_items,
    table: "board_item_items",
    field: "item_id",
    validIds: itemIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.board_item_items,
    table: "board_item_items",
    field: "board_group_id",
    validIds: boardGroupIds,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.links,
    table: "links",
    field: "source_id",
    validIds: validLinkNodeIds,
    required: true,
  });
  appendMissingRefFailures({
    failures,
    rows: rowsByTable.links,
    table: "links",
    field: "target_id",
    validIds: validLinkNodeIds,
    required: true,
  });

  rowsByTable.links.forEach((row) => {
    const linkOrigin = optionalId(row.link_origin);
    if (!linkOrigin || !VALID_LINK_ORIGINS.has(linkOrigin)) {
      failures.push(`links.link_origin is invalid: ${linkOrigin ?? "empty"}`);
    }

    const sourceType = optionalId(row.source_type);
    const targetType = optionalId(row.target_type);
    if (sourceType?.includes("_") || targetType?.includes("_")) {
      failures.push("links.source_type/target_type must not encode relation semantics");
    }
  });

  if (failures.length > 0) {
    const preview = failures.slice(0, 8).join("; ");
    const suffix = failures.length > 8 ? `; +${failures.length - 8} more` : "";
    throw new Error(`Invalid backup relationships: ${preview}${suffix}`);
  }
};
