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
  "src/features/Thought/components/bio-detail/MentionAssistPanel.js",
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
const keyboardAccessorySource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.shared.js",
);
const newlineContinuationSource = readSource(
  "src/engines/thought-template/newlineContinuation.js",
);
const useBioEditorSource = readSource(
  "src/engines/thought-template/useBioEditor.js",
);
const graphNodesSource = readSource("src/shared/database/graphNodes.ts");
const graphMentionsSource = readSource("src/shared/database/graphMentions.ts");
const mentionParserSource = readSource("src/shared/database/mentionParser.ts");
const designTokensSource = readSource("src/shared/theme/designTokens.js");

[
  `body: {
    // 长文阅读正文不是普通 UI body；想法详情/模板正文必须保持阅读级尺寸。
    fontSize: FONT.h3,
    lineHeight: 28,
    fontWeight: FONT.regular,`,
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
  "inputRef.current?.setNativeProps?.({ selection: sel });",
  "selectionRef.current = newSel",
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
  'return runEditorCommand("toggleHeading", { level: 2 })',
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
  "commandTargetRef?.current?.blur?.();",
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
  "checkbox-outline",
  "grid-outline",
  "TABLE_MARKDOWN_TEMPLATE",
  'syntax: "- [ ] "',
].forEach((snippet) =>
  requireNotInSource(
    failures,
    markdownToolbarSource,
    snippet,
    `Markdown toolbar must not reintroduce removed shortcut or source-copy mode: ${snippet}`,
  ),
);

[
  "checkbox-outline",
  "grid-outline",
  "TABLE_MARKDOWN_TEMPLATE",
  'syntax: "- [ ] "',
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
  "const MENTION_SEARCH_DEBOUNCE_MS = 120",
  "const mentionSeqRef = useRef(0)",
  "const mentionTimerRef = useRef(null)",
  "clearTimeout(mentionTimerRef.current)",
  "reason === \"selection-unavailable\" || reason === \"layout-jitter\"",
  "activeLinkNode: null",
  "export function rankMentionSuggestions(results, query)",
  "export function findExactMentionMatch(results, query)",
  "export function buildMentionState({",
  "searchNodes(searchText)",
  "const rankedResults = rankMentionSuggestions(results, searchText)",
  "const exactQueryMatch = findExactMentionMatch(rankedResults, searchText)",
  "showSuggestions: true",
  "suppressAccessoryAutoScroll",
  "query: searchText",
  "results: rankedResults",
  "activeLink: exactQueryMatch?.title || null",
  "activeLinkNode: exactQueryMatch || null",
  "searchNodes(title)",
  "showSuggestions: false",
  "activeLink: title",
  "const exactMatch = findExactMentionMatch(rankedResults, title)",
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
].forEach((snippet) =>
  requireNotInSource(
    failures,
    useMentionBridgeSource,
    `Mention bridge must not turn every searched @query into jump state: ${snippet}`,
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
  "function serializeMarkdown()",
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
  "document.activeElement.blur();",
  "if (editor && editor.blur) editor.blur();",
  "function handleImageClick(event)",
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
  "return rankSearchNodes(rows, query);",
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
  'command === "toggleTaskList"',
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
].forEach((snippet) =>
  requireNotInSource(
    failures,
    documentEditorStylesSource,
    snippet,
    `Thought document editor styles must not reintroduce removed task/table shortcuts: ${snippet}`,
  ),
);

[
  "--edit-body-line:",
  "line-height: var(--edit-body-line)",
  "margin: 0 0 14px",
  "h2.active-block::before { content: \"## \"; }",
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
  "<LiveMarkdownEditor",
  "showStyledPreview={false}",
].forEach((snippet) =>
  requireInSource(
    failures,
    dayRecordCardSource,
    snippet,
    `DayRecord must keep the diary editor on one native input surface: ${snippet}`,
  ),
);

[
  "memo, useCallback, useMemo",
  'import MentionAssistPanel from "./MentionAssistPanel";',
  'import useEditorAccessoryStack from "./useEditorAccessoryStack";',
  "const tagAttribute = useMemo(",
  "const handleSelectionUpdate = useCallback(",
  "onSelectionUpdate={handleSelectionUpdate}",
  "showMentionAssistPanel,",
  "mentionAssistOverlayStyle,",
  "onRequestDeleteInlineImage,",
  "handleMentionPanelLayout,",
  "handleMarkdownToolbarLayout,",
  "useEditorAccessoryStack({",
  "onScroll={handleDocumentScroll}",
  'contentInsetAdjustmentBehavior="never"',
  "automaticallyAdjustContentInsets={false}",
  'keyboardDismissMode="none"',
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
  'Alert.alert("删除图片"',
  "const dismissEditorKeyboardForModal = useCallback(",
  "methodsRef.current?.blur?.();",
  "Keyboard.dismiss();",
  "setKeyboardVisible(false);",
  "dismissEditorKeyboardForModal();",
  "const handleRequestDeleteInlineImage = useCallback(",
  "removeInlineImageFromContent(content, inlineImage)",
  "onRequestDeleteInlineImage={handleRequestDeleteInlineImage}",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailScreenSource,
    snippet,
    `BioDetail inline image long-press delete contract missing snippet: ${snippet}`,
  ),
);

