/**
 * graphBuilder.js — 图谱数据构建
 *
 * 职责：
 * - getGraphData: 构建全局 D3 力导向图数据（全量节点 + 全量边）
 * - getNodeWithConnections: 从单节点出发 BFS 展开连通分量
 * - getThoughtTree: 构建想法树形结构
 */

import { db } from "@shared/database/core";

export const getGraphData = async () => {
  try {
    // 安全查询：尝试选 created_at，失败则回退不选
    const safeSelect = async (sqlWithCa, sqlWithout) => {
      try {
        return await db.getAllAsync(sqlWithCa);
      } catch (_) {
        return (await db.getAllAsync(sqlWithout)).map(r => ({ ...r, created_at: null }));
      }
    };

    // 1. Items
    const items = await safeSelect(
      "SELECT id, title, image, created_at, status, basic_properties FROM items WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      "SELECT id, title, image, status, basic_properties FROM items WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'"
    );
    const itemNodes = items.map((i) => {
      let endedAt = null;
      if (i.status === '告别' || i.status === '落灰期') {
        if (i.basic_properties) {
          try {
            const props = JSON.parse(i.basic_properties);
            const farewellProp = props.find(p => p.label === '告别日期' || p.label === '开始落灰');
            if (farewellProp && farewellProp.value) {
              const d = new Date(farewellProp.value);
              if (!isNaN(d.getTime())) endedAt = d.getTime();
            }
          } catch(e) {}
        }
      }
      return { ...i, id: String(i.id), type: "item", ended_at: endedAt };
    });

    // 2. Thoughts（过滤无标题）
    const thoughts = await safeSelect(
      "SELECT id, title, created_at FROM thoughts WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'",
      "SELECT id, title FROM thoughts WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'"
    );
    const thoughtNodes = thoughts.map((t) => ({
      id: String(t.id),
      title: t.title,
      type: "thought",
      created_at: t.created_at || null,
    }));

    // 3. Plans
    const plans = await safeSelect(
      "SELECT id, title, type, parent_id, stage_id, created_at FROM plans WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      "SELECT id, title, type, parent_id, stage_id FROM plans WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'"
    );
    const planNodes = plans.map((p) => ({
      id: String(p.id),
      title: p.title,
      type: p.type,
      parent_id: String(p.parent_id),
      stage_id: p.stage_id ? String(p.stage_id) : null,
      created_at: p.created_at || null,
    }));

    // 4. Stages
    const stages = await safeSelect(
      "SELECT id, title, plan_id, created_at FROM stages WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      "SELECT id, title, plan_id FROM stages WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'"
    );
    const stageNodes = stages.map((s) => ({
      id: String(s.id),
      title: s.title || "未命名阶段",
      type: "stage",
      parent_id: String(s.plan_id),
      created_at: s.created_at || null,
    }));

    // 5. Categories
    const categories = await safeSelect(
      "SELECT id, title, parent_id, created_at FROM categories WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'",
      "SELECT id, title, parent_id FROM categories WHERE title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'"
    );
    const categoryNodes = categories.map((c) => ({
      id: String(c.id),
      title: c.title,
      type: "category",
      parent_id: c.parent_id ? String(c.parent_id) : null,
      created_at: c.created_at || null,
    }));

    const allNodes = [
      ...itemNodes,
      ...thoughtNodes,
      ...planNodes,
      ...stageNodes,
      ...categoryNodes,
    ];
    const nodeIdSet = new Set(allNodes.map((n) => String(n.id)));

    // --- LINKS Aggregation ---
    const resolvedLinks = [];
    const linkSet = new Set();

    const addLink = (s, t) => {
      if (!s || !t) return;
      const src = String(s);
      const tgt = String(t);
      if (src === tgt) return;

      // Validation: Both ends must exist in graph
      if (!nodeIdSet.has(src) || !nodeIdSet.has(tgt)) return;

      const key = `${src}|${tgt}`;
      const reverseKey = `${tgt}|${src}`;

      if (!linkSet.has(key) && !linkSet.has(reverseKey)) {
        linkSet.add(key);
        resolvedLinks.push({ source: src, target: tgt });
      }
    };

    // Source A: Explicit Links Table (The Neural Link System)
    const dbLinks = await safeSelect(
      "SELECT source_id, target_id, link_origin, created_at FROM links",
      "SELECT source_id, target_id FROM links"
    );
    
    // Map ended_at for items that iterated into successors
    const iterationEndTimes = new Map();

    dbLinks.forEach((l) => {
      addLink(l.source_id, l.target_id);
      
      // If it's a system link (Iteration), the source node "died" precisely at link creation
      if (l.link_origin === "system" && l.created_at) {
        iterationEndTimes.set(String(l.source_id), l.created_at);
      }
    });

    // Apply exact iteration end times to item nodes (overrides day-level farewell dates)
    itemNodes.forEach(n => {
       if (iterationEndTimes.has(n.id)) {
           n.ended_at = iterationEndTimes.get(n.id);
       }
    });

    // Source B: Plan Hierarchy (Parent -> Child)
    planNodes.forEach((p) => {
      if (
        p.parent_id &&
        p.parent_id !== "null" &&
        p.parent_id !== "undefined"
      ) {
        if (
          p.type === "project" &&
          p.stage_id &&
          p.stage_id !== "null" &&
          p.stage_id !== "undefined"
        ) {
          return;
        }
        addLink(p.parent_id, p.id);
      }
    });

    // Source B2: Stage Hierarchy (Goal -> Stage)
    stageNodes.forEach((s) => {
      if (
        s.parent_id &&
        s.parent_id !== "null" &&
        s.parent_id !== "undefined"
      ) {
        addLink(s.parent_id, s.id);
      }
    });

    // Source B3: Project → Stage Links
    planNodes.forEach((p) => {
      if (
        p.type === "project" &&
        p.stage_id &&
        p.stage_id !== "null" &&
        p.stage_id !== "undefined"
      ) {
        addLink(p.stage_id, p.id);
      }
    });

    // Source C: Habit-Item Links
    const habitItems = await db.getAllAsync(
      "SELECT habit_id, item_id FROM habit_items",
    );
    habitItems.forEach((hi) => addLink(hi.habit_id, hi.item_id));

    // Source D: Category Hierarchy (Category -> SubCategory)
    categoryNodes.forEach((c) => {
      if (c.parent_id && c.parent_id !== "null") {
        addLink(c.parent_id, c.id);
      }
    });

    // Source E: Item -> Category Links
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id, parent_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addLink(i.category_id, i.id);
      }
      // Source F: Stack -> Child Entity Links (parent_id)
      if (i.parent_id) {
        addLink(i.parent_id, i.id);
      }
    });

    // 统计每个节点的连接数（用于图谱中节点大小缩放）
    const connCountMap = {};
    resolvedLinks.forEach(l => {
      const src = typeof l.source === 'object' ? l.source.id : l.source;
      const tgt = typeof l.target === 'object' ? l.target.id : l.target;
      connCountMap[src] = (connCountMap[src] || 0) + 1;
      connCountMap[tgt] = (connCountMap[tgt] || 0) + 1;
    });
    allNodes.forEach(n => { n.connectionCount = connCountMap[String(n.id)] || 0; });

    return { nodes: allNodes, links: resolvedLinks };
  } catch (e) {
    console.error("Error getGraphData:", e);
    return { nodes: [], links: [] };
  }
};

