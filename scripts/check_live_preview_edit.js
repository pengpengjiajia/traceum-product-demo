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
const toolbarConfigSource = readSource(
  "src/engines/thought-template/toolbarConfig.js",
);
const useSpeechToTextSource = readSource(
  "src/engines/thought-template/useSpeechToText.js",
);
const thoughtDocumentEditorSource = readSource(
  "src/engines/thought-template/ThoughtDocumentEditor.js",
);
const useMentionBridgeSource = readSource(
  "src/engines/thought-template/useMentionBridge.js",
);
const thoughtDocumentEditorHtmlSource = readSource(
  "src/engines/thought-template/thoughtDocumentEditorHtml.js",
);
const thoughtDocumentEditorConfigSource = readSource(
  "src/engines/thought-template/thoughtDocumentEditorConfig.js",
);
const documentEditorInlineFormatRuntimeSource = readSource(
  "src/engines/thought-template/documentEditorInlineFormatRuntime.js",
);
const documentEditorMentionActivationRuntimeSource = readSource(
  "src/engines/thought-template/documentEditorMentionActivationRuntime.js",
);
const thoughtDocumentEditorContractSource = [
  thoughtDocumentEditorHtmlSource,
  thoughtDocumentEditorConfigSource,
  documentEditorInlineFormatRuntimeSource,
  documentEditorMentionActivationRuntimeSource,
].join("\n");
const documentEditorImageRuntimeSource = readSource(
  "src/engines/thought-template/documentEditorImageRuntime.js",
);
const documentEditorStylesSource = readSource(
  "src/engines/thought-template/documentEditorStyles.js",
);
const bioDetailBlockEditorSource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBlockEditor.js",
);
const bioDetailBodySource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBody.js",
);
const mentionAssistPanelSource = readSource(
  "src/engines/thought-template/MentionAssistPanel.js",
);
const editorAccessoryStackSource = readSource(
  "src/features/Thought/components/bio-detail/useEditorAccessoryStack.js",
);
const bioDetailScreenSource = readSource(
  "src/features/Thought/screens/BioDetailScreen.js",
);
const bioDetailStylesSource = readSource(
  "src/features/Thought/screens/BioDetailScreen.styles.js",
);
const dayRecordCardSource = readSource(
  "src/features/Schedule/components/DayRecordCard.js",
);
const daseinViewContentSource = readSource(
  "src/features/Schedule/components/DaseinViewContent.js",
);
const tidalFlowSectionSource = readSource(
  "src/features/Schedule/components/TidalFlowSection.js",
);
const keyboardAccessorySource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.shared.js",
);
const newlineContinuationSource = readSource(
  "src/engines/thought-template/newlineContinuation.js",
);
const useBioEditorSource = readSource(
  "src/engines/thought-template/useBioEditor.js",
);
const bioDetailModalsSource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailModals.js",
);
const zoomableImagePreviewModalSource = readSource(
  "src/shared/components/ui/ZoomableImagePreviewModal.js",
);
const planPanoramaSource = readSource("src/features/Schedule/screens/PlanPanoramaScreen.js");
const planPanoramaCreateActionsSource = readSource(
  "src/features/Schedule/hooks/usePlanPanoramaCreateActions.js",
);
const schedulePlanDetailSource = readSource(
  "src/features/Schedule/screens/SchedulePlanDetailScreen.js",
);
const planCrudSource = readSource("src/shared/database/plans/planCrud.js");
const planTreeSource = readSource("src/shared/database/plans/planTree.js");
const graphNodesSource = readSource("src/shared/database/graphNodes.ts");
const graphMentionsSource = readSource("src/shared/database/graphMentions.ts");
const mentionParserSource = readSource("src/shared/database/mentionParser.ts");
const designTokensSource = readSource("src/shared/theme/designTokens.js");

[
  "body: {",
  "fontSize: FONT.h3,",
  "lineHeight: opticalLineHeight(28, 26),",
  "fontWeight: FONT.regular,",
].forEach((snippet) =>
  requireInSource(
    failures,
    designTokensSource,
    snippet,
    "READING.body must stay regular weight for long-form reading.",
  ),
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
  "const hasInlineImages = useMemo(",
  "const shouldSplitInlineImages = hasInlineImages && withinStyledPreviewBudget",
  "const segments = useMemo(",
  "const styledContent = useMemo(",
  "const handleSegmentChange = useCallback(",
  "segMethodsRefs",
  "if (!shouldSplitInlineImages)",
  "paddingVertical: 0",
  "paddingHorizontal: 0",
  "includeFontPadding: false",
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
    `Markdown editor contract missing snippet: ${snippet}`,
  ),
);

[
  "buildEditorBlocks",
  "splitTextSegmentIntoLineBlocks",
  "findTextBlockIndexForSelection",
  "sourceCopyMode",
  "enterSourceCopyMode",
  "exitSourceCopyMode",
  "activeBlockIdx",
  "Keyboard.dismiss()",
  "<Text selectable",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    liveMarkdownSource,
    snippet,
    `Live preview editor must not reintroduce per-line/source-copy complexity: ${snippet}`,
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
  "inputRef.current?.setNativeProps?.({ selection: nextSelection });",
  "updateSelection(sel);",
  "selectionRef.current = newSel",
  "applyMarkdownCommand: applyTextCommand",
  "command === \"toggleHeading\"",
  "command === \"insertText\"",
].forEach((snippet) =>
  requireInSource(
    failures,
    autocompleteInputSource,
    snippet,
    `Autocomplete input bridge missing snippet: ${snippet}`,
  ),
);

