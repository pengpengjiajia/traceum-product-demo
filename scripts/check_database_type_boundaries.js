const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const requiredFiles = [
  "src/shared/database/contracts.ts",
  "src/shared/database/backup.ts",
  "src/shared/database/backup.types.ts",
  "src/shared/database/board/boardTypes.ts",
  "src/shared/database/planningProjection.types.ts",
  "src/shared/database/planningProjectionRead.ts",
  "src/shared/database/planningProjectionLinks.ts",
  "src/shared/database/legacyPlanningCompat.ts",
  "src/shared/database/plans/planTypes.ts",
  "src/shared/database/plans/projects.ts",
  "src/shared/database/plans/stages.ts",
  "src/shared/database/relationshipTypes.ts",
  "src/shared/database/links.ts",
  "src/shared/database/graphMentions.ts",
  "src/shared/database/graphNodes.ts",
  "src/shared/database/mentionParser.ts",
];

const forbiddenLegacyFiles = [
  "src/shared/database/backup.js",
  "src/shared/database/planningProjectionRead.js",
  "src/shared/database/planningProjectionLinks.js",
  "src/shared/database/legacyPlanningCompat.js",
  "src/shared/database/plans/projects.js",
  "src/shared/database/plans/stages.js",
  "src/shared/database/links.js",
  "src/shared/database/graphMentions.js",
  "src/shared/database/graphNodes.js",
  "src/shared/database/mentionParser.js",
];

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const missing = requiredFiles.filter(
  (relativePath) => !fs.existsSync(path.join(rootDir, relativePath)),
);
const stale = forbiddenLegacyFiles.filter((relativePath) =>
  fs.existsSync(path.join(rootDir, relativePath)),
);

const failures = [];

if (missing.length > 0) {
  missing.forEach((relativePath) =>
    failures.push(`Missing typed database boundary file: ${relativePath}`),
  );
}

if (stale.length > 0) {
  stale.forEach((relativePath) =>
    failures.push(`Stale legacy JS boundary file still exists: ${relativePath}`),
  );
}

const contractsSource = read("src/shared/database/contracts.ts");
[
  'export type * from "./backup.types";',
  'export type * from "./board/boardTypes";',
  'export type * from "./planningProjection.types";',
  'export type * from "./plans/planTypes";',
  'export type * from "./relationshipTypes";',
].forEach((snippet) => {
  if (!contractsSource.includes(snippet)) {
    failures.push(`contracts.ts missing type export: ${snippet}`);
  }
});

const backupSource = read("src/shared/database/backup.ts");
if (!backupSource.includes('import type {')) {
  failures.push("backup.ts missing import type boundary");
}

const boardTypesSource = read("src/shared/database/board/boardTypes.ts");
[
  "export interface BoardRecord",
  "export interface CategoryBoardSummary",
  "export interface BoardLinkRecord",
].forEach((snippet) => {
  if (!boardTypesSource.includes(snippet)) {
    failures.push(`boardTypes.ts missing contract snippet: ${snippet}`);
  }
});

const projectionReadSource = read("src/shared/database/planningProjectionRead.ts");
if (!projectionReadSource.includes('import type {')) {
  failures.push("planningProjectionRead.ts missing import type boundary");
}

const projectionLinksSource = read("src/shared/database/planningProjectionLinks.ts");
if (!projectionLinksSource.includes('import type { PlanningBoardLink }')) {
  failures.push("planningProjectionLinks.ts missing typed PlanningBoardLink import");
}

const projectsSource = read("src/shared/database/plans/projects.ts");
if (!projectsSource.includes('import type {')) {
  failures.push("plans/projects.ts missing import type boundary");
}

const stagesSource = read("src/shared/database/plans/stages.ts");
if (!stagesSource.includes("serializeStageImages")) {
  failures.push("plans/stages.ts missing stage image serialization boundary");
}

const planTypesSource = read("src/shared/database/plans/planTypes.ts");
[
  "export type PlanKind",
  "export type PlanStatus",
  "export type FrequencyType",
  "export interface PlanRecord",
].forEach((snippet) => {
  if (!planTypesSource.includes(snippet)) {
    failures.push(`planTypes.ts missing contract snippet: ${snippet}`);
  }
});

const relationshipTypesSource = read("src/shared/database/relationshipTypes.ts");
[
  "export type LinkOrigin",
  "export type LinkEntityType",
  "export interface LinkRecord",
  "export interface BacklinkRecord",
].forEach((snippet) => {
  if (!relationshipTypesSource.includes(snippet)) {
    failures.push(`relationshipTypes.ts missing contract snippet: ${snippet}`);
  }
});

const linksSource = read("src/shared/database/links.ts");
[
  "linkOrigin: LinkOrigin",
  'effectiveLinkOrigin = "unknown"',
  'createLink(sourceId, sourceType, targetId, targetType, "mention")',
].forEach((snippet) => {
  if (!linksSource.includes(snippet)) {
    failures.push(`links.ts missing typed link-origin contract snippet: ${snippet}`);
  }
});
if (linksSource.includes('linkOrigin = "mention"')) {
  failures.push("links.ts must not default createLink linkOrigin to mention");
}

