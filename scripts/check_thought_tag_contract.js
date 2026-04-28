const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const rejectInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const ddl = read("src/shared/database/schema/databaseDdl.js");
const migrations = [
  read("src/shared/database/migrations/runCoreMigrations.js"),
  read("src/shared/database/migrations/compatibilityColumns.js"),
].join("\n");
const crud = read("src/shared/database/thoughts/thoughtCrud.js");
const editor = read("src/engines/thought-template/useBioEditor.js");
const detail = read("src/features/Thought/screens/BioDetailScreen.js");
const modals = read("src/features/Thought/components/bio-detail/BioDetailModals.js");
const picker = read("src/shared/components/domain/ColorLabelPicker.js");
const backup = read("src/shared/database/backup.ts");
const bioSkill = read(".agents/skills/mod-thought-editor/resources/bio-detail.md");
const namingSkill = read(".agents/skills/sys-naming-and-data/SKILL.md");

requireInSource(ddl, "tag_label TEXT", "thoughts DDL must include tag_label");
requireInSource(
  migrations,
  'addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT")',
  "core migrations must add thoughts.tag_label",
);
requireInSource(
  crud,
  "tag_label, created_at, updated_at",
  "insertThought must persist tag_label",
);
requireInSource(
  crud,
  "tagLabel === undefined",
  "updateThought must preserve tag_label when callers omit it",
);
requireInSource(
  editor,
  "thoughtTagLabelRef",
  "useBioEditor must ref-sync thoughtTagLabel",
);
requireInSource(
  editor,
  "tag_label: curTagLabel",
  "useBioEditor save payload must include tag_label",
);
requireInSource(
  detail,
  '"添加标签"',
  "BioDetail more menu must expose 添加标签",
);
rejectInSource(
  detail,
  "设置灵魂色",
  "BioDetail more menu must not expose 设置灵魂色",
);
requireInSource(
  modals,
  'mode="thoughtTag"',
  "BioDetail must use ColorLabelPicker thoughtTag mode",
);
requireInSource(
  picker,
  'mode = "colorLabel"',
  "ColorLabelPicker must keep backward-compatible default mode",
);
requireInSource(
  picker,
  'mode === "thoughtTag"',
  "ColorLabelPicker must support thoughtTag mode",
);
requireInSource(
  backup,
  'addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT")',
  "backup restore must keep thoughts.tag_label compatible",
);
requireInSource(
  bioSkill,
  "想法标签",
  "BioDetail skill must document thought tag semantics",
);
requireInSource(
  namingSkill,
  "想法标签",
  "naming/data skill must document thought tag data mapping",
);

if (failures.length > 0) {
  console.error("Thought tag contract audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Thought tag contract OK: BioDetail uses independent tag labels with reusable colors.",
);