[
  "setSelection(sel);",
  "setSelection(newSel);",
  "selection,\n    ...inputProps",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    autocompleteInputSource,
    snippet,
    `Autocomplete input must not keep TextInput selection permanently controlled: ${snippet}`,
  ),
);

[
  "memo } from \"react\"",
  "const ToolbarButton = memo(function ToolbarButton",
  "const valueRef = useRef(value)",
  "const selectionRef = useRef(selection)",
  "valueRef.current = value",
  "selectionRef.current = selection",
  "toolbarScrollRef",
  "resetSignal = 0",
  "onDismissKeyboard = null",
  "scrollTo?.({ x: 0, y: 0, animated: false })",
  "style={s.scroll}",
  'name="chevron-down"',
  "dismissGroup",
  'import { GROUPS, HEADING_LEVELS } from "./toolbarConfig";',
  'import useSpeechToText from "./useSpeechToText";',
  "} = useSpeechToText({",
  "const handlePickImage = useCallback(",
  "commandTargetRef = null",
  "const runEditorCommand = useCallback(",
  "const runFormatCommand = useCallback(",
  "const headingMatch = syntax.match(/^(#{1,6})\\s$/)",
  'return runEditorCommand("toggleHeading", { level: headingMatch[1].length })',
  'return runEditorCommand("toggleList", { kind: "bullet" })',
  'return runEditorCommand("insertDivider")',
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
  'import { Keyboard } from "react-native";',
  "resetSignal={keyboardVisible ? 1 : 0}",
  "commandTargetRef?.current?.exitMarkdownEditing?.();",
  "commandTargetRef?.current?.blur?.();",
  "previousKeyboardVisibleRef",
  "keyboardVisible) return undefined;",
  "setTimeout(exitMarkdownEditing, 120)",
  "Keyboard.dismiss();",
  "onDismissKeyboard={handleDismissKeyboard}",
].forEach((snippet) =>
  requireInSource(
    failures,
    keyboardAccessorySource,
    snippet,
    `Keyboard accessory must own markdown toolbar keyboard chrome behavior: ${snippet}`,
  ),
);

[
  "onRequestSourceCopyMode",
  "copy-outline",
  "grid-outline",
  "TABLE_MARKDOWN_TEMPLATE",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    markdownToolbarSource,
    snippet,
    `Markdown toolbar must not reintroduce removed shortcut or source-copy mode: ${snippet}`,
  ),
);

[
  "grid-outline",
  "TABLE_MARKDOWN_TEMPLATE",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    toolbarConfigSource,
    snippet,
    `Markdown toolbar config must not reintroduce removed task/table shortcuts: ${snippet}`,
  ),
);

[
  "export const HEADING_LEVELS = [",
  "export const GROUPS = [",
  'syntax: "## "',
  'syntax: "###### "',
  'syntax: "=="',
  'syntax: "- [ ] "',
  'syntax: "\\n---\\n"',
].forEach((snippet) =>
  requireInSource(
    failures,
    toolbarConfigSource,
    snippet,
    `Markdown toolbar config missing snippet: ${snippet}`,
  ),
);

[
  'require("expo-speech-recognition")',
  "ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule",
  "useSpeechRecognitionEvent = mod.useSpeechRecognitionEvent",
  "export default function useSpeechToText",
  'runEditorCommand("insertText", { text: finalText })',
  "onSelectionUpdate({ start: newCursorPos, end: newCursorPos })",
  "Animated.loop(",
].forEach((snippet) =>
  requireInSource(
    failures,
    useSpeechToTextSource,
    snippet,
    `Speech-to-text toolbar hook missing snippet: ${snippet}`,
  ),
);

[
  'import { WebView } from "react-native-webview";',
  'import * as ImageManipulator from "expo-image-manipulator";',
  'import useMentionBridge from "./useMentionBridge";',
  "const INLINE_IMAGE_REGEX =",
  "const extractInlineImageUris =",
  "const resolveImageDisplaySource = useCallback(",
  "const readyMarkdown = payload.markdown ?? \"\";",
  "const currentMarkdown = value ?? \"\";",
  "sendCommand(\"setContent\", { markdown: currentMarkdown });",
  "syncInlineImageSources(nextMarkdown, true)",
  'sendCommand("setImageSourceMap"',
  "ImageManipulator.SaveFormat.JPEG",
  "data:${mime};base64,${base64}",
  "buildThoughtDocumentEditorHtml({",
  "handleMentionQuery,",
  "handleActiveLink,",
  "handleMentionCleared,",
  'type === "contentChanged"',
  '{ source: "thought-document-editor" }',
  'type === "mentionCleared"',
  "handleMentionCleared(payload);",
  "handleMentionQuery(payload.query, payload);",
  "handleActiveLink(payload.activeLink, payload);",
  'type === "imageLongPressed"',
  "displayUri: payload.displayUri",
  "onRequestDeleteImage",
  "applyMarkdownCommand: (command, payload) => {",
  'sendCommand("insertImage", { uri, displayUri })',
  "selectNode: (node) =>",
  "allowingReadAccessToURL",
  "hideKeyboardAccessoryView={true}",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtDocumentEditorSource,
    snippet,
    `Thought document editor bridge missing snippet: ${snippet}`,
  ),
);