const graphMentionsSource = read("src/shared/database/graphMentions.ts");
[
  'import { extractMentionTitles } from "./mentionParser";',
  'link.link_origin === "mention"',
  'await deleteLink(sourceId, link.target_id, link.target_type, "mention", sourceType);',
  "targetType: LinkEntityType | null = null",
  "AND l.link_origin = 'plant'",
].forEach((snippet) => {
  if (!graphMentionsSource.includes(snippet)) {
    failures.push(`graphMentions.ts missing mention safety snippet: ${snippet}`);
  }
});

const graphNodesSource = read("src/shared/database/graphNodes.ts");
[
  "export const getOrCreateNode = async",
  "WAREHOUSE_UNCATEGORIZED_ID",
  "status: null",
  "export const searchNodes = async",
].forEach((snippet) => {
  if (!graphNodesSource.includes(snippet)) {
    failures.push(`graphNodes.ts missing node contract snippet: ${snippet}`);
  }
});

const mentionParserSource = read("src/shared/database/mentionParser.ts");
[
  "export const isMentionBoundaryChar =",
  "export const normalizeMentionTitle =",
  "export const extractMentionTitles =",
].forEach((snippet) => {
  if (!mentionParserSource.includes(snippet)) {
    failures.push(`mentionParser.ts missing parser contract snippet: ${snippet}`);
  }
});

const boardThoughtsSource = read("src/shared/database/board/boardThoughts.js");
[
  "WHERE link_origin = 'whiteboard'",
  "AND source_id IN (${placeholders})",
  "AND target_id IN (${placeholders})",
].forEach((snippet) => {
  if (!boardThoughtsSource.includes(snippet)) {
    failures.push(`boardThoughts.js missing whiteboard link scope snippet: ${snippet}`);
  }
});

const planningProjectionLinksSource = read("src/shared/database/planningProjectionLinks.ts");
[
  "WHERE link_origin IN ('whiteboard', 'auto_goal_project')",
  "AND source_id IN (${placeholders})",
  "AND target_id IN (${placeholders})",
].forEach((snippet) => {
  if (!planningProjectionLinksSource.includes(snippet)) {
    failures.push(
      `planningProjectionLinks.ts missing whiteboard link scope snippet: ${snippet}`,
    );
  }
});

const whiteboardLinksSource = read("src/engines/whiteboard/hooks/useWhiteboardLinks.js");
[
  "getLinkType(oldLink.target_id),\n            'whiteboard',",
  "getLinkType(oldLink.source_id),",
  "updateLinkLabel(\n                    String(link.source_id),\n                    String(link.target_id),\n                    text?.trim() || '',\n                    'whiteboard',",
].forEach((snippet) => {
  if (!whiteboardLinksSource.includes(snippet)) {
    failures.push(`useWhiteboardLinks.js missing whiteboard CRUD scope snippet: ${snippet}`);
  }
});

const thoughtActionLinksSource = read("src/shared/database/thoughts/thoughtActionLinks.js");
if (!thoughtActionLinksSource.includes("AND l.link_origin = 'system'")) {
  failures.push("thoughtActionLinks.js must scope action-linked thoughts to system links");
}

const pomodoroSource = read("src/shared/database/pomodoro.js");
if (!pomodoroSource.includes("AND l.link_origin = 'system'")) {
  failures.push("pomodoro.js must scope action-linked thoughts to system links");
}

const scheduleScreenSource = read("src/features/Schedule/screens/ScheduleScreen.js");
if (scheduleScreenSource.includes("getEntityLinks")) {
  failures.push("ScheduleScreen.js must not use generic getEntityLinks for action check-in");
}
if (!scheduleScreenSource.includes("const linkedItems = await getHabitLinkedItems(planId);")) {
  failures.push("ScheduleScreen.js must load action check-in items from habit_items");
}

const databaseDdlSource = read("src/shared/database/schema/databaseDdl.js");
const legacyMigrationsSource = read(
  "src/shared/database/migrations/legacyDataMigrations.js",
);
[
  databaseDdlSource,
  legacyMigrationsSource,
].forEach((source, index) => {
  if (!source.includes("UNIQUE(source_id, source_type, target_id, target_type, link_origin)")) {
    failures.push(
      `${index === 0 ? "databaseDdl.js" : "legacyDataMigrations.js"} missing typed links UNIQUE constraint`,
    );
  }
});

const useBioEditorSource = read("src/engines/thought-template/useBioEditor.js");
if (!useBioEditorSource.includes("getBacklinks(bioItem.id, backlinkTargetType)")) {
  failures.push("useBioEditor.js must call getBacklinks with an explicit target type");
}

const visionDetailSource = read("src/features/Schedule/hooks/useVisionDetail.ts");
if (!visionDetailSource.includes('getBacklinks(projectId, "project")')) {
  failures.push("useVisionDetail.ts must call getBacklinks with project target type");
}

const visionDetailHelpersSource = read(
  "src/features/Schedule/hooks/useVisionDetail.helpers.ts",
);
if (visionDetailHelpersSource.includes("getBacklinks(String(project.id))")) {
  failures.push("useVisionDetail.helpers.ts must not hide an untyped getBacklinks call");
}

if (failures.length > 0) {
  console.error("Database type boundary audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Database type boundary OK: typed contracts and TS database boundary modules are present.",
);
