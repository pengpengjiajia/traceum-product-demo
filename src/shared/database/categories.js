import { db } from "./core";
import { generateId } from "@shared/utils/idGen";

/** 想法页「未分类」分类的固定 ID，与 DB seed 一致 */
export const THOUGHT_UNCATEGORIZED_ID = 'cat_thought_uncategorized';

/** 想法页「日记本」分类的固定 ID，与 DB seed 一致 */
export const THOUGHT_DIARY_ID = 'cat_thought_diary';

/** 仓库页「未分类」分类的固定 ID，与 DB seed 一致，不可删除 */
export const WAREHOUSE_UNCATEGORIZED_ID = 'cat_warehouse_uncategorized';

export const getCategoriesWithItems = async () => {
  try {
    // 1. Get All Categories
    const categoriesResult = await db.getAllAsync("SELECT * FROM categories WHERE domain = 'warehouse' OR domain IS NULL");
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
    const allItems = itemsResult.map((item) => ({
      ...item,
      isStack: !!item.is_stack,
      isPinned: !!item.is_pinned,
      biography: item.biography ? JSON.parse(item.biography) : [],
      linkCount: item.link_count || 0,
    }));

    // 3. Structure Items (Stacks vs Regular)
    const stackItems = allItems.filter((i) => i.isStack);
    const regularItems = allItems.filter((i) => !i.isStack);
    stackItems.forEach((stack) => {
      stack.children = allItems.filter((i) => i.parent_id === stack.id);
    });

    const topLevelItems = [...stackItems, ...regularItems].filter(
      (i) => !i.parent_id,
    );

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
    domain, domain,
  );
  const nextOrder = (maxResult?.maxOrder ?? -1) + 1;
  await db.runAsync(
      "INSERT INTO categories (id, title, type, domain, display_order) VALUES (?, ?, ?, ?, ?)",
      id, title, type, domain, nextOrder,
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
    "SELECT domain FROM categories WHERE id = ?", parentId,
  );
  const parentDomain = parentCat?.domain || 'warehouse';

  await db.runAsync(
    "INSERT INTO categories (id, title, subtitle, parent_id, type, display_order, domain) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id, title, subtitle, parentId, "sub", nextOrder, parentDomain,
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
  console.log('[migrateLooseThoughts] changes=', result?.changes);
  return result?.changes || 0;
};

/**
 * 迁移想法从一个分类到另一个（fromId → toId）
 */
export const migrateThoughtsBetweenCategories = async (fromCategoryId, toCategoryId) => {
  const result = await db.runAsync(
    "UPDATE thoughts SET parent_id = ? WHERE parent_id = ? AND deleted_at IS NULL",
    toCategoryId, fromCategoryId,
  );
  console.log('[migrateThoughts] changes=', result?.changes);
  return result?.changes || 0;
};

/**
 * 迁移仓库实体从一个分类到另一个（fromId → toId）
 * 与想法页的 migrateThoughtsBetweenCategories 对称
 */
export const migrateItemsBetweenCategories = async (fromCategoryId, toCategoryId) => {
  const result = await db.runAsync(
    "UPDATE items SET category_id = ? WHERE category_id = ? AND deleted_at IS NULL AND parent_id IS NULL",
    toCategoryId, fromCategoryId,
  );
  console.log('[migrateItems] changes=', result?.changes);
  return result?.changes || 0;
};

export const updateCategoryTitle = async (id, title, subtitle = null) => {
  if (subtitle !== null) {
    await db.runAsync(
      "UPDATE categories SET title = ?, subtitle = ? WHERE id = ?",
      title, subtitle, id,
    );
  } else {
    await db.runAsync(
      "UPDATE categories SET title = ? WHERE id = ?",
      title, id,
    );
  }
};


export const deleteCategory = async (id) => {
  // 不可删除的系统分类
  if (id === THOUGHT_DIARY_ID) return false;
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
        "SELECT domain FROM categories WHERE id = ?", id
      );
      const domain = catRow?.domain || 'warehouse';

      const now = Date.now();

      for (const cId of allCategoryIds) {
        if (domain === 'thought') {
          // 想法域：将该分类下的想法上移到父级分类（保留内容，不进回收站）
          const thisCat = await db.getFirstAsync(
            "SELECT parent_id FROM categories WHERE id = ?", cId
          );
          const parentCatId = thisCat?.parent_id || null;
          if (parentCatId === WAREHOUSE_UNCATEGORIZED_ID || parentCatId === THOUGHT_UNCATEGORIZED_ID || !parentCatId) {
            // 归还到未分类
            await db.runAsync(
              "UPDATE thoughts SET parent_id = 'cat_thought_uncategorized' WHERE parent_id = ? AND deleted_at IS NULL",
              cId
            );
          } else {
            // 归还到上级分类
            await db.runAsync(
              "UPDATE thoughts SET parent_id = ? WHERE parent_id = ? AND deleted_at IS NULL",
              parentCatId, cId
            );
          }
        } else {
          // 仓库域：物理删除该分类下的实体及其关联数据
          const items = await db.getAllAsync("SELECT id FROM items WHERE category_id = ?", cId);
          for (const item of items) {
            await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", item.id, item.id);
            await db.runAsync("DELETE FROM habit_items WHERE item_id = ?", item.id);
            await db.runAsync("DELETE FROM item_logs WHERE item_id = ?", item.id);
            await db.runAsync("DELETE FROM diary_mentions WHERE item_id = ?", item.id);
          }
          await db.runAsync("DELETE FROM items WHERE category_id = ?", cId);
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
;

export const createStack = async (categoryId, stackItem, childrenIds) => {
  await db.withTransactionAsync(async () => {
    const bio = JSON.stringify(stackItem.biography || []);
    await db.runAsync(
      `INSERT INTO items (id, category_id, parent_id, title, image, date, price, status, is_stack, biography, created_at, dusty_date) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      stackItem.id,
      categoryId,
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
    );

    for (const childId of childrenIds) {
      await db.runAsync(
        "UPDATE items SET parent_id = ?, category_id = NULL WHERE id = ?",
        stackItem.id,
        childId,
      );
    }
  });
};

export const moveItem = async (itemId, targetCategoryId) => {
  const maxOrderResult = targetCategoryId
    ? await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
        targetCategoryId,
      )
    : await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id IS NULL",
      );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  await db.runAsync(
    "UPDATE items SET category_id = ?, parent_id = NULL, display_order = ? WHERE id = ?",
    targetCategoryId, nextOrder, itemId,
  );
};


export const getAllCategories = async (domain = 'warehouse') => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM categories WHERE (domain = ? OR (? = 'warehouse' AND domain IS NULL)) ORDER BY display_order ASC, id ASC",
      domain, domain,
    );
} catch (e) {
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
       INNER JOIN categories child ON child.parent_id = c.id`
    );
    for (const parent of parents) {
      // 该分类是否有直属实体？
      const items = await db.getAllAsync(
        "SELECT id FROM items WHERE category_id = ?", parent.id
      );
      if (items.length === 0) continue;

      // 找第一个子栏（按 display_order）
      const firstChild = await db.getFirstAsync(
        "SELECT id FROM categories WHERE parent_id = ? ORDER BY display_order ASC LIMIT 1",
        parent.id
      );
      if (!firstChild) continue;

      // 迁移
      await db.runAsync(
        "UPDATE items SET category_id = ? WHERE category_id = ?",
        firstChild.id, parent.id
      );
    }
  } catch (e) {
    console.error('cleanupOrphanedItems failed:', e);
  }
};