[
  'import { searchNodes } from "@shared/database";',
  "export const EMPTY_MENTION_STATE =",
  "export const MENTION_SEARCH_DEBOUNCE_MS = 120",
  "export async function searchMentionCandidates",
  "const mentionSeqRef = useRef(0)",
  "const mentionTimerRef = useRef(null)",
  "clearTimeout(mentionTimerRef.current)",
  "reason === \"selection-unavailable\" || reason === \"layout-jitter\"",
  "activeLinkNode: null",
  "export function rankMentionSuggestions(results, query)",
  "export function findExactMentionMatch(results, query)",
  "export function buildMentionState({",
  "const results = await searchNodes(searchText)",
  "return rankMentionSuggestions(filteredResults, searchText)",
  "rankedResults = await searchMentionCandidates(searchText, { ignoreTitle })",
  "const exactQueryMatch = findExactMentionMatch(rankedResults, searchText)",
  "showSuggestions: true",
  "suppressAccessoryAutoScroll",
  "query: searchText",
  "results: rankedResults",
  "activeLink: exactQueryMatch?.title || null",
  "activeLinkNode: exactQueryMatch || null",
  "rankedResults = await searchMentionCandidates(title, { ignoreTitle })",
  "showSuggestions: false",
  "activeLink: title",
  "const exactMatch = findExactMentionMatch(rankedResults, title)",
  "activeLink: exactMatch?.title || title",
  "groupedSuggestions: groupMentionSuggestions(rankedSuggestions)",
  "export function getMentionToolbarContent(mentionState)",
  "if (activeTitle) {",
  'return { type: "jump", query: activeTitle, node: activeNode || null };',
].forEach((snippet) =>
  requireInSource(
    failures,
    useMentionBridgeSource,
    snippet,
    `Mention bridge state machine missing snippet: ${snippet}`,
  ),
);

[
  "activeLink: exactQueryMatch?.title || searchText",
  "showSuggestions: true,\n        query: title,\n        results: rankedResults",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    useMentionBridgeSource,
    `Mention bridge must keep typed @query and completed @token states separate: ${snippet}`,
  ),
);

[
  "activeLink: activeLink || null",
  'document.execCommand("insertHTML", false, mentionSpanHtml',
  'setSelectionOffsets(mention.atOffset + ("@" + title + " ").length',
  "setSelectionOffsets(mention.atOffset, mention.endOffset)",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtDocumentEditorHtmlSource,
    `Thought document editor must not keep obsolete @link shortcuts: ${snippet}`,
  ),
);

[
  'contenteditable="${editorEditable}"',
  "const editorEditable = config.readOnly ? \"false\" : \"true\";",
  "readOnly: !!readOnly",
  "var isReadOnly = !!config.readOnly;",
  "if (isReadOnly) {",
  "function markdownToHtml(markdown)",
  "function isRootBlockNode(node)",
  "function normalizeEditorRootBlocks()",
  "function serializeMarkdown()",
  "normalizeEditorRootBlocks();",
  'replace(/\\\\u200B/g, "")',
  "function normalizeMarkdownShortcut()",
  "function isMentionBoundaryChar(char)",
  "function mentionSpanHtml(displayText, title)",
  "function linkifyMentions(html)",
  "contenteditable=",
  "data-raw=",
  'source.slice(index, index + 3) === "@[["',
  'source.slice(index, index + 2) === "@["',
  "return range.toString();",
  "function normalizeMentionSpans()",
  'node.setAttribute("contenteditable", "false");',
  'node.classList.contains("mention")',
  'node.getAttribute("data-raw")',
  "function mentionNodeAtTextOffset(offset)",
  "mentionNodeAtTextOffset(atIndex)",
  "function currentBlockTextRange(text, block)",
  "function rangeForBlockText(block, start, end)",
  "var blockText = text.slice(blockRange.start, blockRange.end)",
  "function mentionTokenAroundOffset(offset)",
  "range: rangeForBlockText(block",
  "function bracketMentionAroundOffset(text, cursor)",
  "function closestMentionNode(node)",
  "function selectionMentionNode()",
  "!selection.isCollapsed",
  "function hasEditorSelection()",
  "if (!hasEditorSelection()) return;",
  "selectionMentionNode() || clickedMentionNodeAtCaret()",
  "selectedMentionKey = \"active:\" + selectedMentionTitle + \":selection\"",
  'post("mentionCleared", { reason: "cursor-outside-token" });',
  'lastMentionKey = "clear"; post("mentionCleared", { reason: "cursor-outside-token" });',
  "document.createDocumentFragment()",
  "range.insertNode(fragment); range.setStart(space, 1)",
  '"compositionend"',
  '"touchend"',
  "var imageSourceMap = config.imageSourceMap || {};",
  "function imageDisplaySrc(src)",
  "function updateImageSources()",
  "normalizeMentionSpans();",
  "editorBodyLineHeight:",
  "function exitSourceEditingMode(forceEmit)",
  "isComposing = false;",
  'editor.querySelectorAll(".active-block")',
  "activeBlockNode = null;",
  "exitSourceEditingMode(true);",
  'command === "exitSourceEditingMode"',
  "function bindKeyboardViewportExit()",
  "window.visualViewport",
  'editor.addEventListener("blur", function ()',
  "buildDocumentEditorStyles(config)",
  'import { buildDocumentEditorStyles } from "./documentEditorStyles";',
  'import { buildDocumentEditorImageRuntime } from "./documentEditorImageRuntime";',
  'import { buildDocumentEditorInlineFormatRuntime } from "./documentEditorInlineFormatRuntime";',
  'import { buildDocumentEditorMentionActivationRuntime } from "./documentEditorMentionActivationRuntime";',
  "buildDocumentEditorImageRuntime()",
  "buildDocumentEditorInlineFormatRuntime()",
  "buildDocumentEditorMentionActivationRuntime()",
  'post("mentionQueryChanged"',
  'post("activeLinkChanged"',
  "function placeCursorAfterMentionNode(node)",
  "function focusEditorWithoutScroll()",
  "editor.focus({ preventScroll: true });",
  "function activateMentionNode(mentionNode)",
  'var activeMentionKey = "active:" + title + ":selection";',
  "function markMentionTouchIntent(event)",
  "event.preventDefault();",
  "event.stopPropagation();",
  "activateMentionNode(mentionNode)",
  'editor.addEventListener(eventName, markMentionTouchIntent, true)',
  "clickedMentionNode = mentionNode",
  "activeMention = null; clickedMentionNode = null; suppressNextMentionAutoScroll = false;",
  "var suppressAutoScroll = selectedMentionNode === clickedMentionNode;",
  "suppressNextMentionAutoScroll = false;",
  "activeMention.block && clickBlock === activeMention.block",
  "event.preventDefault(); event.stopPropagation(); activateMentionNode(mentionNode);",
  'post("activeLinkChanged", { activeLink: title, suppressAccessoryAutoScroll: true });',
  "function getMarkdownRangeForBlock(targetBlock)",
  "bindImageLongPressEvents();",
  "handleImageClick(event)",
  'command === "toggleHeading"',
  'command === "insertImage"',
  'applyInlineFormat("strong", "bold")',
  'applyInlineFormat("em", "italic")',
  'applyInlineFormat("s", "strikeThrough")',
  "applyInlineCodeFormat()",
  "imageFigureHtml(src, displaySrc)",
  "payload.displayUri",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtDocumentEditorContractSource,
    snippet,
    `Thought document editor HTML missing snippet: ${snippet}`,
  ),
);

