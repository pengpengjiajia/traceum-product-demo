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
];

const forbiddenLegacyFiles = [
  "src/shared/database/backup.js",
  "src/shared/database/planningProjectionRead.js",
  "src/shared/database/planningProjectionLinks.js",
  "src/shared/database/legacyPlanningCompat.js",
  "src/shared/database/plans/projects.js",
  "src/shared/database/plans/stages.js",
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

if (failures.length > 0) {
  console.error("Database type boundary audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Database type boundary OK: typed contracts and TS database boundary modules are present.",
);