/**
 * 获取图谱数据的时间跨度（最早/最晚 created_at）
 * 逐表查询，跳过缺少 created_at 列的表
 */
export const getGraphTimeRange = async () => {
  try {
    const queries = [
      "SELECT MIN(created_at) as mn, MAX(created_at) as mx FROM thoughts WHERE title IS NOT NULL AND title != '' AND title != '无题' AND created_at IS NOT NULL",
      "SELECT MIN(created_at) as mn, MAX(created_at) as mx FROM items WHERE created_at IS NOT NULL",
      "SELECT MIN(created_at) as mn, MAX(created_at) as mx FROM plans WHERE created_at IS NOT NULL",
      "SELECT MIN(created_at) as mn, MAX(created_at) as mx FROM stages WHERE created_at IS NOT NULL",
      "SELECT MIN(created_at) as mn, MAX(created_at) as mx FROM categories WHERE created_at IS NOT NULL",
    ];
    let minTime = Infinity, maxTime = -Infinity;
    for (const sql of queries) {
      try {
        const r = await db.getFirstAsync(sql);
        if (r?.mn != null && r.mn < minTime) minTime = r.mn;
        if (r?.mx != null && r.mx > maxTime) maxTime = r.mx;
      } catch (_) { /* table may lack created_at — skip */ }
    }
    if (minTime === Infinity) minTime = Date.now() - 365 * 24 * 60 * 60 * 1000;
    if (maxTime === -Infinity) maxTime = Date.now();
    return { minTime, maxTime };
  } catch (e) {
    console.error('getGraphTimeRange failed:', e);
    return { minTime: Date.now() - 365 * 24 * 60 * 60 * 1000, maxTime: Date.now() };
  }
};