[
  "DETAIL_MENTION_ACTION_CLEARANCE = 76",
  "const DETAIL_TOP_BAR_GAP = 18",
  "DETAIL_MENTION_PANEL_GAP = 0",
  "mentionAssistOverlay: {",
  "bottom: 0",
  "position: \"absolute\"",
  "mentionAssistHost: {",
  "mentionAccessoryGap: {",
  "markdownAccessoryHost: {",
  "overflow: \"hidden\"",
  "mentionActionBar: {",
  "minHeight: 52",
  "borderBottomWidth: StyleSheet.hairlineWidth",
].forEach((snippet) =>
  requireInSource(
    failures,
    bioDetailStylesSource,
    snippet,
    `BioDetail mention accessory separation contract missing snippet: ${snippet}`,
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
  "const hasSuggestionRows =",
  "keyboardAccessoryClearance",
  "mentionFallbackClearance",
  "mentionPanelClearance",
  "BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE +",
  "BIO_DETAIL_KEYBOARD_ACCESSORY_CLEARANCE",
  "BIO_DETAIL_MENTION_ACTION_CLEARANCE",
  "BIO_DETAIL_MENTION_PANEL_GAP",
  "BIO_DETAIL_MENTION_SUGGESTIONS_CLEARANCE",
  "const bottomAccessoryClearance =",
  "const mentionAssistOverlayStyle = useMemo(",
  "bottom: keyboardAccessoryClearance",
  "previousBottomAccessoryClearanceRef",
  "scrollRef.current?.scrollTo?.",
  "if (suppressAccessoryAutoScrollRef.current) return;",
  "if (!keyboardVisible || suppressAccessoryAutoScroll || delta <= 0) return undefined;",
  "const isNearDocumentTop = scrollYRef.current <= BIO_DETAIL_DOCUMENT_TOP_CLEARANCE;",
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
  "styles.suggestionsContainer",
  "styles.suggestionsScroll",
  "TYPE_CONFIG[type]",
  "styles.mentionActionBar",
  "styles.mentionActionBtn",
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
  "getPlanById, getStageById, getOrCreateCategoryBoard, getOrCreateUncategorizedBoard",
  "const planRow = await getPlanById(exactMatch.id);",
  "const stageRow = await getStageById(exactMatch.id);",
  "await getOrCreateCategoryBoard(exactMatch.id, exactMatch.title)",
  "name: 'Whiteboard'",
  "onSave: null,\n                        onDelete: null,",
  "const query = mentionState?.query;",
  "setMentionState(null);\n        if (methodsRef.current) methodsRef.current.selectNode(item);",
].forEach((snippet) =>
  requireInSource(
    failures,
    useBioEditorSource,
    snippet,
    `useBioEditor must keep newline, image, and @mention save contracts: ${snippet}`,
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
