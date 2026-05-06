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

const requireSourceCountAtLeast = (source, snippet, minCount, label) => {
  const count = source.split(snippet).length - 1;
  if (count < minCount) {
    failures.push(label);
  }
};

const rejectInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const rejectInSourceMatch = (source, pattern, label) => {
  if (pattern.test(source)) {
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
const thoughtCard = read("src/features/Thought/components/ThoughtCard.js");
const thoughtCardStyles = read("src/features/Thought/components/ThoughtCard.styles.js");
const picker = read("src/shared/components/domain/ColorLabelPicker.js");
const selectionPill = read("src/shared/components/ui/SelectionPill.js");
const draggablePill = read("src/features/Warehouse/components/DraggablePill.js");
const designTokens = read("src/shared/theme/designTokens.js");
const backup = read("src/shared/database/backup.ts");
const bioSkill = read(".agents/skills/mod-thought-editor/resources/bio-detail.md");
const namingSkill = read(".agents/skills/sys-naming-and-data/SKILL.md");
const sharedSkill = read(".agents/skills/eng-shared-components/SKILL.md");
const actionDetailSkill = read(
  ".agents/skills/mod-schedule-homepage/resources/action-detail.md",
);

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
  thoughtCard,
  "getThoughtTagAttribute(item?.tag_label ?? item?.tagLabel, item?.color)",
  "ThoughtCard must read semantic thought tag label before color",
);
requireInSource(
  thoughtCard,
  'label === "标签"',
  "ThoughtCard must suppress generic tag placeholder labels",
);
requireInSource(
  thoughtCard,
  "styles.metaFooter",
  "ThoughtCard must render thought tags in the bottom meta row",
);
rejectInSourceMatch(
  thoughtCard,
  /import\s+\{\s*getSoulAttribute\s*\}\s+from\s+["@']@shared\/theme["@']/,
  "ThoughtCard must not use soul-color labels for thought tags",
);
requireInSource(
  thoughtCardStyles,
  "metaFooter",
  "ThoughtCard styles must keep thought tag in the bottom meta area",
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
  picker,
  'SelectionPill from "@shared/components/ui/SelectionPill"',
  "ColorLabelPicker must reuse SelectionPill for tag/color chips",
);
requireInSource(
  picker,
  'BottomSheet from "@shared/components/ui/BottomSheet"',
  "ColorLabelPicker must reuse the shared BottomSheet boundary",
);
requireInSource(
  picker,
  "selected={!showAddSection && currentColorType === key}",
  "ColorLabelPicker preset chips must clear selection while add mode is open",
);
requireInSource(
  picker,
  "selected={!showAddSection && isSelected}",
  "ColorLabelPicker custom chips must clear selection while add mode is open",
);
requireInSource(
  picker,
  "selected={showAddSection}",
  "ColorLabelPicker add pill must highlight when add mode is open",
);
rejectInSource(
  picker,
  'placeholder="输入标签名称…"',
  "ColorLabelPicker custom label input must not show the old placeholder hint",
);
requireInSource(
  picker,
  "clearOrphanCustomLabel",
  "ColorLabelPicker must auto-heal orphan custom plan color labels",
);
requireInSource(
  picker,
  "surfaceStyle={!showAddSection ? styles.addPillSurface : null}",
  "ColorLabelPicker add pill must drop dashed action styling while selected",
);
requireInSource(
  picker,
  "elevated={false}",
  "ColorLabelPicker must use a flat BottomSheet surface to avoid a top shadow boundary",
);
rejectInSource(
  picker,
  "selectedShadowEnabled={false}",
  "ColorLabelPicker sheet pills must keep the shared selected shadows",
);
requireInSource(
  picker,
  "const CHIP_EDGE_GUARD = 16;",
  "ColorLabelPicker must reserve selected-pill shadow guard spacing",
);
requireInSource(
  picker,
  "paddingTop: CHIP_EDGE_GUARD",
  "ColorLabelPicker sheet content must keep top spacing tied to the selected shadow contract",
);
requireInSource(
  picker,
  "paddingBottom: 12 + CHIP_EDGE_GUARD",
  "ColorLabelPicker sheet content must keep bottom spacing tied to the selected shadow contract",
);
rejectInSourceMatch(
  picker,
  /const handleSelectPreset[\s\S]*?onClose\(\);[\s\S]*?catch/,
  "ColorLabelPicker preset selection must save in place instead of closing the sheet",
);
rejectInSourceMatch(
  picker,
  /const handleSelectCustom[\s\S]*?onClose\(\);[\s\S]*?catch/,
  "ColorLabelPicker custom selection must save in place instead of closing the sheet",
);
rejectInSourceMatch(
  picker,
  /const handleAddCustom[\s\S]*?onClose\(\);[\s\S]*?catch/,
  "ColorLabelPicker custom label creation must reveal the saved selection instead of closing the sheet",
);
rejectInSource(
  picker,
  "SpotlightChip",
  "ColorLabelPicker must not keep a local chip implementation",
);
requireInSource(
  selectionPill,
  "SelectionPillSurface",
  "SelectionPill must expose the shared surface used by draggable and non-draggable pills",
);
requireInSource(
  draggablePill,
  "SelectionPillSurface",
  "DraggablePill must reuse SelectionPillSurface so home pills and sheet pills stay visually coupled",
);
requireInSource(
  selectionPill,
  "selectedChrome.shadowLayers",
  "SelectionPill must preserve selected shadow layer semantics",
);
requireInSource(
  selectionPill,
  "selectedShadowEnabled = true",
  "SelectionPill selected shadows must remain enabled by default",
);
requireInSource(
  selectionPill,
  "duration: 150",
  "SelectionPill selected animation must keep the shared soft-light timing",
);
rejectInSourceMatch(
  designTokens,
  /selectedBorderTopLight:\s*"rgba\(255,255,255,/,
  "Selected flat pills must keep a continuous subtle rim instead of a white top-only highlight",
);
requireInSource(
  sharedSkill,
  "SelectionPill",
  "shared components skill must document SelectionPill",
);
requireInSource(
  actionDetailSkill,
  "色标选择胶囊同源点亮",
  "action detail skill must document ColorLabelPicker pill reuse",
);
requireInSource(
  actionDetailSkill,
  "禁止关闭 `selectedShadowEnabled`",
  "action detail skill must forbid disabling ColorLabelPicker selected shadows",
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
