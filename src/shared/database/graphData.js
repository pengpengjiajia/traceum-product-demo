import AsyncStorage from "@react-native-async-storage/async-storage";

import { db } from "./core";
import { isWarehouseUncategorizedCategory } from "./categories";
import { getDiaryCategoryIds } from "./thoughts/thoughtsShared";
import {
  buildAdjacencyMap,
  buildResolvedLinks,
  createSafeSelect,
  hydrateConnectedNodes,
  mapItemNodes,
  mapPlanNodes,
  mapThoughtNodes,
  normalizeGraphTimestamp,
  parseEndedAtFromBasicProperties,
  traverseConnectedNodes,
} from "./graphData.helpers";

export const getGraphData = async () => {
  try {
    const sedimentSetting = await AsyncStorage.getItem("uncategorized_sediment_days");
    const sedimentDays = sedimentSetting ? parseInt(sedimentSetting, 10) || 0 : 0;
    const now = Date.now();
    const safeSelect = createSafeSelect(db);

    const [
      items,
      thoughts,
      plans,
      stages,
      dbLinks,
      habitItems,
      itemRelations,
    ] = await Promise.all([
      safeSelect(
        "SELECT id, title, image, created_at, status, basic_properties, category_id, parent_id, uncategorized_since FROM items WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
        "SELECT id, title, image, status, basic_properties, category_id, parent_id, uncategorized_since FROM items WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      ),
      safeSelect(
        "SELECT id, title, parent_id, created_at FROM thoughts WHERE deleted_at IS NULL AND COALESCE(type, 'thought') = 'thought' AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'",
        "SELECT id, title, parent_id FROM thoughts WHERE deleted_at IS NULL AND COALESCE(type, 'thought') = 'thought' AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'",
      ),
      safeSelect(
        "SELECT id, title, type, parent_id, stage_id, created_at FROM plans WHERE deleted_at IS NULL AND type IN ('goal', 'project', 'habit') AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
        "SELECT id, title, type, parent_id, stage_id FROM plans WHERE deleted_at IS NULL AND type IN ('goal', 'project', 'habit') AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      ),
      safeSelect(
        "SELECT id, title, plan_id, created_at FROM stages WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
        "SELECT id, title, plan_id FROM stages WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      ),
      safeSelect(
        "SELECT source_id, target_id, link_origin, created_at FROM links",
        "SELECT source_id, target_id FROM links",
      ),
      db.getAllAsync("SELECT habit_id, item_id FROM habit_items"),
      db.getAllAsync("SELECT id, category_id, parent_id FROM items WHERE deleted_at IS NULL"),
    ]);
    const itemNodes = mapItemNodes({
      items,
      sedimentDays,
      now,
      isWarehouseUncategorizedCategory,
    });

    // 过滤日记分类 thoughts：日记默认不入图谱，除非被 @mention
    const diaryCategoryIds = await getDiaryCategoryIds();
    const diaryCatSet = new Set(diaryCategoryIds);
    const mentionedTargetIds = new Set(
      dbLinks
        .filter((l) => l.link_origin === 'mention')
        .map((l) => String(l.target_id)),
    );
    const filteredThoughts = thoughts.filter((t) => {
      if (!t.parent_id || !diaryCatSet.has(String(t.parent_id))) return true;
      // 日记分类下的 thought：只有被 @mention 才保留
      return mentionedTargetIds.has(String(t.id));
    });

    const thoughtNodes = mapThoughtNodes(filteredThoughts);

    const planNodes = mapPlanNodes(plans);

    const allNodes = [
      ...itemNodes,
      ...thoughtNodes,
      ...planNodes,
    ];
    const { resolvedLinks, connectionCountMap } = buildResolvedLinks({
      allNodes,
      dbLinks,
      itemNodes,
      planNodes,
      stages,
      habitItems,
      itemRelations,
    });
    allNodes.forEach((node) => {
      node.connectionCount = connectionCountMap[String(node.id)] || 0;
    });

    return { nodes: allNodes, links: resolvedLinks };
  } catch (e) {
    console.error("Error getGraphData:", e);
    return { nodes: [], links: [] };
  }
};

export const getGraphTimeRange = async () => {
  try {
    const nodeTimeQueries = [
      "SELECT created_at FROM thoughts WHERE deleted_at IS NULL AND COALESCE(type, 'thought') = 'thought' AND title IS NOT NULL AND title != '' AND title != '无题' AND created_at IS NOT NULL",
      "SELECT created_at FROM items WHERE deleted_at IS NULL AND title IS NOT NULL AND title != '' AND created_at IS NOT NULL",
      "SELECT created_at FROM plans WHERE deleted_at IS NULL AND type IN ('goal', 'project', 'habit') AND title IS NOT NULL AND title != '' AND created_at IS NOT NULL",
    ];
    const eventTimeQueries = [
      "SELECT created_at FROM links WHERE created_at IS NOT NULL",
    ];
    const [nodeTimeRows, eventTimeRows, farewellItems] = await Promise.all([
      Promise.all(nodeTimeQueries.map(async (sql) => {
        try {
          return await db.getAllAsync(sql);
        } catch {
          // table may lack created_at
          return [];
        }
      })),
      Promise.all(eventTimeQueries.map(async (sql) => {
        try {
          return await db.getAllAsync(sql);
        } catch {
          return [];
        }
      })),
      db.getAllAsync(
        "SELECT basic_properties FROM items WHERE deleted_at IS NULL AND status = '告别' AND basic_properties IS NOT NULL",
      ).catch(() => []),
    ]);
    let minNodeTime = Infinity;
    let minEventTime = Infinity;
    let maxTime = -Infinity;

    const recordMaxTime = (time) => {
      if (time > maxTime) maxTime = time;
    };
    const recordNodeTime = (value) => {
      const time = normalizeGraphTimestamp(value);
      if (time == null) return;
      if (time < minNodeTime) minNodeTime = time;
      recordMaxTime(time);
    };
    const recordEventTime = (value) => {
      const time = normalizeGraphTimestamp(value);
      if (time == null) return;
      if (time < minEventTime) minEventTime = time;
      recordMaxTime(time);
    };

    nodeTimeRows.flat().forEach((row) => {
      recordNodeTime(row?.created_at);
    });
    eventTimeRows.flat().forEach((row) => {
      recordEventTime(row?.created_at);
    });
    farewellItems.forEach((item) => {
      recordEventTime(parseEndedAtFromBasicProperties(item.basic_properties));
    });

    let minTime = minNodeTime;
    if (minTime === Infinity) minTime = minEventTime;
    if (minTime === Infinity) minTime = Date.now() - 365 * 24 * 60 * 60 * 1000;
    if (maxTime === -Infinity) maxTime = Date.now();
    return { minTime, maxTime };
  } catch (e) {
    console.error("getGraphTimeRange failed:", e);
    return {
      minTime: Date.now() - 365 * 24 * 60 * 60 * 1000,
      maxTime: Date.now(),
    };
  }
};

export const getNodeWithConnections = async (nodeId, nodeType = "thought") => {
  try {
    const [dbLinks, plans, stages, habitItems, itemRelations] =
      await Promise.all([
        db.getAllAsync("SELECT source_id, target_id, link_origin FROM links"),
        db.getAllAsync("SELECT id, parent_id, stage_id, type FROM plans WHERE deleted_at IS NULL AND type IN ('goal', 'project', 'habit')"),
        db.getAllAsync("SELECT id, plan_id FROM stages"),
        db.getAllAsync("SELECT habit_id, item_id FROM habit_items"),
        db.getAllAsync("SELECT id, category_id, parent_id FROM items WHERE deleted_at IS NULL"),
      ]);
    const adjacencyMap = buildAdjacencyMap({
      dbLinks,
      plans,
      stages,
      habitItems,
      itemRelations,
    });
    const { visitedNodeIds, links: allLinks } = traverseConnectedNodes(adjacencyMap, nodeId);

    const nodeIds = [...visitedNodeIds];
    if (nodeIds.length === 0) {
      return { nodes: [], links: [] };
    }

    const nodes = await hydrateConnectedNodes({ db, nodeIds, centerId: nodeId });
    const nodeIdSet = new Set(nodes.map((node) => node.id));
    const filteredLinks = allLinks.filter(
      (link) => nodeIdSet.has(link.source) && nodeIdSet.has(link.target),
    );

    return { nodes, links: filteredLinks };
  } catch (e) {
    console.error("Error getNodeWithConnections:", e, nodeType);
    return { nodes: [], links: [] };
  }
};

export const getThoughtTree = async () => {
  try {
    const rows = await db.getAllAsync(
      `SELECT *,
        (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id AND t2.deleted_at IS NULL) as child_count,
        (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count
       FROM thoughts
       WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
       ORDER BY is_pinned DESC, type DESC, updated_at DESC`,
    );

    const nodeMap = {};
    rows.forEach((row) => {
      nodeMap[row.id] = { ...row, type: row.type || "thought", children: [] };
    });

    const roots = [];
    rows.forEach((row) => {
      const node = nodeMap[row.id];
      if (row.parent_id && nodeMap[row.parent_id]) {
        nodeMap[row.parent_id].children.push(node);
      } else {
        roots.push(node);
      }
    });

    const sortNodes = (entries) => {
      entries.sort((a, b) => {
        if ((b.is_pinned || 0) !== (a.is_pinned || 0)) {
          return (b.is_pinned || 0) - (a.is_pinned || 0);
        }
        if (a.type === "pile" && b.type !== "pile") return -1;
        if (a.type !== "pile" && b.type === "pile") return 1;
        return (b.updated_at || 0) - (a.updated_at || 0);
      });
      entries.forEach((entry) => {
        if (entry.children.length) sortNodes(entry.children);
      });
    };
    sortNodes(roots);

    return roots;
  } catch (e) {
    console.error("Error getThoughtTree:", e);
    return [];
  }
};
