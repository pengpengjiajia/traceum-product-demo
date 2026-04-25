const { readSource } = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  requireNotInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const dayRecordCardSource = readSource("src/features/Schedule/components/DayRecordCard.js");
const thoughtsSharedSource = readSource(
  "src/shared/database/thoughts/thoughtsShared.js",
);
const thoughtDiarySource = readSource(
  "src/shared/database/thoughts/thoughtDiary.js",
);

[
  "const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryContent);",
  "if (!hasDiaryDraft && !hadDiaryRecord) {",
  "const hasDiaryContent = hasMeaningfulMarkdownContent(content);",
  "} else if (!hasMeaningfulMarkdownContent(diaryContent)) {",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord empty-close contract missing snippet: ${snippet}`,
  ),
);

[
  "trim().length > 0",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtDiarySource,
    snippet,
    `Diary save contract should not fall back to raw trim checks: ${snippet}`,
  ),
);

[
  "export const getMeaningfulMarkdownText =",
  "export const hasMeaningfulMarkdownContent =",
  '.replace(/^#{1,6}\\s*/, "")',
  '.replace(/^[-*+]\\s+(?:\\[[ xX]\\]\\s*)?/, "")',
  "/^([-*_]\\s*){3,}$/",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsSharedSource,
    snippet,
    `Meaningful markdown helper contract missing snippet: ${snippet}`,
  ),
);

[
  "const hasContent = hasMeaningfulMarkdownContent(content);",
  "if (!hasContent && id) {",
  'await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);',
  'await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", id, id);',
  "if (!hasContent) return null;",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtDiarySource,
    snippet,
    `Diary empty-save contract missing snippet: ${snippet}`,
  ),
);

exitIfFailures(
  "DayRecord empty-close smoke",
  failures,
  "DayRecord empty-close smoke OK: empty Markdown shells still collapse without creating or retaining phantom diary records.",
);
