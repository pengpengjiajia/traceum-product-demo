const { readSource } = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  requireNotInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const requireAnyInSource = (source, snippets, label) => {
  if (!snippets.some((snippet) => source.includes(snippet))) {
    failures.push(label);
  }
};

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
const daseinViewContentSource = readSource(
  "src/features/Schedule/components/DaseinViewContent.js",
);
const tidalFlowSectionSource = readSource(
  "src/features/Schedule/components/TidalFlowSection.js",
);
const daseinViewStylesSource = readSource(
  "src/features/Schedule/components/DaseinView.styles.js",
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
  'import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";',
  'import ThoughtDocumentEditor from "@engines/thought-template/ThoughtDocumentEditor";',
  'import MentionAssistPanel from "@engines/thought-template/MentionAssistPanel";',
  'import useMentionActions from "@engines/thought-template/useMentionActions";',
  "DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT",
  'import useDayRecordDiaryState from "./day-record/useDayRecordDiaryState";',
  "initiallyEditing: true,",
  "const [mentionState, setMentionState] = useState(null);",
  "onBeforeNavigate: () => saveNow({ showAlert: false }),",
  "<ThoughtDocumentEditor",
  "onMentionStateChange={setMentionState}",
  "variant=\"compact\"",
  "onSelectSuggestion={handleSelectSuggestion}",
  "commandTargetRef={methodsRef}",
  "preferNativeAccessory={false}",
  "onAccessoryStateChange",
  "const shouldUseRootAccessory = typeof onAccessoryStateChange === \"function\";",
  "const keyboardAccessoryVisible = keyboardVisible && keyboardHeight > 0;",
  "const accessoryVisible = keyboardAccessoryVisible;",
  "const accessoryBottom = keyboardAccessoryVisible ? keyboardHeight : 0;",
  "DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT + accessoryBottom",
  "const accessoryState = useMemo(() => {",
  "onAccessoryStateChange(accessoryState);",
  "onAccessoryStateChange(null);",
  "accessoryVisible && s.cardWithAccessory",
  "accessoryVisible && { marginBottom: accessoryStackHeight }",
  "!shouldUseRootAccessory && mentionAssistElement",
  "{!shouldUseRootAccessory ? (",
  "style={[s.markdownAccessoryHost, { bottom: accessoryBottom }]}",
  "keyboardVisible={accessoryVisible}",
  "onFocus={handleEditorFocus}",
  "const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);",
  "const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;",
  "const saved = await saveNow({ showAlert: true });",
  "if (isDiaryEditing) {",
  "dismissDiaryEditor();",
  "skipUnmountFlush();",
  "onClose?.();",
  "hasMeaningfulMarkdownContent(localContent)",
  "onCommit={handleCommitAndClose}",
  "enabled",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord submit contract missing snippet: ${snippet}`,
  ),
);

requireAnyInSource(
  dayRecordCardSource,
  [
    'placeholder="此刻想记点什么…"',
    'placeholder={t("schedule.dayRecord.placeholder", "此刻想记点什么…")}',
  ],
  'DayRecord submit contract missing i18n placeholder fallback: "此刻想记点什么…"',
);

[
  "const [dayRecordAccessoryState, setDayRecordAccessoryState] = useState(null);",
  "const handleDayRecordAccessoryStateChange = useCallback((nextState) => {",
  "onDayRecordAccessoryStateChange={handleDayRecordAccessoryStateChange}",
  "keyboardShouldPersistTaps=\"always\"",
  "</ScrollView>",
  "styles.dayRecordAccessoryLayer",
  "styles.dayRecordMentionAccessoryHost",
  "styles.dayRecordMarkdownAccessoryHost",
  "dayRecordAccessoryState.markdownAccessoryElement",
].forEach((snippet) =>
  requireInSource(
    failures,
    daseinViewContentSource,
    snippet,
    `DaseinViewContent must host DayRecord keyboard accessory at the page root: ${snippet}`,
  ),
);

[
  "onDayRecordAccessoryStateChange",
  "onDayRecordAccessoryStateChange?.(null);",
  "onAccessoryStateChange={onDayRecordAccessoryStateChange}",
].forEach((snippet) =>
  requireInSource(
    failures,
    tidalFlowSectionSource,
    snippet,
    `TidalFlowSection must forward/clear DayRecord root accessory state: ${snippet}`,
  ),
);

[
  "dayRecordAccessoryLayer",
  "...StyleSheet.absoluteFillObject",
  "dayRecordMarkdownAccessoryHost",
  "dayRecordMentionAccessoryHost",
].forEach((snippet) =>
  requireInSource(
    failures,
    daseinViewStylesSource,
    snippet,
    `DaseinView root accessory styles missing snippet: ${snippet}`,
  ),
);

[
  "DayRecordThoughtsTab",
  "DayRecordContextBar",
  "createDayRecordThought",
  "quickThought",
  "activeTab",
  "selectedDiaryText",
  "摘成想法",
  "记录想法",
  "想法{",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord card must stay diary-only: ${snippet}`,
  ),
);

