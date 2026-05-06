type GraphIdValue = string | number | null | undefined;
type CreatedAtValue = string | number | null;
type SqlRow = Record<string, unknown>;

type SQLiteGraphDatabase = {
  getAllAsync<T extends SqlRow = SqlRow>(
    sql: string,
    params?: readonly unknown[],
  ): Promise<T[]>;
};

type SafeSelectRow = SqlRow & {
  created_at?: CreatedAtValue;
};

type BasicProperty = {
  label?: string | null;
  value?: string | number | null;
};

type ItemRow = SafeSelectRow & {
  id: GraphIdValue;
  title?: string | null;
  status?: string | null;
  basic_properties?: string | null;
  category_id?: GraphIdValue;
  parent_id?: GraphIdValue;
  uncategorized_since?: number | null;
};

type ThoughtRow = SafeSelectRow & {
  id: GraphIdValue;
  title?: string | null;
};

type PlanRow = SafeSelectRow & {
  id: GraphIdValue;
  title?: string | null;
  type?: string | null;
  parent_id?: GraphIdValue;
  stage_id?: GraphIdValue;
};

type StageRow = SafeSelectRow & {
  id: GraphIdValue;
  title?: string | null;
  plan_id?: GraphIdValue;
};

type CategoryRow = SafeSelectRow & {
  id: GraphIdValue;
  title?: string | null;
  parent_id?: GraphIdValue;
};

type DbLinkRow = SafeSelectRow & {
  source_id?: GraphIdValue;
  target_id?: GraphIdValue;
  link_origin?: string | null;
};

type HabitItemRow = {
  habit_id?: GraphIdValue;
  item_id?: GraphIdValue;
};

type ItemCategoryRow = {
  id?: GraphIdValue;
  category_id?: GraphIdValue;
  parent_id?: GraphIdValue;
};

export type GraphNode = SqlRow & {
  id: string;
  title?: string | null;
  type?: string | null;
  parent_id?: string | null;
  category_depth?: number;
  stage_id?: string | null;
  created_at?: CreatedAtValue;
  ended_at?: CreatedAtValue;
  connectionCount?: number;
  is_uncategorized_emergent?: boolean;
  uncategorized_progress?: number;
  isCenter?: boolean;
};

export type GraphLink = {
  source: string;
  target: string;
  link_origin?: string | null;
  relation_kind?: string;
  weight?: number;
  created_at?: CreatedAtValue;
};

type LinkMetadata = {
  linkOrigin?: string | null;
  relationKind?: string;
  weight?: number;
  createdAt?: CreatedAtValue;
};

export const GRAPH_TIME_MIN_VALID_MS = Date.UTC(2000, 0, 1);
const GRAPH_TIME_SECONDS_UPPER_BOUND = 10000000000;

export const normalizeGraphTimestamp = (value?: CreatedAtValue) => {
  if (value == null || value === "") {
    return null;
  }

  const numeric = Number(value);
  let time = Number.isFinite(numeric) ? numeric : new Date(value).getTime();
  if (!Number.isFinite(time) || time <= 0) {
    return null;
  }
  if (time < GRAPH_TIME_SECONDS_UPPER_BOUND) {
    time *= 1000;
  }
  if (time < GRAPH_TIME_MIN_VALID_MS) {
    return null;
  }
  return time;
};

export const createSafeSelect =
  (db: SQLiteGraphDatabase) =>
  async <T extends SafeSelectRow>(
    sqlWithCreatedAt: string,
    sqlWithoutCreatedAt: string,
  ): Promise<T[]> => {
    try {
      return await db.getAllAsync<T>(sqlWithCreatedAt);
    } catch {
      return (await db.getAllAsync<T>(sqlWithoutCreatedAt)).map((row) => ({
        ...row,
        created_at: null,
      }));
    }
  };

export const parseEndedAtFromBasicProperties = (basicProperties?: string | null) => {
  if (!basicProperties) {
    return null;
  }

  try {
    const props = JSON.parse(basicProperties) as BasicProperty[];
    if (!Array.isArray(props)) {
      return null;
    }
    const farewellProp = props.find((property) => property.label === "告别日期");
    if (!farewellProp?.value) {
      return null;
    }

    return normalizeGraphTimestamp(new Date(farewellProp.value).getTime());
  } catch {
    return null;
  }
};

