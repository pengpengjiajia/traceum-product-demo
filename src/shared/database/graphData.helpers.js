export const createSafeSelect = (db) => async (sqlWithCreatedAt, sqlWithoutCreatedAt) => {
  try {
    return await db.getAllAsync(sqlWithCreatedAt);
  } catch (_) {
    return (await db.getAllAsync(sqlWithoutCreatedAt)).map((row) => ({
      ...row,
      created_at: null,
    }));
  }
};

const parseEndedAtFromBasicProperties = (basicProperties) => {
  if (!basicProperties) {
    return null;
  }

  try {
    const props = JSON.parse(basicProperties);
    const farewellProp = props.find(
      (property) => property.label === "告别日期" || property.label === "开始落灰",
    );
    if (!farewellProp?.value) {
      return null;
    }

    const date = new Date(farewellProp.value);
    return Number.isNaN(date.getTime()) ? null : date.getTime();
  } catch {
    return null;
  }
};

export const mapItemNodes = ({
  items,
  sedimentDays,
  now,
  isWarehouseUncategorizedCategory,
}) =>
  items.map((item) => {
    const endedAt =
      item.status === "告别" || item.status === "落灰期"
        ? parseEndedAtFromBasicProperties(item.basic_properties)
        : null;
    const isUncategorizedEmergent =
      !item.parent_id && isWarehouseUncategorizedCategory(item.category_id);
    const ageMs = isUncategorizedEmergent
      ? Math.max(0, now - (item.uncategorized_since || item.created_at || now))
      : 0;
    const uncategorizedProgress =
      isUncategorizedEmergent && sedimentDays > 0
        ? Math.min(ageMs / (sedimentDays * 86400000), 1)
        : 0;

    return {
      ...item,
      id: String(item.id),
      type: "item",
      ended_at: endedAt,
      is_uncategorized_emergent: isUncategorizedEmergent,
      uncategorized_progress: uncategorizedProgress,
    };
  });

export const mapThoughtNodes = (thoughts) =>
  thoughts.map((thought) => ({
    id: String(thought.id),
    title: thought.title,
    type: "thought",
    created_at: thought.created_at || null,
  }));

export const mapPlanNodes = (plans) =>
  plans.map((plan) => ({
    id: String(plan.id),
    title: plan.title,
    type: plan.type,
    parent_id: String(plan.parent_id),
    stage_id: plan.stage_id ? String(plan.stage_id) : null,
    created_at: plan.created_at || null,
  }));

export const mapStageNodes = (stages) =>
  stages.map((stage) => ({
    id: String(stage.id),
    title: stage.title || "未命名阶段",
    type: "stage",
    parent_id: String(stage.plan_id),
    created_at: stage.created_at || null,
  }));

export const mapCategoryNodes = (categories) =>
  categories.map((category) => ({
    id: String(category.id),
    title: category.title,
    type: "category",
    parent_id: category.parent_id ? String(category.parent_id) : null,
    created_at: category.created_at || null,
  }));

const isNonEmptyForeignId = (value) =>
  value && value !== "null" && value !== "undefined";

const LINK_ORIGIN_WEIGHTS = {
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

const selectRowsByIds = async ({ db, ids, createSql }) => {
  const rows = [];

  for (let i = 0; i < ids.length; i += SQLITE_IN_CLAUSE_BATCH_SIZE) {
    const batchIds = ids.slice(i, i + SQLITE_IN_CLAUSE_BATCH_SIZE);
    const placeholders = batchIds.map(() => "?").join(",");
    const batchRows = await db.getAllAsync(createSql(placeholders), batchIds);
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
}) => {
  const nodeIdSet = new Set(allNodes.map((node) => String(node.id)));
  const resolvedLinks = [];
  const linkSet = new Set();

  const addLink = (sourceId, targetId, metadata = {}) => {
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

  const iterationEndTimes = new Map();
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

  const connectionCountMap = {};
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
}) => {
  const adjacencyMap = new Map();

  const addEdge = (sourceId, targetId) => {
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

export const traverseConnectedNodes = (adjacencyMap, centerId) => {
  const visitedNodeIds = new Set();
  const nodesToVisit = [String(centerId)];
  const links = [];
  const linkSet = new Set();

  while (nodesToVisit.length > 0) {
    const currentId = nodesToVisit.shift();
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

export const hydrateConnectedNodes = async ({ db, nodeIds, centerId }) => {
  if (nodeIds.length === 0) {
    return [];
  }

  const [thoughtRows, itemRows, planRows, stageRows, categoryRows] = await Promise.all([
    selectRowsByIds({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM thoughts WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM items WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title, type FROM plans WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM stages WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
    selectRowsByIds({
      db,
      ids: nodeIds,
      createSql: (placeholders) =>
        `SELECT id, title FROM categories WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`,
    }),
  ]);

  const nodes = [];
  const foundIds = new Set();
  const appendNode = (node) => {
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
    appendNode({ id: row.id, title: row.title || "无题", type: "thought" }),
  );
  itemRows.forEach((row) => appendNode({ id: row.id, title: row.title, type: "item" }));
  planRows.forEach((row) =>
    appendNode({ id: row.id, title: row.title, type: row.type }),
  );
  stageRows.forEach((row) =>
    appendNode({ id: row.id, title: row.title || "未命名阶段", type: "stage" }),
  );
  categoryRows.forEach((row) =>
    appendNode({ id: row.id, title: row.title, type: "category" }),
  );

  return nodes;
};
