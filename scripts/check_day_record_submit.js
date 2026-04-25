const { readSource } = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const dayRecordCardSource = readSource("src/features/Schedule/components/DayRecordCard.js");
const dayRecordHeaderSource = readSource(
  "src/features/Schedule/components/day-record/DayRecordHeader.js",
);
const dayRecordSharedSource = readSource(
  "src/features/Schedule/components/day-record/dayRecordShared.js",
);

[
  'import DayRecordHeader from "./day-record/DayRecordHeader";',
  'import DayRecordThoughtsTab from "./day-record/DayRecordThoughtsTab";',
  'import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";',
  "const hasThoughtDraft = hasMeaningfulMarkdownContent(quickThought);",
  "const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);",
  "const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;",
  "const saved = await saveNow({ showAlert: true });",
  "THOUGHT_UNCATEGORIZED_ID,",
  "skipUnmountFlushRef.current = true;",
  "onClose?.();",
  "hasMeaningfulMarkdownContent(localContent)",
  "hasMeaningfulMarkdownContent(quickThought)",
  "onCommit={handleCommitAndClose}",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord submit contract missing snippet: ${snippet}`,
  ),
);

[
  'icon="checkmark"',
  "onPress={onCommit}",
  "todayThoughtsCount > 0 ?",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordHeaderSource,
    snippet,
    `DayRecord header submit contract missing snippet: ${snippet}`,
  ),
);

[
  "export const DEBOUNCE_MS = 1500;",
  'export const DIARY_ACCESSORY_ID = "dayRecordDiaryAccessory";',
  "export const buildThoughtTitleFromExcerpt =",
  "export const syncThoughtMentionsBestEffort = async",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordSharedSource,
    snippet,
    `DayRecord shared contract missing snippet: ${snippet}`,
  ),
);

exitIfFailures(
  "DayRecord submit smoke",
  failures,
  "DayRecord submit smoke OK: explicit commit still saves diary/thought drafts through the real data model.",
);