[
  "onBlur={() => setIsDiaryEditing(false)}",
  "onBlur={handleEditorBlur}",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord editor must not exit edit mode when toolbar/mention accessory steals focus: ${snippet}`,
  ),
);

requireNotInSource(
  failures,
  dayRecordCardSource,
  "inputAccessoryViewID={supportsKeyboardAccessory ? DIARY_ACCESSORY_ID : undefined}",
  "DayRecord editor must use the shared visible accessory fallback instead of an unreliable multiline InputAccessoryView binding.",
);

[
  "const accessoryVisible = keyboardVisible || editorAccessoryVisible;",
  "dismissDiaryEditor();\n      return;",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord submit/accessory regression must stay removed: ${snippet}`,
  ),
);

[
  "appliedDiaryVersionRef",
  "hasLocalDiaryEditRef",
  "keyboardAccessoryShowEvent",
  "keyboardAccessoryHideEvent",
  "useState(Boolean(initiallyEditing))",
  "const [keyboardHeight, setKeyboardHeight] = useState(0);",
  "resolveKeyboardHeight",
  "setKeyboardHeight(resolveKeyboardHeight(event));",
  "setKeyboardHeight(0);",
  "setKeyboardVisible(false);",
  "const handleEditorFocus = useCallback(",
  "setKeyboardVisible(true);",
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

requireAnyInSource(
  dayRecordDiaryStateSource,
  [
    'title: selectedDateRef.current || "日记"',
    'title: selectedDateRef.current || t("domain.nodeTypes.diary", "日记")',
  ],
  'DayRecord diary state contract missing i18n title fallback: "日记"',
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
  "日记",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordHeaderSource,
    snippet,
    `DayRecord header submit contract missing snippet: ${snippet}`,
  ),
);

[
  "onChangeTab",
  "todayThoughtsCount",
  "activeTab",
  "想法",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    dayRecordHeaderSource,
    snippet,
    `DayRecord header must not expose a thoughts tab: ${snippet}`,
  ),
);

[
  "export const DEBOUNCE_MS = 1500;",
  'export const DIARY_ACCESSORY_ID = "dayRecordDiaryAccessory";',
  "export const syncThoughtMentionsBestEffort = async",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordSharedSource,
    snippet,
    `DayRecord shared contract missing snippet: ${snippet}`,
  ),
);

[
  "buildThoughtTitleFromExcerpt",
  "createDayRecordThought",
  "THOUGHT_UNCATEGORIZED_ID",
  "insertThought(",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    dayRecordSharedSource,
    snippet,
    `DayRecord shared must not create ordinary thoughts from the diary panel: ${snippet}`,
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
  "DayRecord submit smoke OK: explicit commit saves diary only, diary writes upsert by date, and same-day diary edits stay synchronized.",
);
