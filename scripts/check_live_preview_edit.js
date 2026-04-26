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
const markdownToolbarSource = readSource(
  "src/engines/thought-template/MarkdownToolbar.js",
);
const bioDetailBlockEditorSource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBlockEditor.js",
);
const bioDetailBodySource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBody.js",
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
  "MAX_STYLED_PREVIEW_CHARS",
  "MAX_STYLED_PREVIEW_LINES",
  "isWithinStyledPreviewBudget",
  "withinStyledPreviewBudget",
  "showStyledPreview && supportsOverlayTextPreview && withinStyledPreviewBudget",
  "fontSize: READING.title.fontSize",
  "fontSize: READING.lead.fontSize",
  "fontSize: READING.signature.fontSize",
  "resolveLiveMarkdownEditorStyle",
  "buildEditorBlocks",
  "splitTextSegmentIntoLineBlocks",
  "findTextBlockIndexForSelection",
  "const [activeBlockIdx, setActiveBlockIdx] = useState(null)",
  "activeBlockIdx === idx ? syntaxVisibility : \"hidden\"",
  "setActiveBlockIdx(idx)",
  "const syntaxStyle =",
  'syntaxVisibility === "muted" ? md.syntaxMuted : md.syntaxHidden',
  "markdownToStyledChildren(",
  "semanticHeadingScale = false",
  "resolveLiveMarkdownEditorStyle(",
].forEach((snippet) =>
  requireInSource(
    failures,
    liveMarkdownSource,
    snippet,
    `Live preview contract missing snippet: ${snippet}`,
  ),
);

[
  "MENTION_SEARCH_DEBOUNCE_MS",
  "mentionSearchSeqRef",
  "mentionSearchTimerRef",
  "clearTimeout(mentionSearchTimerRef.current)",
  "setTimeout(async () =>",
  "if (mentionSearchSeqRef.current !== requestId)",
  "setSuggestions([])",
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
  "memo } from \"react\"",
  "const ToolbarButton = memo(function ToolbarButton",
  "const valueRef = useRef(value)",
  "const selectionRef = useRef(selection)",
  "valueRef.current = value",
  "selectionRef.current = selection",
  "const handlePickImage = useCallback(",
  "export default memo(MarkdownToolbar)",
].forEach((snippet) =>
  requireInSource(
    failures,
    markdownToolbarSource,
    snippet,
    `Markdown toolbar performance contract missing snippet: ${snippet}`,
  ),
);

[
  "memo, useCallback, useMemo",
  "const tagAttribute = useMemo(",
  "const handleSelectionUpdate = useCallback(",
  "onSelectionUpdate={handleSelectionUpdate}",
  "export default memo(BioDetailBody)",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailBodySource,
    snippet,
    `BioDetail body performance contract missing snippet: ${snippet}`,
  ),
);

[
  "showStyledPreview={true}",
  'syntaxVisibility="muted"',
  "semanticHeadingScale={true}",
  "onChangeText={handleChangeText}",
  "onSelectionStateChange={handleSelectionStateChange}",
  "methodsRef={methodsRef}",
  "onFocus={handleFocus}",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail continuous live-preview contract missing snippet: ${snippet}`,
  ),
);

[
  "import Bounceable",
  "from \"react-native-markdown-display\"",
  "activeRange",
  "renderPreviewBlock",
  "parseBlocks",
  "resolveMarkdownNewlineEdit",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail continuous editor must not reintroduce block activation: ${snippet}`,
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
  "Live preview edit smoke OK: BioDetail uses one continuous bounded Live Preview editor, stale @ searches are ignored, and multiline input keeps Enter bound to newline instead of blurring the editor bridge.",
);
