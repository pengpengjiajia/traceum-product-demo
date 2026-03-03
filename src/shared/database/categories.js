import { db } from "./core";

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
       WHERE i.status != "待购买"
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
  const id = Date.now().toString();
  await db.runAsync(
    "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
    id,
    title,
    type,
  );
  return id;
};

export const insertSubCategory = async (parentId, title, subtitle) => {
  const id = Date.now().toString();
  // Get next display_order
  const maxResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM categories WHERE parent_id = ?",
    parentId,
  );
  const nextOrder = (maxResult?.maxOrder ?? -1) + 1;
  await db.runAsync(
    "INSERT INTO categories (id, title, subtitle, parent_id, type, display_order) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    title,
    subtitle,
    parentId,
    "sub",
    nextOrder,
  );
  return id;
};

export const updateCategoryTitle = async (id, title, subtitle = null) => {
  if (subtitle !== null) {
    await db.runAsync(
      "UPDATE categories SET title = ? WHERE id = ?",
      title,
      id,
    );
    // Also update subtitle if needed, but DB call above only does title.
    // Fix for completeness:
    await db.runAsync(
      "UPDATE categories SET subtitle = ? WHERE id = ?",
      subtitle,
      id,
    );
  } else {
    await db.runAsync(
      "UPDATE categories SET title = ? WHERE id = ?",
      title,
      id,
    );
  }
};

export const updateCategoryDetails = async (
  id,
  title,
  content,
  date,
  images,
) => {
  try {
    const imagesJson = JSON.stringify(images || []);
    await db.runAsync(
      "UPDATE categories SET title = ?, content = ?, date = ?, images = ? WHERE id = ?",
      title,
      content,
      date,
      imagesJson,
      id,
    );
    return true;
  } catch (e) {
    console.error("updateCategoryDetails failed:", e);
    return false;
  }
};
export const deleteCategory = async (id) => {
  await db.withTransactionAsync(async () => {
    // 1. Get category info to check if it's a container
    const cat = await db.getFirstAsync(
      "SELECT * FROM categories WHERE id = ?",
      id,
    );

    if (cat) {
      // Check for sub-categories
      const subCats = await db.getAllAsync(
        "SELECT id FROM categories WHERE parent_id = ?",
        id,
      );
      const subCatIds = subCats.map((c) => c.id);
      const allCategoryIdsToDelete = [id, ...subCatIds];

      // Delete all items in these categories
      for (const cId of allCategoryIdsToDelete) {
        await db.runAsync("DELETE FROM items WHERE category_id = ?", cId);
      }

      // Delete sub-categories
      if (subCatIds.length > 0) {
        await db.runAsync(`DELETE FROM categories WHERE parent_id = ?`, id);
      }
    }

    // Delete the category itself
    await db.runAsync("DELETE FROM categories WHERE id = ?", id);
  });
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

export const updateItemOrder = async (itemId, newOrder) => {
  await db.runAsync(
    "UPDATE items SET display_order = ? WHERE id = ?",
    newOrder,
    itemId,
  );
};

export const reorderItems = async (itemIds) => {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < itemIds.length; i++) {
      await db.runAsync(
        "UPDATE items SET display_order = ? WHERE id = ?",
        i,
        itemIds[i],
      );
    }
  });
};
export const getAllCategories = async () => {
  try {
    return await db.getAllAsync("SELECT * FROM categories ORDER BY id ASC");
  } catch (e) {
    return [];
  }
};

export const swapCategoryOrder = async (id1, id2) => {
  const row1 = await db.getFirstAsync("SELECT display_order FROM categories WHERE id = ?", id1);
  const row2 = await db.getFirstAsync("SELECT display_order FROM categories WHERE id = ?", id2);
  const order1 = row1?.display_order ?? 0;
  const order2 = row2?.display_order ?? 0;
  await db.runAsync("UPDATE categories SET display_order = ? WHERE id = ?", order2, id1);
  await db.runAsync("UPDATE categories SET display_order = ? WHERE id = ?", order1, id2);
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
