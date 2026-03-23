import { db } from "./core";
import { generateId } from "@shared/utils/idGen";

export const getCategoriesWithItems = async () => {
  try {
    // 1. Get All Categories
    const categoriesResult = await db.getAllAsync("SELECT * FROM categories");
    const categories = [...categoriesResult];

    // 2. Get All Items (Ordered by display_order)
    // EXCLUDE '待购买' (wishlist) items from the main inventory view
    const itemsResult = await db.getAllAsync(
      `SELECT i.*, COUNT(l.id) as link_count
       FROM items i
       LEFT JOIN links l ON l.target_id = i.id AND l.target_type = 'item'
       WHERE (i.status IS NULL OR i.status != "待购买")
       GROUP BY i.id
       ORDER BY i.display_order ASC`,
    );
    const allItems = itemsResult.map((item) => ({
      ...item,
      isStack: !!item.is_stack,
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
          // 1. Direct Items for this category
          items: topLevelItems.filter((i) => i.category_id === cat.id),
          // 2. Recursive Children
          children: buildTree(categories, items, cat.id),
        }));
    };

    const structuredCategories = buildTree(categories, topLevelItems, null);

    return structuredCategories;
  } catch (e) {
    console.error("Error fetching data:", e);
    return [];
  }
};

export const getWishlistItems = async () => {
  try {
    const result = await db.getAllAsync(
      'SELECT * FROM items WHERE status = "待购买" ORDER BY created_at DESC',
    );
    return result.map((item) => ({
      ...item,
      isStack: !!item.is_stack,
      biography: item.biography ? JSON.parse(item.biography) : [],
      purchaseTags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
      expectedTags: item.expected_tags ? JSON.parse(item.expected_tags) : [],
    }));
  } catch (e) {
    console.error("Error fetching wishlist:", e);
    return [];
  }
};

export const insertCategory = async (title, type = "single") => {
  const id = generateId();
  await db.runAsync(
    "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
    id,
    title,
    type,
  );
  return id;
};

export const insertSubCategory = async (parentId, title, subtitle) => {
  const id = generateId();
  // Get next display_order
  const maxResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM categories WHERE parent_id = ?",
    parentId,
  );
  const nextOrder = (maxResult?.maxOrder ?? -1) + 1;

  await db.withTransactionAsync(async () => {
    // 1. 插入新子栏
    await db.runAsync(
      "INSERT INTO categories (id, title, subtitle, parent_id, type, display_order) VALUES (?, ?, ?, ?, ?, ?)",
      id, title, subtitle, parentId, "sub", nextOrder,
    );

    // 2. 如果这是父分类的第一个子栏，自动迁移父分类的实体到新子栏
    //    避免实体"悬挂"在父分类上导致所有子栏都显示同样的实体
    if (nextOrder === 0) {
      await db.runAsync(
        "UPDATE items SET category_id = ? WHERE category_id = ?",
        id, parentId,
      );
    }
  });

  return id;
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
  try {
    await db.withTransactionAsync(async () => {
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

      for (const cId of allCategoryIds) {
        const items = await db.getAllAsync("SELECT id FROM items WHERE category_id = ?", cId);
        for (const item of items) {
          await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", item.id, item.id);
          await db.runAsync("DELETE FROM habit_items WHERE item_id = ?", item.id);
          await db.runAsync("DELETE FROM item_logs WHERE item_id = ?", item.id);
          await db.runAsync("DELETE FROM diary_mentions WHERE item_id = ?", item.id);
        }
        await db.runAsync("DELETE FROM items WHERE category_id = ?", cId);
      }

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
  // 1. Get Max Order in target category
  const maxOrderResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
    targetCategoryId,
  );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  await db.runAsync(
    "UPDATE items SET category_id = ?, parent_id = NULL, display_order = ? WHERE id = ?",
    targetCategoryId,
    nextOrder,
    itemId,
  );
};



export const getAllCategories = async () => {
  try {
    return await db.getAllAsync("SELECT * FROM categories ORDER BY id ASC");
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