/**
 * 获取单个节点及其所有关联的节点（递归展开整个连接网络）
 * 包含：links表、计划层级（Goal→Stage→Project→Action）、习惯-实体关联
 * @param {string} nodeId - 中心节点ID
 * @param {string} nodeType - 节点类型 ('thought', 'item', 'habit', 'goal', 'project')
 * @returns {Object} { nodes: [], links: [] }
 */
export const getNodeWithConnections = async (nodeId, nodeType = "thought") => {
  try {

    // ===== 1. 构建完整的邻接表（包含所有类型的链接）=====
    const adjacencyMap = new Map(); // nodeId -> Set of connected nodeIds

    const addEdge = (src, tgt) => {
      if (!src || !tgt) return;
      const s = String(src);
      const t = String(tgt);
      if (s === t) return;
      if (!adjacencyMap.has(s)) adjacencyMap.set(s, new Set());
      if (!adjacencyMap.has(t)) adjacencyMap.set(t, new Set());
      adjacencyMap.get(s).add(t);
      adjacencyMap.get(t).add(s);
    };

    // 来源A: links 表（@提及关联）
    const dbLinks = await db.getAllAsync(
      "SELECT source_id, target_id FROM links",
    );
    dbLinks.forEach((link) => addEdge(link.source_id, link.target_id));

    // 来源B: 计划层级 (plans.parent_id)
    const plans = await db.getAllAsync(
      "SELECT id, parent_id, stage_id, type FROM plans",
    );
    plans.forEach((p) => {
      if (
        p.parent_id &&
        p.parent_id !== "null" &&
        p.parent_id !== "undefined"
      ) {
        if (p.type === "project" && p.stage_id && p.stage_id !== "null") {
          // 跳过，由 stage_id 处理
        } else {
          addEdge(p.parent_id, p.id);
        }
      }
      if (p.stage_id && p.stage_id !== "null" && p.stage_id !== "undefined") {
        addEdge(p.stage_id, p.id);
      }
    });

    // 来源C: 阶段层级 (stages.plan_id → Goal)
    const stages = await db.getAllAsync("SELECT id, plan_id FROM stages");
    stages.forEach((s) => {
      if (s.plan_id && s.plan_id !== "null") {
        addEdge(s.plan_id, s.id);
      }
    });

    // 来源D: 习惯-实体关联 (habit_items)
    const habitItems = await db.getAllAsync(
      "SELECT habit_id, item_id FROM habit_items",
    );
    habitItems.forEach((hi) => addEdge(hi.habit_id, hi.item_id));

    // 来源E: 分类层级 (Category -> SubCategory)
    const categories = await db.getAllAsync(
      "SELECT id, parent_id FROM categories",
    );
    categories.forEach((c) => {
      if (c.parent_id && c.parent_id !== "null") {
        addEdge(c.parent_id, c.id);
      }
    });

    // 来源F: 实体-分类关联 (Category -> Item) + 堆叠关联 (Stack -> Child)
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id, parent_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addEdge(i.category_id, i.id);
      }
      // 堆叠 -> 子实体
      if (i.parent_id) {
        addEdge(i.parent_id, i.id);
      }
    });

    // ===== 2. BFS 遍历找到所有连通的节点 =====
    const visitedNodeIds = new Set();
    const nodesToVisit = [String(nodeId)];
    const allLinks = [];
    const linkSet = new Set();

    while (nodesToVisit.length > 0) {
      const currentId = nodesToVisit.shift();
      if (visitedNodeIds.has(currentId)) continue;

      visitedNodeIds.add(currentId);

      const neighbors = adjacencyMap.get(currentId);
      if (neighbors) {
        neighbors.forEach((neighborId) => {
          if (!visitedNodeIds.has(neighborId)) {
            nodesToVisit.push(neighborId);
          }
          // 记录链接（去重）
          const key = `${currentId}|${neighborId}`;
          const reverseKey = `${neighborId}|${currentId}`;
          if (!linkSet.has(key) && !linkSet.has(reverseKey)) {
            linkSet.add(key);
            allLinks.push({ source: currentId, target: neighborId });
          }
        });
      }
    }

    // ===== 3. 批量获取所有节点的详细信息（BUG #5 fix: 避免 N+1 查询）=====
    const nodeIds = [...visitedNodeIds];
    if (nodeIds.length === 0) return { nodes: [], links: [] };

    const placeholders = nodeIds.map(() => '?').join(',');
    const nodes = [];
    const foundIds = new Set();

    // 批量查询每张表 (增加 title 校验与软删除校验)
    const [thoughtRows, itemRows, planRows, stageRows, categoryRows] = await Promise.all([
      db.getAllAsync(`SELECT id, title FROM thoughts WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'`, nodeIds),
      db.getAllAsync(`SELECT id, title FROM items WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`, nodeIds),
      db.getAllAsync(`SELECT id, title, type FROM plans WHERE id IN (${placeholders}) AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`, nodeIds),
      db.getAllAsync(`SELECT id, title FROM stages WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`, nodeIds),
      db.getAllAsync(`SELECT id, title FROM categories WHERE id IN (${placeholders}) AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'`, nodeIds),
    ]);

    for (const row of thoughtRows) {
      const nid = String(row.id);
      if (!foundIds.has(nid)) {
        foundIds.add(nid);
        nodes.push({ id: nid, title: row.title || '无题', type: 'thought', isCenter: nid === String(nodeId) });
      }
    }
    for (const row of itemRows) {
      const nid = String(row.id);
      if (!foundIds.has(nid)) {
        foundIds.add(nid);
        nodes.push({ id: nid, title: row.title, type: 'item', isCenter: nid === String(nodeId) });
      }
    }
    for (const row of planRows) {
      const nid = String(row.id);
      if (!foundIds.has(nid)) {
        foundIds.add(nid);
        nodes.push({ id: nid, title: row.title, type: row.type, isCenter: nid === String(nodeId) });
      }
    }
    for (const row of stageRows) {
      const nid = String(row.id);
      if (!foundIds.has(nid)) {
        foundIds.add(nid);
        nodes.push({ id: nid, title: row.title || '未命名阶段', type: 'stage', isCenter: nid === String(nodeId) });
      }
    }
    for (const row of categoryRows) {
      const nid = String(row.id);
      if (!foundIds.has(nid)) {
        foundIds.add(nid);
        nodes.push({ id: nid, title: row.title, type: 'category', isCenter: nid === String(nodeId) });
      }
    }

    // ===== 4. 过滤链接，只保留两端都有节点的 =====
    const nodeIdSet = new Set(nodes.map((n) => n.id));
    const filteredLinks = allLinks.filter(
      (link) => nodeIdSet.has(link.source) && nodeIdSet.has(link.target),
    );

    return { nodes, links: filteredLinks };
  } catch (e) {
    console.error("Error getNodeWithConnections:", e);
    return { nodes: [], links: [] };
  }
};