[
  "export function buildDocumentEditorInlineFormatRuntime()",
  "function placeCaretAfterInlineNode(node)",
  'document.createTextNode("\\\\u200B")',
  "range.setStart(boundary, 1)",
  "return placeSelectionRange(range)",
  "function wrapSelectionWithInlineTag(tagName)",
  "range.extractContents()",
  "range.insertNode(wrapper)",
  "return placeCaretAfterInlineNode(wrapper);",
  "function selectionInsideSameInlineTag(range, tagName)",
  "function rangeIntersectsNode(range, node)",
  "function selectedInlineNodeForRange(range, tagName)",
  "function selectionTextIsFullyFormatted(range, tagName)",
  "function unwrapInlineNode(node)",
  "function toggleFormattedSelectionOff(command)",
  "function sourceSelectionOffsets(block, range)",
  "function setSourceBlockTextAndCaret(block, text, offset)",
  "function insertSourceTextMarker(marker, range, selection)",
  "function inlineNodeContentText(node)",
  "var inlineNode = selectedInlineNodeForRange(range, tagName);",
  'var inlineNode = selectedInlineNodeForRange(range, "code");',
  "selectionTextIsFullyFormatted(range, tagName) && toggleFormattedSelectionOff(command)",
  "function applyInlineFormat(tagName, command)",
  "document.execCommand(command, false, null)",
  "function applyInlineCodeFormat()",
].forEach((snippet) =>
  requireInSource(
    failures,
    documentEditorInlineFormatRuntimeSource,
    snippet,
    `Thought document editor inline format runtime missing snippet: ${snippet}`,
  ),
);

[
  "export function buildDocumentEditorMentionActivationRuntime()",
  "function focusEditorWithoutScroll()",
  "editor.focus({ preventScroll: true });",
  "function activateMentionNode(mentionNode)",
  "function markMentionTouchIntent(event)",
  "event.preventDefault();",
  "event.stopPropagation();",
  "activateMentionNode(mentionNode)",
].forEach((snippet) =>
  requireInSource(
    failures,
    documentEditorMentionActivationRuntimeSource,
    snippet,
    `Thought document editor mention activation runtime missing snippet: ${snippet}`,
  ),
);

[
  "export function buildDocumentEditorImageRuntime()",
  "function imagePayloadFromFigure(figure)",
  "function postImageEvent(type, figure)",
  "function blurEditorForImageModal()",
  "displayUri: displaySrc",
  "document.activeElement.blur();",
  "if (editor && editor.blur) editor.blur();",
  "function handleImageClick(event)",
  "event.stopPropagation();",
  "blurEditorForImageModal();",
  "function bindImageLongPressEvents()",
  "getMarkdownRangeForBlock(figure)",
  "var imageBlocks = Array.prototype.slice.call(editor.querySelectorAll(\".image-block\"));",
  "imageIndex: imageIndex >= 0 ? imageIndex : null",
  'postImageEvent("imagePressed", figure)',
  'postImageEvent("imageLongPressed", imageLongPressFigure)',
  'postImageEvent("imageLongPressed", figure)',
].forEach((snippet) =>
  requireInSource(
    failures,
    documentEditorImageRuntimeSource,
    snippet,
    `Thought document editor image runtime missing snippet: ${snippet}`,
  ),
);

