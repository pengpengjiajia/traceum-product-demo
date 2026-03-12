import { db } from "./core";
import { insertThought } from "./thoughts";

export const getOrCreateNode = async (title, type = "thought") => {
  try {
    // ==================== 实体 (item) 类型 ====================
    if (type === "item") {
      // 1. 先查找已有实体
      const existingItem = await db.getFirstAsync(
        "SELECT * FROM items WHERE title = ?",
        title,
      );
      if (existingItem) {
        return { ...existingItem, type: "item" };
      }

      // 2. 获取或创建"未分类"分类
      let defaultCategory = await db.getFirstAsync(
        "SELECT * FROM categories WHERE title = '未分类'",
      );
      if (!defaultCategory) {
        const catId = Date.now().toString();
        await db.runAsync(
          "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
          catId,
          "未分类",
          "single",
        );
        defaultCategory = { id: catId };
      }

      // 3. 创建新实体
      const itemId = Date.now().toString();
      const dateStr = new Date().toISOString().split("T")[0];
      await db.runAsync(
        `INSERT INTO items (id, category_id, title, image, date, price, status, is_stack, biography, created_at, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        defaultCategory.id,
        title,
        null,
        dateStr,
        null,
        "使用中",
        0,
        "[]",
        Date.now(),
        0,
      );
      return { id: itemId, title, type: "item" };
    }

    // ==================== 想法 (thought) 类型 ====================
    // 1. Check if exists in THOUGHTS
    const existing = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE title = ?",
      title,
    );
    if (existing) {
      return { ...existing, type: "thought" };
    }

    // 2. Create if not (Insert into THOUGHTS)
    const now = Date.now();
    const dateStr = new Date().toISOString().split("T")[0];
    const id = await insertThought(title, "", dateStr, []);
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

export const getAllPiles = async () => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM thoughts WHERE type = 'pile' ORDER BY is_pinned DESC, title ASC, updated_at DESC",
    );
  } catch (e) {
    console.error("Error getAllPiles:", e);
    return [];
  }
};

export const getAllNodes = async (parentId) => {
  try {
    let query =
      `SELECT *, (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count,
       (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count,
       (SELECT COUNT(*) FROM links l WHERE l.target_id = thoughts.id) AS backlink_count
       FROM thoughts`;
    const params = [];

    if (parentId !== undefined) {
      if (parentId === null) {
        query += ' WHERE (parent_id IS NULL OR parent_id = "")';
      } else {
        query += " WHERE parent_id = ?";
        params.push(parentId);
      }
    }

    // 1. Fetch Thoughts
    const thoughts = await db.getAllAsync(query, params);
    // Use stored type or default to 'thought'
    const tNodes = thoughts.map((t) => ({ ...t, type: t.type || "thought" }));

    // 2. Fetch Diaries (Treat as Nodes)
    // Logic: Diaries don't have parents.
    // If fetching ROOT (parentId === null) or ALL (parentId === undefined), include diaries.
    // If fetching specific pile children (parentId === 'xxx'), do NOT include diaries.
    let dNodes = [];
    if (parentId === undefined || parentId === null) {
      const diaries = await db.getAllAsync("SELECT * FROM diaries");
      dNodes = diaries.map((d) => ({
        id: String(d.id),
        title: d.title || `日记 ${d.date}`,
        content: d.content,
        updated_at: d.created_at, // Use creation time for sort
        status: "diary", // Changed from completed to diary
        type: "diary",
      }));
    }

    // 3. Merge and Sort
    return [...tNodes, ...dNodes].sort((a, b) => {
      const aPinned = a.is_pinned || 0;
      const bPinned = b.is_pinned || 0;
      if (aPinned !== bPinned) return bPinned - aPinned; // Pinned first
      return b.updated_at - a.updated_at; // Then by date
    });
  } catch (e) {
    console.error("Error getAllNodes:", e);
    return [];
  }
};

export const searchNodes = async (query) => {
  try {
    if (!query) return [];
    // UNION search: Thoughts + Items + Plans + Stages + Categories
    // 返回 subtype 用于分类显示 (goal/project/habit)
    const sql = `
            SELECT id, title, 'thought' as type, NULL as subtype FROM thoughts WHERE title LIKE ? 
            UNION 
            SELECT id, title, 'item' as type, NULL as subtype FROM items WHERE title LIKE ?
            UNION
            SELECT id, title, 'plan' as type, type as subtype FROM plans WHERE title LIKE ?
            UNION
            SELECT id, title, 'stage' as type, NULL as subtype FROM stages WHERE title LIKE ?
            UNION
            SELECT id, title, 'category' as type, NULL as subtype FROM categories WHERE title LIKE ?
            ORDER BY title ASC 
            LIMIT 20
        `;
    const wildcard = `%${query}%`;
    return await db.getAllAsync(
      sql,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
    );
  } catch (e) {
    console.error("Error searchNodes:", e);
    return [];
  }
};

export const deleteNode = async (id) => {
  try {
    // 1. Get Node/Thought Title (Check both tables)
    let title = null;
    let node = await db.getFirstAsync("SELECT title FROM nodes WHERE id = ?", [
      id,
    ]);
    if (!node) {
      node = await db.getFirstAsync("SELECT title FROM thoughts WHERE id = ?", [
        id,
      ]);
    }
    if (node) title = node.title;

    if (title) {
      // 2. Find and Delete associated Diaries (where title matches)
      // Note: This logic seems aggressive but per current design
      const diaries = await db.getAllAsync(
        "SELECT id FROM diaries WHERE title = ?",
        [title],
      );
      for (const d of diaries) {
        await db.runAsync("DELETE FROM diaries WHERE id = ?", [d.id]);
        await db.runAsync("DELETE FROM diary_mentions WHERE diary_id = ?", [
          d.id,
        ]);
      }
    }

    // 3. Delete from BOTH tables to be safe (since we had a split brain)
    await db.runAsync("DELETE FROM nodes WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", [id]);

    // 4. Delete Links
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? OR target_id = ?",
      [id, id],
    );

  } catch (e) {
    console.error("Error deleteNode:", e);
    throw e; // Rethrow to let UI know
  }
};

export const createLink = async (
  sourceId,
  sourceType,
  targetId,
  targetType = "node",
) => {
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      sourceId,
      sourceType,
      targetId,
      targetType,
      Date.now(),
    );

  } catch (e) {
    console.error("Error createLink:", e);
  }
};

export const updateLinkLabel = async (sourceId, targetId, label) => {
  try {
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label, sourceId, targetId
    );
    // 也尝试反向
    await db.runAsync(
      "UPDATE links SET label = ? WHERE source_id = ? AND target_id = ?",
      label, targetId, sourceId
    );
    return true;
  } catch (e) {
    console.error("updateLinkLabel failed:", e);
    return false;
  }
};

export const getEntityLinks = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      `
            SELECT i.* 
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_id = ? AND l.target_type IN ('item', 'item_manual')
        `,
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getEntityLinks:", e);
    return [];
  }
};

export const getAllLinksFromSource = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM links WHERE source_id = ?",
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getAllLinksFromSource:", e);
    return [];
  }
};

export const deleteLink = async (sourceId, targetId, targetType) => {
  try {
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ?",
      sourceId,
      targetId,
      targetType,
    );

  } catch (e) {
    console.error("Error deleteLink:", e);
  }
};

/**
 * 通用 @提及 → 链接同步函数
 * 从文本内容中提取所有 @Name，搜索匹配的实体，然后：
 * 1. 为新增的 @提及 创建链接
 * 2. 删除已移除的 @提及 对应的链接
 *
 * @param {string} sourceId - 来源实体的 ID
 * @param {string} sourceType - 来源实体的类型 (如 'plan', 'thought', 'stage', 'category', 'item')
 * @param {string} content - 包含 @提及 的文本内容
 */
export const syncMentionLinks = async (sourceId, sourceType, content) => {
  try {
    if (!sourceId || !content) return;

    // 1. 用正则提取所有 @Name
    const matches = [...content.matchAll(/@([^\s@]+)/g)];
    const currentTargets = new Map(); // key: "targetId:targetType", value: {id, type}

    // 2. 逐个搜索匹配的实体
    for (const m of matches) {
      let name = m[1];
      // 去除末尾的中英文标点
      name = name.replace(/[.,;!?，。；！？]+$/, "");
      if (!name) continue;

      // 搜索所有实体类型（想法、实体、规划、阶段、分类）
      const results = await searchNodes(name);
      // 精确匹配标题（不区分大小写）
      const exactMatch = results.find(
        (r) => r.title.toLowerCase() === name.toLowerCase(),
      );

      if (exactMatch) {
        // 确定实际的 targetType
        let targetType = exactMatch.type;
        // plan 类型统一为 'plan'（不细分 goal/project/habit）
        if (targetType === "plan") targetType = "plan";

        // 不允许链接自己
        if (String(exactMatch.id) === String(sourceId)) continue;

        const key = `${exactMatch.id}:${targetType}`;
        currentTargets.set(key, {
          id: String(exactMatch.id),
          type: targetType,
        });
      }
    }

    // 3. 获取当前已有的链接
    const existingLinks = await getAllLinksFromSource(sourceId);

    // 4. 添加新链接（当前文本中有，数据库中没有的）
    for (const [key, target] of currentTargets.entries()) {
      const alreadyExists = existingLinks.some(
        (l) =>
          String(l.target_id) === target.id && l.target_type === target.type,
      );
      if (!alreadyExists) {
        await createLink(sourceId, sourceType, target.id, target.type);
      }
    }

    // 5. 删除过时链接（数据库中有，但当前文本中已移除的）
    // 只管理通过 @提及 创建的链接类型，不删除层级关系链接
    const managedTypes = [
      "item",
      "thought",
      "plan",
      "stage",
      "category",
      "diary",
      "node",
      "concept",
    ];
    for (const link of existingLinks) {
      if (!managedTypes.includes(link.target_type)) continue;

      const key = `${link.target_id}:${link.target_type}`;
      if (!currentTargets.has(key)) {
        await deleteLink(sourceId, link.target_id, link.target_type);
      }
    }
  } catch (e) {
    console.error("[syncMentionLinks] 同步失败:", e);
  }
};

// --- 反向链接系统 (Backlinks System) ---

/**
 * 获取指向 targetId 的所有反向链接
 * 支持多种来源类型：想法、行动、项目、目标等
 * 每条结果包含 source_type 字段，供 UI 区分图标/标签
 *
 * @param {string} targetId - 被引用的实体ID
 * @returns {Array} 反向链接列表，每项含 { id, title, content, date, source_type, ... }
 */
export const getBacklinks = async (targetId) => {
  try {
    // 查询所有指向 targetId 的链接，UNION 多表获取详情
    const results = await db.getAllAsync(
      `
      SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at,
             'thought' as source_type
      FROM links l
      JOIN thoughts t ON l.source_id = t.id
      WHERE l.target_id = ? AND l.source_type = 'thought'

      UNION ALL

      SELECT p.id, p.title, p.content, p.start_date as date, p.created_at, p.updated_at,
             p.type as source_type
      FROM links l
      JOIN plans p ON l.source_id = p.id
      WHERE l.target_id = ? AND l.source_type = 'plan'

      ORDER BY date DESC, updated_at DESC
      `,
      [targetId, targetId],
    );
    return results;
  } catch (e) {
    console.error("Error getBacklinks:", e);
    return [];
  }
};

/**
 * 查询想法已种植出的规划（行动/项目/目标）
 * 通过 links 表查找 source_type='thought' → target_type='plan' 的关联
 *
 * @param {string} thoughtId - 想法 ID
 * @returns {Array} 关联的规划列表，每项含 { id, title, type, status, ... }
 */
export const getLinkedPlansForThought = async (thoughtId) => {
  try {
    const results = await db.getAllAsync(
      `
      SELECT p.id, p.title, p.type, p.status, p.created_at
      FROM links l
      JOIN plans p ON l.target_id = p.id
      WHERE l.source_id = ? AND l.source_type = 'thought' AND l.target_type = 'plan'
      ORDER BY p.created_at DESC
      `,
      thoughtId,
    );
    return results;
  } catch (e) {
    console.error("Error getLinkedPlansForThought:", e);
    return [];
  }
};

export const getGraphData = async () => {
  try {

    // 1. Get All Items as Nodes (type='item')
    const items = await db.getAllAsync("SELECT id, title, image FROM items");
    const itemNodes = items.map((i) => ({ ...i, type: "item" }));

    // 2. Get All Thoughts as Nodes (Unified 'thought')
    // Note: Previously 'diaries' were distinct. Now everything is a thought.
    // If there are legacy diaries that haven't been migrated, they won't appear unless we query them.
    // Assuming implementation plan implies we stick to 'thoughts' table as source of truth.
    const thoughts = await db.getAllAsync("SELECT id, title FROM thoughts");
    const thoughtNodes = thoughts.map((t) => ({
      id: String(t.id),
      title: t.title || "无题",
      type: "thought",
    }));

    // 3. Get Plans (Habits, Goals, Projects)
    const plans = await db.getAllAsync(
      "SELECT id, title, type, parent_id, stage_id FROM plans",
    );
    const planNodes = plans.map((p) => ({
      id: String(p.id),
      title: p.title,
      type: p.type, // 'habit', 'goal', 'project'
      parent_id: String(p.parent_id),
      stage_id: p.stage_id ? String(p.stage_id) : null, // Projects link to Stages via stage_id
    }));

    // 4. Get Stages (阶段 - children of Goals)
    const stages = await db.getAllAsync(
      "SELECT id, title, plan_id FROM stages",
    );
    const stageNodes = stages.map((s) => ({
      id: String(s.id),
      title: s.title || "未命名阶段",
      type: "stage",
      parent_id: String(s.plan_id), // plan_id points to the parent Goal
    }));

    // 5. Get Categories
    const categories = await db.getAllAsync(
      "SELECT id, title, parent_id FROM categories",
    );
    const categoryNodes = categories.map((c) => ({
      id: String(c.id),
      title: c.title,
      type: "category",
      parent_id: c.parent_id ? String(c.parent_id) : null,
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
    const dbLinks = await db.getAllAsync(
      "SELECT source_id, target_id FROM links",
    );
    dbLinks.forEach((l) => addLink(l.source_id, l.target_id));

    // Source B: Plan Hierarchy (Parent -> Child)
    // Note: Skip projects that have stage_id - they link via Stage, not parent_id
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
    // Note: query items again or repurpose initial query to include category_id
    // Optimization: We already have 'items' array from Step 1 but it only selected id/title/image.
    // Let's re-fetch or assume we need to fetch category_id.
    // Better: In Step 1, select category_id.
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addLink(i.category_id, i.id);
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
      // Goal → Project/Action (通过 parent_id)
      if (
        p.parent_id &&
        p.parent_id !== "null" &&
        p.parent_id !== "undefined"
      ) {
        // 如果是 project 且有 stage_id，跳过 parent_id 链接（通过 stage 连接）
        if (p.type === "project" && p.stage_id && p.stage_id !== "null") {
          // 跳过，由 stage_id 处理
        } else {
          addEdge(p.parent_id, p.id);
        }
      }
      // Stage → Project (通过 stage_id)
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

    // 来源F: 实体-分类关联 (Category -> Item)
    // We need all items' category_id
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addEdge(i.category_id, i.id);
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

    // ===== 3. 获取所有节点的详细信息 =====
    const nodes = [];
    for (const nid of visitedNodeIds) {
      // 尝试 thoughts 表
      let node = await db.getFirstAsync(
        "SELECT id, title FROM thoughts WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title || "无题",
          type: "thought",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 items 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM items WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: "item",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 plans 表
      node = await db.getFirstAsync(
        "SELECT id, title, type FROM plans WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: node.type, // goal, project, habit
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 stages 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM stages WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title || "未命名阶段",
          type: "stage",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 categories 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM categories WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: "category",
          isCenter: nid === String(nodeId),
        });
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

// 插入一个链接（通用）
export const insertLink = async (
  sourceId,
  sourceType,
  targetId,
  targetType,
) => {
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
  try {
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      sourceId,
      sourceType,
      targetId,
      targetType,
      Date.now(),
    );
  } catch (e) {
    console.warn("insertLink failed", e);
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
        (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count,
        (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count
       FROM thoughts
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
