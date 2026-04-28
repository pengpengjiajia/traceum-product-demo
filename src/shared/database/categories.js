import { db } from "./core";
import { generateId } from "@shared/utils/idGen";

/** 想法页「未分类」分类的固定 ID，与 DB seed 一致 */
export const THOUGHT_UNCATEGORIZED_ID = "cat_thought_uncategorized";

/** 想法页「日记本」分类的固定 ID，与 DB seed 一致 */
export const THOUGHT_DIARY_ID = "cat_thought_diary";

/** 仓库页「未分类」分类的固定 ID，与 DB seed 一致，不可删除 */
export const WAREHOUSE_UNCATEGORIZED_ID = "cat_warehouse_uncategorized";

export const isWarehouseUncategorizedCategory = (categoryId) =>
  categoryId == null || String(categoryId) === WAREHOUSE_UNCATEGORIZED_ID;

export const normalizeWarehouseCategoryId = (categoryId) =>
  isWarehouseUncategorizedCategory(categoryId) ? WAREHOUSE_UNCATEGORIZED_ID : categoryId;

export const resolveUncategorizedSince = ({
  previousCategoryId,
  previousUncategorizedSince,
  nextCategoryId,
  now = Date.now(),
}) => {
  if (!isWarehouseUncategorizedCategory(nextCategoryId)) {
    return null;
  }
  if (isWarehouseUncategorizedCategory(previousCategoryId)) {
    return previousUncategorizedSince || now;
  }
  return now;
};

const safeParseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (_error) {
    return fallback;
  }
};

const getCategoryItemCustomFields = (item) => {
  const customFields = safeParseJson(item.custom_fields, []);
  if (
    customFields.length === 0 &&
    (item.purchase_reason || (item.purchase_tags && item.purchase_tags !== "[]"))
  ) {
    return [
      {
        id: "field_migrated_purchase",
        title: "购买动机",
        content: item.purchase_reason || "",
        tags: safeParseJson(item.purchase_tags, []),
      },
    ];
  }
  return customFields;
};

const hydrateCategoryItem = (item) => ({
  ...item,
  isStack: !!item.is_stack,
  isPinned: !!item.is_pinned,
  biography: safeParseJson(item.biography, []),
  purchaseReason: item.purchase_reason || "",
  expectedValue: item.expected_value || "",
  purchaseTags: safeParseJson(item.purchase_tags, []),
  expectedTags: safeParseJson(item.expected_tags, []),
  customFields: getCategoryItemCustomFields(item),
  basicProperties: safeParseJson(item.basic_properties, []),
  detailTemplateId: item.detail_template_id || null,
  linkCount: item.link_count || 0,
});

export const getCategoriesWithItems = async () => {
  try {
    // 1. Get All Categories
    const categoriesResult = await db.getAllAsync(
      "SELECT * FROM categories WHERE domain = 'warehouse' OR domain IS NULL",
    );
    const categories = [...categoriesResult];

    // 2. Get All Items (Ordered by display_order)
    const itemsResult = await db.getAllAsync(
      `SELECT i.*, COUNT(l.id) as link_count
       FROM items i
       LEFT JOIN links l ON l.target_id = i.id AND l.target_type = 'item'
       WHERE i.deleted_at IS NULL
       GROUP BY i.id
       ORDER BY i.display_order ASC`,
    );
    const allItems = itemsResult.map(hydrateCategoryItem);

    // 3. Structure Items (Stacks vs Regular)
    const stackItems = allItems.filter((i) => i.isStack);
    const regularItems = allItems.filter((i) => !i.isStack);
    stackItems.forEach((stack) => {
      stack.children = allItems.filter((i) => i.parent_id === stack.id);
    });

    const topLevelItems = [...stackItems, ...regularItems].filter((i) => !i.parent_id);

    // 4. Structure Categories (Recursive Tree)
    const buildTree = (categories, items, parentId = null) => {
      return categories
        .filter((c) => c.parent_id === parentId) // Find children of current parent
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)) // Sort by display_order
        .map((cat) => ({
          ...cat,
          noDelete: cat.id === WAREHOUSE_UNCATEGORIZED_ID,
          // 1. Direct Items for this category
          items: topLevelItems.filter((i) => i.category_id === cat.id),
          // 2. Recursive Children
          children: buildTree(categories, items, cat.id),
        }));
    };

    const structuredCategories = buildTree(categories, topLevelItems, null);

    // 「未分类」已是 categories 表的真实记录（cat_warehouse_uncategorized）
    // buildTree 会自然地将其排在首位（display_order = -1），无需注入虚拟节点
    return structuredCategories;
  } catch (e) {
    console.error("Error fetching data:", e);
    return [];
  }
};