export const mapItemNodes = ({
  items,
  sedimentDays,
  now,
  isWarehouseUncategorizedCategory,
}: {
  items: ItemRow[];
  sedimentDays: number;
  now: number;
  isWarehouseUncategorizedCategory: (categoryId?: GraphIdValue) => boolean;
}): GraphNode[] =>
  items.map((item) => {
    const endedAt =
      item.status === "告别" ? parseEndedAtFromBasicProperties(item.basic_properties) : null;
    const isUncategorizedEmergent =
      !item.parent_id && isWarehouseUncategorizedCategory(item.category_id);
    const ageSource = Number(item.uncategorized_since ?? item.created_at ?? now);
    const ageMs =
      isUncategorizedEmergent && Number.isFinite(ageSource)
        ? Math.max(0, now - ageSource)
        : 0;
    const uncategorizedProgress =
      isUncategorizedEmergent && sedimentDays > 0
        ? Math.min(ageMs / (sedimentDays * 86400000), 1)
        : 0;

    return {
      ...item,
      id: String(item.id),
      type: "item",
      parent_id: item.parent_id ? String(item.parent_id) : null,
      ended_at: endedAt,
      is_uncategorized_emergent: isUncategorizedEmergent,
      uncategorized_progress: uncategorizedProgress,
    };
  });

export const mapThoughtNodes = (thoughts: ThoughtRow[]): GraphNode[] =>
  thoughts.map((thought) => ({
    id: String(thought.id),
    title: thought.title,
    type: "thought",
    created_at: thought.created_at || null,
  }));

export const mapPlanNodes = (plans: PlanRow[]): GraphNode[] =>
  plans.map((plan) => ({
    id: String(plan.id),
    title: plan.title,
    type: plan.type,
    parent_id: String(plan.parent_id),
    stage_id: plan.stage_id ? String(plan.stage_id) : null,
    created_at: plan.created_at || null,
  }));

export const mapStageNodes = (stages: StageRow[]): GraphNode[] =>
  stages.map((stage) => ({
    id: String(stage.id),
    title: stage.title || "未命名阶段",
    type: "stage",
    parent_id: String(stage.plan_id),
    created_at: stage.created_at || null,
  }));

const normalizeCategoryParentId = (value: GraphIdValue) => {
  if (!value || value === "null" || value === "undefined") {
    return null;
  }
  return String(value);
};

export const mapCategoryNodes = (categories: CategoryRow[]): GraphNode[] => {
  const categoryById = new Map(categories.map((category) => [String(category.id), category]));
  const depthById = new Map<string, number>();

  const resolveDepth = (categoryId: string, visiting = new Set<string>()): number => {
    const cached = depthById.get(categoryId);
    if (cached != null) {
      return cached;
    }
    if (visiting.has(categoryId)) {
      return 0;
    }

    visiting.add(categoryId);
    const category = categoryById.get(categoryId);
    const parentId = normalizeCategoryParentId(category?.parent_id);
    const depth = parentId && categoryById.has(parentId)
      ? resolveDepth(parentId, visiting) + 1
      : 0;
    visiting.delete(categoryId);

    const cappedDepth = Math.min(depth, 8);
    depthById.set(categoryId, cappedDepth);
    return cappedDepth;
  };

  return categories.map((category) => {
    const id = String(category.id);
    return {
      id,
      title: category.title,
      type: "category",
      parent_id: normalizeCategoryParentId(category.parent_id),
      category_depth: resolveDepth(id),
      created_at: category.created_at || null,
    };
  });
};

const isNonEmptyForeignId = (value: GraphIdValue) =>
  value && value !== "null" && value !== "undefined";

const LINK_ORIGIN_WEIGHTS: Record<string, number> = {
  plant: 1.6,
  system: 1.6,
  upgrade: 1.5,
  mention: 1.3,
  manual: 1.25,
  auto_goal_project: 1.15,
  whiteboard: 1,
  unknown: 1,
};

const SQLITE_IN_CLAUSE_BATCH_SIZE = 500;

const selectRowsByIds = async <T extends SqlRow>({
  db,
  ids,
  createSql,
}: {
  db: SQLiteGraphDatabase;
  ids: readonly GraphIdValue[];
  createSql: (placeholders: string) => string;
}): Promise<T[]> => {
  const rows: T[] = [];

  for (let i = 0; i < ids.length; i += SQLITE_IN_CLAUSE_BATCH_SIZE) {
    const batchIds = ids.slice(i, i + SQLITE_IN_CLAUSE_BATCH_SIZE);
    const placeholders = batchIds.map(() => "?").join(",");
    const batchRows = await db.getAllAsync<T>(createSql(placeholders), batchIds);
    rows.push(...batchRows);
  }

  return rows;
};

