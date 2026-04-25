const MIGRATION_META_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS migration_meta (
    key TEXT PRIMARY KEY NOT NULL,
    executed_at INTEGER NOT NULL
  )
`;

export const ensureMigrationMetaTable = async (db) => {
  await db.execAsync(MIGRATION_META_TABLE_SQL);
};

const hasRunMigration = async (db, key) => {
  const row = await db.getFirstAsync(
    "SELECT key FROM migration_meta WHERE key = ? LIMIT 1",
    key,
  );
  return Boolean(row);
};

export const runOnceMigration = async (db, key, operation) => {
  await ensureMigrationMetaTable(db);

  if (await hasRunMigration(db, key)) {
    return false;
  }

  const execute = async () => {
    if (await hasRunMigration(db, key)) {
      return false;
    }

    await operation();
    await db.runAsync(
      "INSERT OR REPLACE INTO migration_meta (key, executed_at) VALUES (?, ?)",
      key,
      Date.now(),
    );
    return true;
  };

  if (typeof db.withTransactionAsync === "function") {
    return db.withTransactionAsync(execute);
  }

  return execute();
};
