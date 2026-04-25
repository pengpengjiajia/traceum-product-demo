const { readSource } = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  requireNotInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const liveMarkdownSource = readSource(
  "src/engines/thought-template/LiveMarkdownEditor.js",
);
const autocompleteInputSource = readSource(
  "src/engines/thought-template/AutocompleteInput.js",
);
const bioDetailBlockEditorSource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBlockEditor.js",
);
const newlineContinuationSource = readSource(
  "src/engines/thought-template/newlineContinuation.js",
);
const useBioEditorSource = readSource(
  "src/engines/thought-template/useBioEditor.js",
);

[
  'syntaxVisibility = "hidden"',
  "supportsOverlayTextPreview",
  "const effectiveShowStyledPreview =",
  "fontSize: READING.title.fontSize",
  "fontSize: READING.lead.fontSize",
  "fontSize: READING.signature.fontSize",
  "resolveLiveMarkdownEditorStyle",
  "const syntaxStyle =",
  'syntaxVisibility === "muted" ? md.syntaxMuted : md.syntaxHidden',
  "markdownToStyledChildren(",
  "semanticHeadingScale = false",
  "styledChildren={effectiveShowStyledPreview ? styledContent : undefined}",
].forEach((snippet) =>
  requireInSource(
    failures,
    liveMarkdownSource,
    snippet,
    `Live preview contract missing snippet: ${snippet}`,
  ),
);

[
  "multiline = false",
  "const multilineBridgeProps = multiline",
  "blurOnSubmit: false",
  'returnKeyType: "default"',
  'submitBehavior: "newline"',
  "inputRef.current?.setNativeProps?.({ selection: sel });",
  "selection,",
].forEach((snippet) =>
  requireInSource(
    failures,
    autocompleteInputSource,
    snippet,
    `Autocomplete input bridge missing snippet: ${snippet}`,
  ),
);

[
  "showStyledPreview={true}",
  'syntaxVisibility="muted"',
  "semanticHeadingScale={true}",
  "HEADING_LINE_REGEX",
  "resolveActiveEditorStyle",
  "resolveMarkdownNewlineEdit",
  "activeSelectionRef",
  "newlineEdit.selection",
  "pendingGlobalSelectionRef.current = nextSelection",
  "renderActiveEditor",
  "activeEditorKey",
  "activeEditorKeySeqRef",
  "setActiveEditorKey(`active_editor_${activeEditorKeySeqRef.current}`)",
  "blocksBeforeActive",
  "block.end <= activeRange.start",
  "blocksAfterActive",
  "block.start >= activeRange.end",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail block live-preview contract missing snippet: ${snippet}`,
  ),
);

[
  "renderActiveEditor(`active_${activeRange.start}_${activeRange.end}`)",
  "key={`active_${activeRange.start}_${activeRange.end}`}",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail active editor key must not depend on activeRange.end: ${snippet}`,
  ),
);

[
  "CONTINUATION_PATTERNS",
  "resolveInsertedNewlinePosition",
  "selectionBefore",
  "selection: { start: cursor, end: cursor }",
  "selection: { start: lineStart, end: lineStart }",
  "changed: true",
].forEach((snippet) =>
  requireInSource(
    failures,
    newlineContinuationSource,
    snippet,
    `Newline continuation helper missing snippet: ${snippet}`,
  ),
);

[
  "import { resolveMarkdownNewlineEdit } from './newlineContinuation';",
  "contentSelectionRef.current",
  "const newlineEdit = resolveMarkdownNewlineEdit(",
  "setContent(newlineEdit.text);",
  "setContentSelection(newlineEdit.selection);",
].forEach((snippet) =>
  requireInSource(
    failures,
    useBioEditorSource,
    snippet,
    `useBioEditor must consume shared newline continuation helper: ${snippet}`,
  ),
);

exitIfFailures(
  "Live preview edit smoke",
  failures,
  "Live preview edit smoke OK: active blocks still use the shared Live Preview pipeline with muted syntax, and multiline input keeps Enter bound to newline instead of blurring the editor bridge.",
);