export const buildResolvedLinks = ({
  allNodes,
  dbLinks,
  itemNodes,
  planNodes,
  stageNodes,
  categoryNodes,
  habitItems,
  itemsWithCategory,
}: {
  allNodes: GraphNode[];
  dbLinks: DbLinkRow[];
  itemNodes: GraphNode[];
  planNodes: GraphNode[];
  stageNodes: GraphNode[];
  categoryNodes: GraphNode[];
  habitItems: HabitItemRow[];
  itemsWithCategory: ItemCategoryRow[];
}): { resolvedLinks: GraphLink[]; connectionCountMap: Record<string, number> } => {
  const nodeIdSet = new Set(allNodes.map((node) => String(node.id)));
  const resolvedLinks: GraphLink[] = [];
  const linkSet = new Set();

  const addLink = (
    sourceId: GraphIdValue,
    targetId: GraphIdValue,
    metadata: LinkMetadata = {},
  ) => {
    if (!sourceId || !targetId) {
      return;
    }

    const source = String(sourceId);
    const target = String(targetId);
    if (source === target || !nodeIdSet.has(source) || !nodeIdSet.has(target)) {
      return;
    }

    const key = source < target ? `${source}|${target}` : `${target}|${source}`;
    if (!linkSet.has(key)) {
      linkSet.add(key);
      resolvedLinks.push({
        source,
        target,
        link_origin: metadata.linkOrigin || null,
        relation_kind: metadata.relationKind || "related",
        weight: metadata.weight || 1,
        created_at: metadata.createdAt || null,
      });
    }
  };

  const iterationEndTimes = new Map<string, CreatedAtValue>();
  dbLinks.forEach((link) => {
    const linkOrigin = link.link_origin || "unknown";
    addLink(link.source_id, link.target_id, {
      linkOrigin,
      relationKind: linkOrigin,
      weight: LINK_ORIGIN_WEIGHTS[linkOrigin] || LINK_ORIGIN_WEIGHTS.unknown,
      createdAt: link.created_at || null,
    });
    if (link.link_origin === "system" && link.created_at) {
      iterationEndTimes.set(String(link.source_id), link.created_at);
    }
  });

  itemNodes.forEach((node) => {
    if (iterationEndTimes.has(node.id)) {
      node.ended_at = iterationEndTimes.get(node.id);
    }
  });

  planNodes.forEach((plan) => {
    if (isNonEmptyForeignId(plan.parent_id)) {
      if (plan.type === "project" && isNonEmptyForeignId(plan.stage_id)) {
        return;
      }
      addLink(plan.parent_id, plan.id, {
        relationKind: "plan_parent",
        weight: 1.2,
      });
    }
  });

  stageNodes.forEach((stage) => {
    if (isNonEmptyForeignId(stage.parent_id)) {
      addLink(stage.parent_id, stage.id, {
        relationKind: "stage_parent",
        weight: 1.2,
      });
    }
  });

  planNodes.forEach((plan) => {
    if (plan.type === "project" && isNonEmptyForeignId(plan.stage_id)) {
      addLink(plan.stage_id, plan.id, {
        relationKind: "stage_project",
        weight: 1.2,
      });
    }
  });

  habitItems.forEach((habitItem) =>
    addLink(habitItem.habit_id, habitItem.item_id, {
      relationKind: "habit_item",
      weight: 1.15,
    }),
  );

  categoryNodes.forEach((category) => {
    if (isNonEmptyForeignId(category.parent_id)) {
      addLink(category.parent_id, category.id, {
        relationKind: "category_parent",
        weight: 1.1,
      });
    }
  });

  itemsWithCategory.forEach((item) => {
    if (item.category_id) {
      addLink(item.category_id, item.id, {
        relationKind: "item_category",
        weight: 1,
      });
    }
    if (item.parent_id) {
      addLink(item.parent_id, item.id, {
        relationKind: "item_parent",
        weight: 1.1,
      });
    }
  });

  const connectionCountMap: Record<string, number> = {};
  resolvedLinks.forEach((link) => {
    connectionCountMap[link.source] = (connectionCountMap[link.source] || 0) + 1;
    connectionCountMap[link.target] = (connectionCountMap[link.target] || 0) + 1;
  });

  return { resolvedLinks, connectionCountMap };
};

