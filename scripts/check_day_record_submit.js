const { readSource } = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  requireNotInSource,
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
const dayRecordDiaryStateSource = readSource(
  "src/features/Schedule/components/day-record/useDayRecordDiaryState.js",
);
const thoughtDiarySource = readSource(
  "src/shared/database/thoughts/thoughtDiary.js",
);
const daseinHandlersSource = readSource(
  "src/features/Schedule/hooks/useDaseinHandlers.js",
);
const daseinViewSource = readSource(
  "src/features/Schedule/components/DaseinView.js",
);
const thoughtsFocusRefreshSource = readSource(
  "src/features/Thought/hooks/useThoughtsScreenFocusRefresh.js",
);

[
  'import DayRecordHeader from "./day-record/DayRecordHeader";',
  'import DayRecordThoughtsTab from "./day-record/DayRecordThoughtsTab";',
  'import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";',
  'import useDayRecordDiaryState from "./day-record/useDayRecordDiaryState";',
  "const hasThoughtDraft = hasMeaningfulMarkdownContent(quickThought);",
  "const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);",
  "const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;",
  "const saved = await saveNow({ showAlert: true });",
  "createDayRecordThought(text, selectedDate);",
  "createDayRecordThought(thoughtDraft, selectedDate);",
  "createDayRecordThought(selectedDiaryText, selectedDate);",
  "skipUnmountFlush();",
  "onClose?.();",
  "hasMeaningfulMarkdownContent(localContent)",
  "hasMeaningfulMarkdownContent(quickThought)",
  "onCommit={handleCommitAndClose}",
  "placeholder=\"此刻想记点什么…\"",
  "showStyledPreview={false}",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord submit contract missing snippet: ${snippet}`,
  ),
);

[
  "appliedDiaryVersionRef",
  "hasLocalDiaryEditRef",
  'title: selectedDateRef.current || "日记"',
  "const [isDiaryEditing, setIsDiaryEditing]",
  "markdownToStyledChildren(localContent, \"none\", true)",
  "skipUnmountFlushRef.current = true;",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordDiaryStateSource,
    snippet,
    `DayRecord diary state contract missing snippet: ${snippet}`,
  ),
);

[
  'content.split("\\n")[0]',
  'diaryContent.split("\\n")[0]',
  "showDiaryHint=",
  "placeholder={diaryHintText",
  "diaryHintText,",
].forEach((snippet) => {
  [
    ["DayRecordCard", dayRecordCardSource],
    ["DayRecord diary state", dayRecordDiaryStateSource],
  ].forEach(([label, source]) =>
    requireNotInSource(
      failures,
      source,
      snippet,
      `${label} diary title must not be derived from content: ${snippet}`,
    ),
  );
});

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
  "export const createDayRecordThought = async",
  "THOUGHT_UNCATEGORIZED_ID,",
  "insertThought(",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordSharedSource,
    snippet,
    `DayRecord shared contract missing snippet: ${snippet}`,
  ),
);

[
  "const resolveDiaryTitle =",
  'date || fallbackTitle || "日记"',
  "const resolveDiaryIdForSave =",
  "const targetDiaryId = await resolveDiaryIdForSave(id, date);",
  "if (targetDiaryId) {",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtDiarySource,
    snippet,
    `Diary save upsert contract missing snippet: ${snippet}`,
  ),
);

[
  "const dateTitle = selectedDate;",
  "const diaryTitle = dateTitle;",
  "title: diaryTitle,",
].forEach((snippet) =>
  requireInSource(
    failures,
    daseinHandlersSource,
    snippet,
    `Dasein diary title contract missing snippet: ${snippet}`,
  ),
);

[
  "useFocusEffect(",
  "loadSelectedDiary();",
  "loadTodayThoughts();",
].forEach((snippet) =>
  requireInSource(
    failures,
    daseinViewSource,
    snippet,
    `Dasein diary focus refresh contract missing snippet: ${snippet}`,
  ),
);

[
  "loadThoughts(),",
  "loadTabContent(currentTab);",
  "activeDrawerTabRef.current",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsFocusRefreshSource,
    snippet,
    `Thoughts focus refresh contract missing snippet: ${snippet}`,
  ),
);

[
  "lastFocusRef",
  "Date.now()",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtsFocusRefreshSource,
    snippet,
    `Thoughts focus refresh must not be throttled for cross-page DayRecord sync: ${snippet}`,
  ),
);

exitIfFailures(
  "DayRecord submit smoke",
  failures,
  "DayRecord submit smoke OK: explicit commit saves diary/thought drafts, diary writes upsert by date, and same-day diary edits stay synchronized.",
);
