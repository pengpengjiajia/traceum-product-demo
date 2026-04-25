import * as FileSystem from "expo-file-system/legacy";
import { defaultDatabaseDirectory, openDatabaseSync } from "expo-sqlite";
import { DEFAULT_PLANNING_BOARD_ID } from "./planningProjectionConfig";
import { runRecycleCleanup } from "./maintenance/runRecycleCleanup";
import { runCoreMigrations } from "./migrations/runCoreMigrations";
import { DATABASE_DDL_SQL } from "./schema/databaseDdl";
import { DATABASE_INDEX_SQL } from "./schema/databaseIndexes";
import { runDatabaseSeed } from "./seed/runDatabaseSeed";

const DATABASE_NAME = "item_tracker.db";

const normalizeDirectory = (directory) => directory?.replace(/\/+$/, "");

const getDatabaseDirectory = () => {
  if (defaultDatabaseDirectory) {
    return normalizeDirectory(defaultDatabaseDirectory);
  }

  if (FileSystem.documentDirectory) {
    return `${normalizeDirectory(FileSystem.documentDirectory)}/SQLite`;
  }

  throw new Error("Database directory unavailable");
};

export const db = openDatabaseSync(
  DATABASE_NAME,
  undefined,
  getDatabaseDirectory()
);

let initDatabasePromise = null;

const performDatabaseInitialization = async () => {
  await db.execAsync(DATABASE_DDL_SQL);
  await db.execAsync(DATABASE_INDEX_SQL);
  await runCoreMigrations({
    db,
    planningBoardId: DEFAULT_PLANNING_BOARD_ID,
  });
  await runRecycleCleanup({
    db,
    cutoff: Date.now() - 30 * 24 * 60 * 60 * 1000,
  });
};

export const initDatabase = async () => {
  if (!initDatabasePromise) {
    initDatabasePromise = performDatabaseInitialization().catch((error) => {
      initDatabasePromise = null;
      console.error("Database initialization failed:", error);
      console.error(error.stack);
      throw error;
    });
  }

  return initDatabasePromise;
};

export const seedDatabase = async () => runDatabaseSeed(db);