export const insertCategory = async (title, type = "single", domain = "warehouse") => {
  const id = generateId();
  // 获取该 domain 下的最大 display_order
  const maxResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM categories WHERE (domain = ? OR (? = 'warehouse' AND domain IS NULL)) AND parent_id IS NULL",
    domain,
    domain,
  );
  const nextOrder = (maxResult?.maxOrder ?? -1) + 1;
  await db.runAsync(
    "INSERT INTO categories (id, title, type, domain, display_order) VALUES (?, ?, ?, ?, ?)",
    id,
    title,
    type,
    domain,
    nextOrder,
  );
  return id;
};

export const insertSubCategory = async (parentId, title, subtitle) => {
  const id = generateId();
  const maxResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM categories WHERE parent_id = ?",
    parentId,
  );
  const nextOrder = (maxResult?.maxOrder ?? -1) + 1;

  // 从 DB 读取父级 domain（warehouse / thought）
  const parentCat = await db.getFirstAsync(
    "SELECT domain FROM categories WHERE id = ?",
    parentId,
  );
  const parentDomain = parentCat?.domain || "warehouse";

  await db.runAsync(
    "INSERT INTO categories (id, title, subtitle, parent_id, type, display_order, domain) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    subtitle,
    parentId,
    "sub",
    nextOrder,
    parentDomain,
  );

  return { id, nextOrder };
};

/**
 * 迁移「未分类」下的想法到目标分类
 * 覆盖两个路径：cat_thought_uncategorized （正常） + IS NULL（乐观兼容少量老数据）
 */
export const migrateLooseThoughtsToCategory = async (targetCategoryId) => {
  const result = await db.runAsync(
    "UPDATE thoughts SET parent_id = ? WHERE (parent_id = 'cat_thought_uncategorized' OR parent_id IS NULL OR parent_id = '') AND deleted_at IS NULL AND COALESCE(type, 'thought') IN ('thought', 'pile')",
    targetCategoryId,
  );
  return result?.changes || 0;
};

/**
 * 迁移想法从一个分类到另一个（fromId → toId）
 */
export const migrateThoughtsBetweenCategories = async (fromCategoryId, toCategoryId) => {
  const result = await db.runAsync(
    "UPDATE thoughts SET parent_id = ? WHERE parent_id = ? AND deleted_at IS NULL",
    toCategoryId,
    fromCategoryId,
  );
  return result?.changes || 0;
};

/**
 * 迁移仓库实体从一个分类到另一个（fromId → toId）
 * 与想法页的 migrateThoughtsBetweenCategories 对称
 */
export const migrateItemsBetweenCategories = async (fromCategoryId, toCategoryId) => {
  const targetCategoryId = normalizeWarehouseCategoryId(toCategoryId);
  const nextUncategorizedSince = resolveUncategorizedSince({
    previousCategoryId: fromCategoryId,
    nextCategoryId: targetCategoryId,
  });
  const result = await db.runAsync(
    "UPDATE items SET category_id = ?, uncategorized_since = ? WHERE category_id = ? AND deleted_at IS NULL AND parent_id IS NULL",
    targetCategoryId,
    nextUncategorizedSince,
    fromCategoryId,
  );
  return result?.changes || 0;
};

export const updateCategoryTitle = async (id, title, subtitle = null) => {
  if (subtitle !== null) {
    await db.runAsync(
      "UPDATE categories SET title = ?, subtitle = ? WHERE id = ?",
      title,
      subtitle,
      id,
    );
  } else {
    await db.runAsync("UPDATE categories SET title = ? WHERE id = ?", title, id);
  }
};

const collectItemDescendantIds = async (rootIds) => {
  const seen = new Set(rootIds.filter(Boolean));
  const descendants = [];
  let frontier = [...seen];

  while (frontier.length > 0) {
    const placeholders = frontier.map(() => "?").join(",");
    const rows = await db.getAllAsync(
      `SELECT id FROM items WHERE parent_id IN (${placeholders})`,
      ...frontier,
    );
    frontier = rows
      .map((row) => row.id)
      .filter((itemId) => {
        if (!itemId || seen.has(itemId)) return false;
        seen.add(itemId);
        descendants.push(itemId);
        return true;
      });
  }

  return descendants;
};