[
  "function activeLinkAtOffset(offset)",
  ":click",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtDocumentEditorHtmlSource,
    `Completed @mentions must be resolved by DOM atom hit-testing, not by plain text fallback: ${snippet}`,
  ),
);

[
  "const SEARCH_NODE_TYPE_ORDER",
  "const rankSearchNodes = (",
  ".slice(0, 60)",
  "return rankSearchNodes(rows, trimmedQuery);",
].forEach((snippet) =>
  requireInSource(
    failures,
    graphNodesSource,
    snippet,
    `searchNodes must keep cross-type @mention ranking instead of DB-order truncation: ${snippet}`,
  ),
);

[
  "LIMIT 20",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    graphNodesSource,
    snippet,
    `searchNodes must not truncate @mention candidates before cross-type ranking: ${snippet}`,
  ),
);

[
  "function markdownSnippetHtml(markdown)",
  "function splitTableRow(line)",
  "function collectTable(lines, start)",
  'command === "insertMarkdownSnippet"',
  "insertMarkdownSnippet(payload.text)",
  "function toggleTaskAtClick(event)",
  "data-task",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtDocumentEditorHtmlSource,
    snippet,
    `Thought document editor HTML must not reintroduce removed task/table shortcuts: ${snippet}`,
  ),
);

[
  'ul > li[data-task="checked"]::before',
  "table {",
  ".active-block strong::before",
  ".active-block code::after",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    documentEditorStylesSource,
    snippet,
    `Thought document editor styles must not reintroduce removed task/table shortcuts or fake inline source markers: ${snippet}`,
  ),
);

[
  "--edit-body-line:",
  "line-height: var(--edit-body-line)",
  "margin: 0 0 14px",
  "p.md-source-block-h6",
  "li.task-item.active-block::before",
  "li.task-item.active-block::after",
].forEach((snippet) =>
  requireInSource(
    failures,
    documentEditorStylesSource,
    snippet,
    `Thought document editor styles missing snippet: ${snippet}`,
  ),
);

[
  "from \"react-native-markdown-display\"",
  "from \"@engines/thought-template/LiveMarkdownEditor\"",
  "if (!isEditMode",
  "<Markdown",
  "showStyledPreview={false}",
  "semanticHeadingScale={false}",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail must not keep the old renderer/TextInput dual editor: ${snippet}`,
  ),
);

[
  "import ThoughtDocumentEditor",
  "<ThoughtDocumentEditor",
  "onChangeText={handleChangeText}",
  "onMentionStateChange={onMentionStateChange}",
  "methodsRef={methodsRef}",
  "onPreviewImage={onPreviewImage}",
  "onRequestDeleteImage={onRequestDeleteImage}",
  "readOnly={readOnly}",
  "autoFocus={isEditMode && !readOnly}",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail document editor contract missing snippet: ${snippet}`,
  ),
);