/**
 * 获取完整想法树（所有层级一次性加载）
 * @returns {Array} 根节点列表，每个节点含 children 数组
 */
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

    // 构建 id → node 映射
    const nodeMap = {};
    rows.forEach(r => {
      nodeMap[r.id] = { ...r, type: r.type || 'thought', children: [] };
    });

    // 递归构建树
    const roots = [];
    rows.forEach(r => {
      const node = nodeMap[r.id];
      if (r.parent_id && nodeMap[r.parent_id]) {
        nodeMap[r.parent_id].children.push(node);
      } else {
        roots.push(node);
      }
    });

    // 排序：pile 在前，pinned 在前
    const sortNodes = (arr) => {
      arr.sort((a, b) => {
        if ((b.is_pinned || 0) !== (a.is_pinned || 0)) return (b.is_pinned || 0) - (a.is_pinned || 0);
        if (a.type === 'pile' && b.type !== 'pile') return -1;
        if (a.type !== 'pile' && b.type === 'pile') return 1;
        return (b.updated_at || 0) - (a.updated_at || 0);
      });
      arr.forEach(n => { if (n.children.length) sortNodes(n.children); });
    };
    sortNodes(roots);

    return roots;
  } catch (e) {
    console.error("Error getThoughtTree:", e);
    return [];
  }
};
