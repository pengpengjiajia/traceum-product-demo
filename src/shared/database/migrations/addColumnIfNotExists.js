export const addColumnIfNotExists = async (db, table, column, definition) => {
  try {
    const result = await db.getAllAsync(`PRAGMA table_info(${table})`);
    if (!result.some((col) => col.name === column)) {
      await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  } catch (_error) {
    // Ignore legacy migration errors on older local databases.
  }
};