export const deleteCategory = async (id) => {
  // 不可删除的系统分类
  if (id === THOUGHT_DIARY_ID) return false;
  if (id === THOUGHT_UNCATEGORIZED_ID) return false;
  if (id === WAREHOUSE_UNCATEGORIZED_ID) return false;
  try {
    await db.withTransactionAsync(async () => {
      // ── 递归收集所有子孙分类 ID ──
      const collectDescendantIds = async (parentId) => {
        const children = await db.getAllAsync(
          "SELECT id FROM categories WHERE parent_id = ?",
          parentId,
        );
        let ids = children.map((c) => c.id);
        for (const childId of [...ids]) {
          const grandchildren = await collectDescendantIds(childId);
          ids = ids.concat(grandchildren);
        }
        return ids;
      };

      const descendantIds = await collectDescendantIds(id);
      const allCategoryIds = [id, ...descendantIds];

      // ── 判断 domain ──
      const catRow = await db.getFirstAsync(
        "SELECT domain, parent_id FROM categories WHERE id = ?",
        id,
      );
      const domain = catRow?.domain || "warehouse";

      const placeholders = allCategoryIds.map(() => "?").join(",");
      await db.runAsync(
        `UPDATE board_groups SET category_id = NULL WHERE category_id IN (${placeholders})`,
        ...allCategoryIds,
      );

      if (domain === "thought") {
        const rootParentId = catRow?.parent_id || null;
        const targetCategoryId =
          rootParentId &&
          rootParentId !== WAREHOUSE_UNCATEGORIZED_ID &&
          !allCategoryIds.includes(rootParentId)
            ? rootParentId
            : THOUGHT_UNCATEGORIZED_ID;

        await db.runAsync(
          `UPDATE thoughts SET parent_id = ? WHERE parent_id IN (${placeholders})`,
          targetCategoryId,
          ...allCategoryIds,
        );
      } else {
        // 仓库域：分类本身物理删除，实体进入回收站。
        // 根实体迁到未分类，避免恢复时指向已删除分类造成硬孤儿。
        const now = Date.now();
        const directlyCategorizedItems = await db.getAllAsync(
          `SELECT id, parent_id FROM items WHERE category_id IN (${placeholders})`,
          ...allCategoryIds,
        );
        const seedItemIds = directlyCategorizedItems
          .map((item) => item.id)
          .filter(Boolean);
        const descendantItemIds = await collectItemDescendantIds(seedItemIds);
        const allItemIds = [...new Set([...seedItemIds, ...descendantItemIds])];

        if (allItemIds.length > 0) {
          const itemPlaceholders = allItemIds.map(() => "?").join(",");
          await db.runAsync(
            `UPDATE items
                SET deleted_at = COALESCE(deleted_at, ?),
                    updated_at = ?
              WHERE id IN (${itemPlaceholders})`,
            now,
            now,
            ...allItemIds,
          );
        }

        const topLevelItemIds = directlyCategorizedItems
          .filter((item) => item.id && !item.parent_id)
          .map((item) => item.id);
        if (topLevelItemIds.length > 0) {
          const topLevelPlaceholders = topLevelItemIds.map(() => "?").join(",");
          await db.runAsync(
            `UPDATE items
                SET category_id = ?,
                    uncategorized_since = COALESCE(uncategorized_since, ?)
              WHERE id IN (${topLevelPlaceholders})`,
            WAREHOUSE_UNCATEGORIZED_ID,
            now,
            ...topLevelItemIds,
          );
        }

        const childItemIds = allItemIds.filter(
          (itemId) => !topLevelItemIds.includes(itemId),
        );
        if (childItemIds.length > 0) {
          const childPlaceholders = childItemIds.map(() => "?").join(",");
          await db.runAsync(
            `UPDATE items
                SET category_id = NULL,
                    uncategorized_since = NULL
              WHERE id IN (${childPlaceholders})`,
            ...childItemIds,
          );
        }
      }

      // ── 删除分类本身（物理删除，分类无回收站概念） ──
      for (const cId of descendantIds) {
        await db.runAsync("DELETE FROM categories WHERE id = ?", cId);
      }
      await db.runAsync("DELETE FROM categories WHERE id = ?", id);
    });
    return true;
  } catch (e) {
    console.error("deleteCategory failed:", e);
    return false;
  }
};
export const createStack = async (categoryId, stackItem, childrenIds) => {
  await db.withTransactionAsync(async () => {
    const bio = JSON.stringify(stackItem.biography || []);
    const stackCategoryId = normalizeWarehouseCategoryId(categoryId);
    const uncategorizedSince = resolveUncategorizedSince({
      nextCategoryId: stackCategoryId,
    });
    await db.runAsync(
      `INSERT INTO items (id, category_id, parent_id, title, image, date, price, status, is_stack, biography, created_at, dusty_date, uncategorized_since)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      stackItem.id,
      stackCategoryId,
      null,
      stackItem.title,
      null,
      null,
      null,
      null,
      1,
      bio,
      Date.now(),
      null,
      uncategorizedSince,
    );

    for (const childId of childrenIds) {
      await db.runAsync(
        "UPDATE items SET parent_id = ?, category_id = NULL, uncategorized_since = NULL WHERE id = ?",
        stackItem.id,
        childId,
      );
    }
  });
};

export const moveItem = async (itemId, targetCategoryId) => {
  const now = Date.now();
  const normalizedTargetCategoryId = normalizeWarehouseCategoryId(targetCategoryId);
  const currentItem = await db.getFirstAsync(
    "SELECT category_id, uncategorized_since FROM items WHERE id = ?",
    itemId,
  );

  let maxOrderResult;
  if (isWarehouseUncategorizedCategory(normalizedTargetCategoryId)) {
    maxOrderResult = await db.getFirstAsync(
      "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ? OR category_id IS NULL",
      WAREHOUSE_UNCATEGORIZED_ID,
    );
  } else {
    maxOrderResult = await db.getFirstAsync(
      "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
      normalizedTargetCategoryId,
    );
  }
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;
  const nextUncategorizedSince = resolveUncategorizedSince({
    previousCategoryId: currentItem?.category_id,
    previousUncategorizedSince: currentItem?.uncategorized_since,
    nextCategoryId: normalizedTargetCategoryId,
    now,
  });

  await db.runAsync(
    "UPDATE items SET category_id = ?, parent_id = NULL, display_order = ?, uncategorized_since = ?, updated_at = ? WHERE id = ?",
    normalizedTargetCategoryId,
    nextOrder,
    nextUncategorizedSince,
    now,
    itemId,
  );
};

export const getAllCategories = async (domain = "warehouse") => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM categories WHERE (domain = ? OR (? = 'warehouse' AND domain IS NULL)) ORDER BY display_order ASC, id ASC",
      domain,
      domain,
    );
  } catch (_error) {
    return [];
  }
};

export const reorderCategories = async (orderedIds) => {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.runAsync(
        "UPDATE categories SET display_order = ? WHERE id = ?",
        i,
        orderedIds[i],
      );
    }
  });
};

/**
 * 清理"悬挂"在非叶子分类的实体
 * 如果某分类有子栏，但还有实体直接挂在该分类 → 迁移到第一个子栏
 */
export const cleanupOrphanedItems = async () => {
  try {
    // 找到所有有子栏的分类
    const parents = await db.getAllAsync(
      `SELECT DISTINCT c.id FROM categories c
       INNER JOIN categories child ON child.parent_id = c.id`,
    );
    for (const parent of parents) {
      // 该分类是否有直属实体？
      const items = await db.getAllAsync(
        "SELECT id FROM items WHERE category_id = ?",
        parent.id,
      );
      if (items.length === 0) continue;

      // 找第一个子栏（按 display_order）
      const firstChild = await db.getFirstAsync(
        "SELECT id FROM categories WHERE parent_id = ? ORDER BY display_order ASC LIMIT 1",
        parent.id,
      );
      if (!firstChild) continue;

      // 迁移
      await db.runAsync(
        "UPDATE items SET category_id = ?, uncategorized_since = NULL WHERE category_id = ?",
        firstChild.id,
        parent.id,
      );
    }
  } catch (e) {
    console.error("cleanupOrphanedItems failed:", e);
  }
};
