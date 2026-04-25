export const runDatabaseSeed = async (db) => {
  const categories = await db.getAllAsync("SELECT * FROM categories");
  if (categories.length > 0) {
    return false;
  }

  const categoryId = "c1";
  await db.runAsync(
    "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
    categoryId,
    "我的实体",
    "single",
  );
  await db.runAsync(
    "INSERT INTO items (id, category_id, title, status, created_at) VALUES (?, ?, ?, ?, ?)",
    "1",
    categoryId,
    "iPhone 13",
    "正在使用",
    Date.now(),
  );

  return true;
};
