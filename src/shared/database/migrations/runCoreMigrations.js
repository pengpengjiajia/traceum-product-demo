import { ensureCompatibilityColumns } from "./compatibilityColumns";
import {
  cleanupLegacyLinks,
  normalizeLegacyBookletThoughts,
  pruneLegacyItemCheckinLogs,
  purgeLegacyDirtyRows,
  rebuildLegacyLinksTable,
  repairThoughtParentReferences,
  runEarlyLegacyDataMigrations,
} from "./legacyDataMigrations";
import {
  clearLegacyHabitUnitTemplates,
  ensureDefaultGoalStages,
  migratePlanLinkTypes,
  migratePlanningProjection,
} from "./planningRuntimeMigrations";
import {
  ensureDiaryCategory,
  ensureThoughtUncategorizedCategory,
  ensureWarehouseUncategorizedCategory,
  migrateLegacyAllCategoryRefs,
  migrateLooseThoughtsToUncategorized,
  seedDefaultTemplates,
} from "./seedDataMigrations";

export const runCoreMigrations = async ({ db, planningBoardId }) => {
  await ensureCompatibilityColumns(db);
  await runEarlyLegacyDataMigrations(db);
  await seedDefaultTemplates(db);
  await pruneLegacyItemCheckinLogs(db);
  await ensureDefaultGoalStages(db);
  await clearLegacyHabitUnitTemplates(db);
  await migratePlanLinkTypes(db);
  await rebuildLegacyLinksTable(db);
  await cleanupLegacyLinks(db);
  await normalizeLegacyBookletThoughts(db);
  await repairThoughtParentReferences(db);
  await purgeLegacyDirtyRows(db);
  await ensureThoughtUncategorizedCategory(db);
  await migrateLegacyAllCategoryRefs(db);
  await migrateLooseThoughtsToUncategorized(db);
  await ensureWarehouseUncategorizedCategory(db);
  await ensureDiaryCategory(db);
  await migratePlanningProjection(db, planningBoardId);
};