[
  'import ThoughtDocumentEditor from "@engines/thought-template/ThoughtDocumentEditor";',
  "<ThoughtDocumentEditor",
  "onMentionStateChange={setMentionState}",
  "commandTargetRef={methodsRef}",
  "preferNativeAccessory={false}",
  "onAccessoryStateChange",
  "const keyboardAccessoryVisible = keyboardVisible && keyboardHeight > 0;",
  "const accessoryBottom = keyboardAccessoryVisible ? keyboardHeight : 0;",
  "DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT + accessoryBottom",
  "onAccessoryStateChange(accessoryState);",
  "accessoryVisible && s.cardWithAccessory",
  "{!shouldUseRootAccessory ? (",
  "style={[s.markdownAccessoryHost, { bottom: accessoryBottom }]}",
  "keyboardVisible={accessoryVisible}",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord must reuse the thought document editor and shared toolbar host: ${snippet}`,
  ),
);

[
  "onDayRecordAccessoryStateChange={handleDayRecordAccessoryStateChange}",
  "keyboardShouldPersistTaps=\"always\"",
  "</ScrollView>",
  "dayRecordAccessoryState.markdownAccessoryElement",
  "styles.dayRecordMarkdownAccessoryHost",
  "styles.dayRecordMentionAccessoryHost",
].forEach((snippet) =>
  requireInSource(
    failures,
    daseinViewContentSource,
    snippet,
    `DayRecord root toolbar host missing from DaseinViewContent: ${snippet}`,
  ),
);

[
  "onDayRecordAccessoryStateChange",
  "onAccessoryStateChange={onDayRecordAccessoryStateChange}",
].forEach((snippet) =>
  requireInSource(
    failures,
    tidalFlowSectionSource,
    snippet,
    `DayRecord root toolbar state must pass through TidalFlowSection: ${snippet}`,
  ),
);

[
  "memo, useCallback, useMemo",
  'import MentionAssistPanel from "@engines/thought-template/MentionAssistPanel";',
  'import useEditorAccessoryStack from "./useEditorAccessoryStack";',
  "const tagAttribute = useMemo(",
  "const handleSelectionUpdate = useCallback(",
  "onSelectionUpdate={handleSelectionUpdate}",
  "showMentionAssistPanel,",
  "documentScrollInsets,",
  "mentionAssistOverlayStyle,",
  "handleDocumentLayout,",
  "onRequestDeleteInlineImage,",
  "onRequestDeleteBottomImage,",
  "handleMentionPanelLayout,",
  "handleMarkdownToolbarLayout,",
  "useEditorAccessoryStack({",
  "onScroll={handleDocumentScroll}",
  "contentInset={documentScrollInsets}",
  'contentInsetAdjustmentBehavior="never"',
  "scrollIndicatorInsets={documentScrollInsets}",
  "automaticallyAdjustContentInsets={false}",
  'keyboardDismissMode="none"',
  "onLayout={handleDocumentLayout}",
  "{!readOnly && showMentionAssistPanel && (",
  "style={mentionAssistOverlayStyle}",
  "styles.mentionAssistHost",
  "onLayout={handleMentionPanelLayout}",
  "<MentionAssistPanel",
  "styles.mentionAccessoryGap",
  "styles.markdownAccessoryHost",
  "onLayout={handleMarkdownToolbarLayout}",
  "commandTargetRef={methodsRef}",
  "onRequestDeleteImage={onRequestDeleteInlineImage}",
  "onRequestDelete={onRequestDeleteBottomImage}",
  "onLongPress={handleLongPress}",
  "editable={!readOnly}",
  "{!readOnly ? (",
  "onSave: null,",
  "onDelete: null,",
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
  "const MORE_ACTION_IDS =",
  'label: t("thoughts.editor.dateAction", "日期")',
  'label: t("thoughts.editor.iterate", "迭代")',
  'label: t("thoughts.editor.plantMenuTitle", "建立规划")',
  'label: t("thoughts.editor.deleteCurrentThought", "删除当前想法")',
  "action.id === MORE_ACTION_IDS.graph",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailScreenSource,
    snippet,
    `BioDetail more menu naming/id contract missing snippet: ${snippet}`,
  ),
);

[
  't("thoughts.editor.deleteImageTitle", "删除图片")',
  "ZoomableImagePreviewModal",
  "previewImage?.displayUri || previewImage?.uri",
  "const dismissEditorKeyboardForModal = useCallback(",
  "methodsRef.current?.blur?.();",
  "Keyboard.dismiss();",
  "setKeyboardVisible(false);",
  "dismissEditorKeyboardForModal();",
  "const handleRequestDeleteInlineImage = useCallback(",
  "const handleRequestDeleteBottomImage = useCallback(",
  "removeInlineImageFromContent(content, inlineImage)",
  "removeImage(indexToRemove)",
  "onRequestDeleteInlineImage={handleRequestDeleteInlineImage}",
  "onRequestDeleteBottomImage={handleRequestDeleteBottomImage}",
].forEach((snippet) =>
  requireInSource(
    failures,
    [
      bioDetailScreenSource,
      bioDetailModalsSource,
      bioDetailBodySource,
    ].join("\n"),
    snippet,
    `BioDetail inline image long-press delete contract missing snippet: ${snippet}`,
  ),
);

[
  "Gesture.Pinch()",
  "Gesture.Pan()",
  "Keyboard.dismiss();",
  "contentFit=\"contain\"",
  "source={imageSource}",
  "accessibilityLabel=\"关闭图片预览\"",
].forEach((snippet) =>
  requireInSource(
    failures,
    zoomableImagePreviewModalSource,
    snippet,
    `Shared zoomable image preview contract missing snippet: ${snippet}`,
  ),
);

[
  "DETAIL_MENTION_ACTION_CLEARANCE = 58",
  "const DETAIL_TOP_BAR_GAP = 18",
  "DETAIL_MENTION_PANEL_GAP = 0",
  "DETAIL_MENTION_TOOLBAR_OVERLAP = 1",
  "mentionAssistOverlay: {",
  "bottom: 0",
  "position: \"absolute\"",
  "mentionAssistHost: {",
  "mentionAccessoryGap: {",
  "markdownAccessoryHost: {",
  "overflow: \"hidden\"",
  "mentionActionBar: {",
  "minHeight: 44",
  "detailFooterSpacer: {",
  "detailFooterContainer: {",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailStylesSource,
    snippet,
    `BioDetail mention accessory separation contract missing snippet: ${snippet}`,
  ),
);

[
  "timelineTrack:",
  "timelineDot:",
  "timelineLine:",
  "BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE +\n          bottomAccessoryClearance",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    snippet.includes("bottomAccessoryClearance")
      ? editorAccessoryStackSource
      : bioDetailStylesSource,
    snippet,
    snippet.includes("bottomAccessoryClearance")
      ? `BioDetail keyboard clearance must use ScrollView insets, not content padding: ${snippet}`
      : `BioDetail iteration history must stay as plain cards, not timeline rails: ${snippet}`,
  ),
);

[
  "const showMentionSuggestions = Boolean(mentionState?.showSuggestions);",
  "const suppressAccessoryAutoScroll = Boolean(mentionState?.suppressAccessoryAutoScroll)",
  "const suppressAccessoryAutoScrollRef = useRef(false);",
  "const lockedAccessoryScrollYRef = useRef(null);",
  "const suppressMentionLayoutShift =",
  "const effectiveMentionPanelClearance = suppressMentionLayoutShift",
  "effectiveMentionPanelClearance",
  "lockedAccessoryScrollYRef.current = scrollYRef.current;",
  "suppressAccessoryAutoScrollRef.current = suppressAccessoryAutoScroll;",
  "const showMentionAssistPanel = showMentionSuggestions || Boolean(toolbarContent);",
  "const [mentionPanelHeight, setMentionPanelHeight] = useState(0);",
  "const [markdownToolbarHeight, setMarkdownToolbarHeight] = useState(0);",
  "const [stableDocumentHeight, setStableDocumentHeight] = useState(0);",
  "const hasSuggestionRows =",
  "keyboardAccessoryClearance",
  "mentionFallbackClearance",
  "mentionPanelClearance",
  "const documentScrollInsets = useMemo(",
  "paddingBottom: BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE",
  "minHeight: stableDocumentHeight || undefined",
  "BIO_DETAIL_KEYBOARD_ACCESSORY_CLEARANCE",
  "BIO_DETAIL_MENTION_ACTION_CLEARANCE",
  "BIO_DETAIL_MENTION_PANEL_GAP",
  "BIO_DETAIL_MENTION_SUGGESTIONS_CLEARANCE",
  "BIO_DETAIL_MENTION_TOOLBAR_OVERLAP",
  "const bottomAccessoryClearance =",
  "const mentionAssistOverlayStyle = useMemo(",
  "keyboardAccessoryClearance - BIO_DETAIL_MENTION_TOOLBAR_OVERLAP",
  "previousBottomAccessoryClearanceRef",
  "scrollRef.current?.scrollTo?.",
  "if (suppressAccessoryAutoScrollRef.current) return;",
  "if (!keyboardVisible || suppressAccessoryAutoScroll || delta <= 0) return undefined;",
  "const isNearDocumentTop = scrollYRef.current <= BIO_DETAIL_DOCUMENT_TOP_CLEARANCE;",
  "const handleDocumentLayout = useCallback(",
  "if (keyboardVisible) return;",
  "if (isNearDocumentTop) return undefined;",
  "restoreMentionScrollPosition",
  "animated: false",
  "const lateTimer = setTimeout(restoreMentionScrollPosition, 180)",
  "setTimeout(scrollAboveAccessoryStack, 80)",
  "const handleDocumentScroll = useCallback(",
  "Math.abs(y - lockedScrollY) > 1",
  "scrollYRef.current = lockedScrollY;",
  "return;",
  "const handleMentionPanelLayout = useCallback(",
  "const handleMarkdownToolbarLayout = useCallback(",
].forEach((snippet) =>
  requireInSource(
    failures,
    editorAccessoryStackSource,
    snippet,
    `BioDetail accessory stack contract missing snippet: ${snippet}`,
  ),
);

[
  'variant = "default"',
  'const s = variant === "compact" ? compactStyles : defaultStyles;',
  "s.suggestionsContainer",
  "s.suggestionsScroll",
  "const isJumpMode = toolbarContent?.type === \"jump\";",
  "Boolean(mentionState?.showSuggestions) && !isJumpMode",
  "TYPE_CONFIG[type]",
  "s.mentionActionBar",
  "s.mentionActionBtn",
  "新建想法:",
  "新建实体:",
  "跳转到:",
  "numberOfLines={1}",
].forEach((snippet) =>
  requireInSource(
    failures,
    mentionAssistPanelSource,
    snippet,
    `Mention assist panel contract missing snippet: ${snippet}`,
  ),
);

[
  "styles.keyboardToolbar",
  "styles.keyboardToolbarBtn",
  "BIO_DETAIL_DOCUMENT_BOTTOM_MIN_PADDING",
  "safeBottom + BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailBodySource,
    snippet,
    `BioDetail body must keep top safe-boundary and bottom open-boundary contract: ${snippet}`,
  ),
);

[
  "const { raw, globalStart, globalEnd, uri, imageIndex } = previewImage;",
  "currentImageIndex === imageIndex",
  "regex.lastIndex = 0",
  'edges={["left", "right"]}',
  "style={[styles.flex1, { paddingTop: insets.top }]}",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailScreenSource,
    snippet,
    `BioDetail inline image removal must handle duplicate image URIs: ${snippet}`,
  ),
);

[
  "editorInput: {",
  "editorDocument: {",
  "paddingVertical: 0",
  "paddingHorizontal: 0",
  "paddingTop: 0",
  "paddingBottom: 0",
  "paddingLeft: 0",
  "paddingRight: 0",
  "includeFontPadding: false",
  "flexShrink: 1",
  "minWidth: 0",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailStylesSource,
    snippet,
    `BioDetail editor input must keep cursor metrics normalized: ${snippet}`,
  ),
);

[
  "import Bounceable",
  "activeRange",
  "renderPreviewBlock",
  "parseBlocks",
  "react-native-markdown-display",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailBlockEditorSource,
    snippet,
    `BioDetail continuous editor must not reintroduce block activation: ${snippet}`,
  ),
);

[
  "setIsEditMode(false);",
  'keyboardDismissMode="on-drag"',
].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailScreenSource + bioDetailBodySource,
    `BioDetail document editor must not dismiss edit mode while scrolling/keyboard hides: ${snippet}`,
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
  "meta?.source === 'thought-document-editor'",
  "methodsRef.current?.insertInlineImage",
  "const normalizeMentionSourceType =",
  "const resolveMentionSourceType =",
  "const isThoughtBacked = resolvedMentionSourceType === 'thought';",
  "if (!bioItem?.id || !isThoughtBacked) return;",
  "mentionSourceTypeRef.current = resolvedMentionSourceType;",
  "const readOnlyRef = useRef(readOnly);",
  "readOnlyRef.current = readOnly;",
  "if (readOnlyRef.current) return;",
  "const mentionSourceType = mentionSourceTypeRef.current;",
  "await syncMentionLinks(newBioItem.id, mentionSourceType, newBioItem.content || '');",
  "const sourceThoughtId = liveIdRef.current || bioItem?.id;",
  "planningDraft: {",
  "title: (titleRef.current || '').trim() || '未命名想法',",
  "content: contentRef.current || '',",
  "images: Array.isArray(imagesRef.current) ? imagesRef.current : [],",
  "getPlanById, getStageById, getOrCreateCategoryBoard, getOrCreateUncategorizedBoard",
  "const planRow = await getPlanById(exactMatch.id);",
  "const stageRow = await getStageById(exactMatch.id);",
  "await getOrCreateCategoryBoard(exactMatch.id, exactMatch.title)",
  "openWhiteboard(navigation, {",
  "onSave: null,\n                        onDelete: null,",
  "const query = mentionState?.query;",
  "setMentionState(null);\n        if (methodsRef.current) methodsRef.current.selectNode(item);",
].forEach((snippet) =>
  requireInSource(
    failures,
    useBioEditorSource,
    snippet,
    `useBioEditor must keep newline, image, @mention, and planning draft contracts: ${snippet}`,
  ),
);

[
  "await insertPlan(",
  "await createPlantLink(",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    useBioEditorSource,
    snippet,
    `BioDetail must not directly create planning rows or plant links; it should hand off a planningDraft: ${snippet}`,
  ),
);

[
  't("thoughts.editor.plantMenuTitle", "建立规划")',
  't("domain.planTypes.habit", "行动")',
  't("domain.planTypes.project", "项目")',
  't("domain.planTypes.goal", "长期目标")',
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailModalsSource,
    snippet,
    `BioDetail planning sheet must keep the concise text-only planning choices: ${snippet}`,
  ),
);

["⚡ 行动", "📋 项目", "🎯 长期目标"].forEach((snippet) =>
  requireNotInSource(
    failures,
    bioDetailModalsSource,
    snippet,
    `BioDetail planning sheet must not restore emoji/icon-prefixed rows: ${snippet}`,
  ),
);

[
  "const consumedPlanningDraftRef = useRef(null);",
  "const draft = route?.params?.planningDraft;",
  "openCreateFromThoughtDraft(draft);",
  "navigation.setParams?.({ planningDraft: undefined });",
].forEach((snippet) =>
  requireInSource(
    failures,
    planPanoramaSource,
    snippet,
    `PlanPanorama must consume BioDetail planning drafts once: ${snippet}`,
  ),
);

[
  "const openCreateFromThoughtDraft = useCallback(",
  'detailType: CREATE_DETAIL_BY_TYPE[normalizedDraft.type]',
  "openActionCreator(null, normalizedDraft);",
].forEach((snippet) =>
  requireInSource(
    failures,
    planPanoramaCreateActionsSource,
    snippet,
    `PlanPanorama create actions must route thought drafts into native create details: ${snippet}`,
  ),
);

[
  "createDraft",
  "initialTitle={createDraft?.title || null}",
  "initialContent={createDraft?.content || null}",
  "initialImages={createDraft?.images || null}",
  "await createPlantLink(sourceThoughtIdText, \"thought\", String(created.id), type);",
].forEach((snippet) =>
  requireInSource(
    failures,
    schedulePlanDetailSource,
    snippet,
    `SchedulePlanDetail must create copied plans and plant links only after confirmation: ${snippet}`,
  ),
);

[
  "images = null,",
  "end_time, images, root_thought_id",
  "startTime, endTime, images, rootThoughtId",
  "end_time: endTime, images, root_thought_id: rootThoughtId",
].forEach((snippet) =>
  requireInSource(
    failures,
    planCrudSource,
    snippet,
    `Plan creation copy contract missing snippet: ${snippet}`,
  ),
);

[
  "DELETE FROM thoughts",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    planTreeSource,
    snippet,
    `Plan deletion must not delete source thoughts copied into created plans: ${snippet}`,
  ),
);

[
  "if (!sourceId) return;",
  'import { extractMentionTitles } from "./mentionParser";',
  "const mentionNames = extractMentionTitles(content);",
  "for (const name of mentionNames)",
  "link.link_origin === \"mention\"",
  'await deleteLink(sourceId, link.target_id, link.target_type, "mention", sourceType);',
].forEach((snippet) =>
  requireInSource(
    failures,
    graphMentionsSource,
    snippet,
    `Mention sync must clean stale mention links safely: ${snippet}`,
  ),
);

[
  "export const isMentionBoundaryChar =",
  "export const normalizeMentionTitle =",
  "export const extractMentionTitles =",
  'source.startsWith("@[[", index)',
  'source.startsWith("@[", index)',
  "MENTION_BOUNDARY_CHARS",
].forEach((snippet) =>
  requireInSource(
    failures,
    mentionParserSource,
    snippet,
    `Mention parser must support bounded @ double links: ${snippet}`,
  ),
);

[
  "if (!sourceId || !content) return;",
  "content.matchAll(/@([^\\s@]+)/g)",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    graphMentionsSource + thoughtDocumentEditorHtmlSource,
    `Mention sync must not skip cleanup when content becomes empty: ${snippet}`,
  ),
);

exitIfFailures(
  "Markdown editor smoke",
  failures,
  "Markdown editor smoke OK: BioDetail uses one WebView document editor, toolbar commands target the editor bridge, @ searches are debounced, and scroll/keyboard state no longer exits editing.",
);