export const buildAdjacencyMap = ({
  dbLinks,
  plans,
  stages,
  habitItems,
  categories,
  itemsWithCategory,
}: {
  dbLinks: DbLinkRow[];
  plans: PlanRow[];
  stages: StageRow[];
  habitItems: HabitItemRow[];
  categories: CategoryRow[];
  itemsWithCategory: ItemCategoryRow[];
}): Map<string, Set<string>> => {
  const adjacencyMap = new Map<string, Set<string>>();

  const addEdge = (sourceId: GraphIdValue, targetId: GraphIdValue) => {
    if (!sourceId || !targetId) {
      return;
    }
    const source = String(sourceId);
    const target = String(targetId);
    if (source === target) {
      return;
    }
    if (!adjacencyMap.has(source)) {
      adjacencyMap.set(source, new Set());
    }
    if (!adjacencyMap.has(target)) {
      adjacencyMap.set(target, new Set());
    }
    adjacencyMap.get(source).add(target);
    adjacencyMap.get(target).add(source);
  };

  dbLinks.forEach((link) => addEdge(link.source_id, link.target_id));
  plans.forEach((plan) => {
    if (isNonEmptyForeignId(plan.parent_id)) {
      if (plan.type === "project" && isNonEmptyForeignId(plan.stage_id)) {
        return;
      }
      addEdge(plan.parent_id, plan.id);
    }
    if (isNonEmptyForeignId(plan.stage_id)) {
      addEdge(plan.stage_id, plan.id);
    }
  });
  stages.forEach((stage) => {
    if (stage.plan_id && stage.plan_id !== "null") {
      addEdge(stage.plan_id, stage.id);
    }
  });
  habitItems.forEach((habitItem) => addEdge(habitItem.habit_id, habitItem.item_id));
  categories.forEach((category) => {
    if (category.parent_id && category.parent_id !== "null") {
      addEdge(category.parent_id, category.id);
    }
  });
  itemsWithCategory.forEach((item) => {
    if (item.category_id) {
      addEdge(item.category_id, item.id);
    }
    if (item.parent_id) {
      addEdge(item.parent_id, item.id);
    }
  });

  return adjacencyMap;
};

export const traverseConnectedNodes = (
  adjacencyMap: Map<string, Set<string>>,
  centerId: GraphIdValue,
): { visitedNodeIds: Set<string>; links: { source: string; target: string }[] } => {
  const visitedNodeIds = new Set<string>();
  const nodesToVisit = [String(centerId)];
  const links: { source: string; target: string }[] = [];
  const linkSet = new Set<string>();

  while (nodesToVisit.length > 0) {
    const currentId = nodesToVisit.shift();
    if (!currentId) {
      continue;
    }
    if (visitedNodeIds.has(currentId)) {
      continue;
    }

    visitedNodeIds.add(currentId);
    const neighbors = adjacencyMap.get(currentId);
    if (!neighbors) {
      continue;
    }

    neighbors.forEach((neighborId) => {
      if (!visitedNodeIds.has(neighborId)) {
        nodesToVisit.push(neighborId);
      }
      const key = `${currentId}|${neighborId}`;
      const reverseKey = `${neighborId}|${currentId}`;
      if (!linkSet.has(key) && !linkSet.has(reverseKey)) {
        linkSet.add(key);
        links.push({ source: currentId, target: neighborId });
      }
    });
  }

  return { visitedNodeIds, links };
};

export const hydrateConnectedNodes = async ({
  db,
  nodeIds,
  centerId,
}: {
  db: SQLiteGraphDatabase;
  nodeIds: string[];
  centerId: GraphIdValue;
}): Promise<GraphNode[]> => {
  if (nodeIds.length === 0) {
    return [];
  }

  const [thoughtRows, itemRows, planRows, stageRows, categoryRows] = await Promise.all([
    selectRowsByIds<ThoughtRow>({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM thoughts WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds<ItemRow>({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM items WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds<PlanRow>({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title, type FROM plans WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds<StageRow>({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM stages WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds<CategoryRow>({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title, parent_id FROM categories WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
  ]);

  const nodes: GraphNode[] = [];
  const foundIds = new Set<string>();
  const appendNode = (node: GraphNode) => {
    const normalizedId = String(node.id);
    if (foundIds.has(normalizedId)) {
      return;
    }
    foundIds.add(normalizedId);
    nodes.push({
      ...node,
      id: normalizedId,
      isCenter: normalizedId === String(centerId),
    });
  };

  thoughtRows.forEach((row) =>
    appendNode({ id: String(row.id), title: row.title || "无题", type: "thought" }),
  );
  itemRows.forEach((row) =>
    appendNode({ id: String(row.id), title: row.title, type: "item" }),
  );
  planRows.forEach((row) =>
    appendNode({ id: String(row.id), title: row.title, type: row.type }),
  );
  stageRows.forEach((row) =>
    appendNode({ id: String(row.id), title: row.title || "未命名阶段", type: "stage" }),
  );
  categoryRows.forEach((row) => {
    const parentId = normalizeCategoryParentId(row.parent_id);
    appendNode({
      id: String(row.id),
      title: row.title,
      type: "category",
      parent_id: parentId,
      category_depth: parentId ? 1 : 0,
    });
  });

  return nodes;
};
