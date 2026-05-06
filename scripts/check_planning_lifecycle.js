const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const projectsSource = read("src/shared/database/plans/projects.ts");
const recycleBinSource = read("src/shared/database/recycleBin.js");
const coreSource = read("src/shared/database/core.js");
const cleanupSource = read("src/shared/database/maintenance/runRecycleCleanup.js");
const schemaSource = read("src/shared/database/schema/databaseDdl.js");
const compatibilityColumnsSource = read("src/shared/database/migrations/compatibilityColumns.js");
const planCrudSource = read("src/shared/database/plans/planCrud.js");
const planTreeSource = read("src/shared/database/plans/planTree.js");
const scheduleDataSource = read("src/features/Schedule/hooks/useScheduleData.js");
const visionDetailSource = read("src/features/Schedule/hooks/useVisionDetail.ts");
const planDetailModalSource = read("src/features/Schedule/components/PlanDetailModal.js");
const actionDetailSource = read("src/features/Schedule/hooks/useActionDetail.ts");

const missingChecks = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    missingChecks.push(label);
  }
};

const requirePattern = (source, pattern, label) => {
  if (!pattern.test(source)) {
    missingChecks.push(label);
  }
};

const requireNotInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    missingChecks.push(label);
  }
};

requireInSource(
  projectsSource,
  'type = "goal" AND deleted_at IS NULL',
  'projects.ts missing deleted_at filter for goals',
);
requirePattern(
  projectsSource,
  /type = 'project'\s+AND p\.deleted_at IS NULL/,
  "projects.ts missing deleted_at filter for getProjectsByGoal",
);
requireInSource(
  projectsSource,
  "AND h.deleted_at IS NULL",
  "projects.ts task counters must ignore deleted habits",
);
requireInSource(
  projectsSource,
  'type = "habit" AND deleted_at IS NULL',
  'projects.ts missing deleted_at filter for unlinked habits',
);
requireInSource(
  projectsSource,
  'type = "project" AND deleted_at IS NULL',
  'projects.ts missing deleted_at filter for standalone projects',
);
requireInSource(
  planCrudSource,
  "SELECT * FROM plans WHERE id = ? AND deleted_at IS NULL",
  "getPlanById must not reopen soft-deleted plans",
);
requireInSource(
  planCrudSource,
  "AND h.deleted_at IS NULL",
  "planCrud.js task counters must ignore deleted habits",
);

[
  [planCrudSource, "softDeletePlanTree", "deletePlan is not using recursive soft delete"],
  [projectsSource, "softDeletePlanTree", "deleteProject is not using recursive soft delete"],
  [recycleBinSource, "restorePlanTree", "recycle restore is not using recursive plan restore"],
  [recycleBinSource, "hardDeletePlanTree", "recycle permanent delete is not using recursive hard delete"],
  [cleanupSource, "hardDeletePlanTree", "runRecycleCleanup is not using recursive hard delete"],
  [compatibilityColumnsSource, '"plans", "images"', "compatibility migration missing plans.images"],
  [compatibilityColumnsSource, '"plans", "root_thought_id"', "compatibility migration missing plans.root_thought_id"],
].forEach(([source, snippet, label]) => {
  requireInSource(source, snippet, label);
});

[
  [
    scheduleDataSource,
    "const deleted = await deletePlan(id);",
    "useScheduleData must await deletePlan before refreshing",
  ],
  [
    scheduleDataSource,
    "await Promise.all([loadPlans(), loadHabitLogs()]);",
    "useScheduleData must await post-delete plan/log refresh",
  ],
  [
    visionDetailSource,
    "const deleted = await onDelete?.(goal.id);",
    "VisionDetail delete must await the shared delete callback before closing",
  ],
  [
    planDetailModalSource,
    "const deleted = await onDelete?.(plan.id);",
    "PlanDetail delete must await the shared delete callback before closing",
  ],
  [
    actionDetailSource,
    "const deleted = await onDelete?.(habit.id);",
    "ActionDetail delete must await the shared delete callback before closing",
  ],
].forEach(([source, snippet, label]) => {
  requireInSource(source, snippet, label);
});

[
  "DELETE FROM habit_logs WHERE plan_id IN",
  "DELETE FROM plan_logs WHERE plan_id IN",
  "DELETE FROM focus_sessions WHERE plan_id IN",
  "DELETE FROM habit_items WHERE habit_id IN",
  "DELETE FROM goal_milestones WHERE plan_id IN",
  "DELETE FROM stages WHERE plan_id IN",
  "DELETE FROM item_logs WHERE related_id IN",
  "DELETE FROM planning_board_items WHERE plan_id IN",
  "getBoardGroupIdsForStages",
  "UPDATE thoughts SET board_group_id = NULL WHERE board_group_id IN",
  "UPDATE board_thought_items SET board_group_id = NULL WHERE board_group_id IN",
  "DELETE FROM board_groups WHERE id IN",
  "DELETE FROM links WHERE source_id IN",
  "plan_${id}",
  "group_${id}",
].forEach((snippet) => {
  requireInSource(
    planTreeSource,
    snippet,
    `planTree.js missing recursive cleanup: ${snippet}`,
  );
});

requireNotInSource(
  planTreeSource,
  "DELETE FROM thoughts",
  "planTree.js must not delete source thoughts when deleting planted plans",
);

requireInSource(
  schemaSource,
  "CREATE TABLE IF NOT EXISTS planning_board_items",
  "databaseDdl.js missing planning_board_items table",
);

requireInSource(
  coreSource,
  "runRecycleCleanup",
  "core.js missing recycle cleanup orchestration",
);

if (missingChecks.length > 0) {
  console.error("Planning lifecycle audit failed.");
  missingChecks.forEach((issue) => console.error(issue));
  process.exit(1);
}

console.log("Planning lifecycle OK: filters, soft delete, and cleanup coverage are aligned.");
