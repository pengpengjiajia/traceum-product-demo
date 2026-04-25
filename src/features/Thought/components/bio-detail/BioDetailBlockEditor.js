import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, View } from "react-native";
import { Image } from "expo-image";
import Markdown from "react-native-markdown-display";

import Bounceable from "@shared/components/ui/Bounceable";
import LiveMarkdownEditor, {
  resolveLiveMarkdownEditorStyle,
} from "@engines/thought-template/LiveMarkdownEditor";
import { resolveMarkdownNewlineEdit } from "@engines/thought-template/newlineContinuation";

import styles, { markdownStyles } from "../../screens/BioDetailScreen.styles";

const IMG_REGEX = /!\[([^\]]*)\]\(([^)]+)\)/g;
const BLOCK_SEPARATOR_REGEX = /\n\s*\n+/g;
const HEADING_LINE_REGEX = /^\s{0,3}#{1,3}\s+/;

function normalizeMentions(text) {
  return (text || "").replace(/@([^\s@]+)/g, "[@$1](#mention)");
}

function pushTrimmedTextBlock(blocks, rawText, rawStart) {
  const leading = rawText.match(/^\n+/)?.[0]?.length ?? 0;
  const trailing = rawText.match(/\n+$/)?.[0]?.length ?? 0;
  const endIndex = trailing > 0 ? rawText.length - trailing : rawText.length;
  const trimmed = rawText.slice(leading, endIndex);

  if (!trimmed.trim()) return;

  blocks.push({
    type: "text",
    text: trimmed,
    start: rawStart + leading,
    end: rawStart + rawText.length - trailing,
  });
}

function splitTextIntoBlocks(text, offset) {
  const blocks = [];
  const pushSegment = (segmentText, segmentOffset) => {
    const lineChunks = segmentText.match(/[^\n]*\n|[^\n]+$/g) || [];
    let buffer = "";
    let bufferStart = segmentOffset;
    let localCursor = segmentOffset;

    lineChunks.forEach((lineChunk) => {
      const lineText = lineChunk.endsWith("\n") ? lineChunk.slice(0, -1) : lineChunk;

      if (HEADING_LINE_REGEX.test(lineText)) {
        if (buffer) {
          pushTrimmedTextBlock(blocks, buffer, bufferStart);
          buffer = "";
        }

        pushTrimmedTextBlock(blocks, lineChunk, localCursor);
        bufferStart = localCursor + lineChunk.length;
      } else {
        if (!buffer) {
          bufferStart = localCursor;
        }
        buffer += lineChunk;
      }

      localCursor += lineChunk.length;
    });

    if (buffer) {
      pushTrimmedTextBlock(blocks, buffer, bufferStart);
    }
  };

  let cursor = 0;
  let match;

  while ((match = BLOCK_SEPARATOR_REGEX.exec(text)) !== null) {
    pushSegment(text.slice(cursor, match.index), offset + cursor);
    cursor = match.index + match[0].length;
  }

  pushSegment(text.slice(cursor), offset + cursor);
  return blocks;
}

function parseBlocks(content) {
  if (!content) return [];

  const blocks = [];
  let lastIndex = 0;
  const regex = new RegExp(IMG_REGEX.source, "g");
  let match;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      blocks.push(
        ...splitTextIntoBlocks(content.slice(lastIndex, match.index), lastIndex),
      );
    }

    blocks.push({
      type: "image",
      uri: match[2],
      alt: match[1],
      raw: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    blocks.push(...splitTextIntoBlocks(content.slice(lastIndex), lastIndex));
  }

  return blocks;
}

function mapGlobalToLocalSelection(selection, rangeStart, maxLength) {
  return {
    start: Math.max(0, Math.min(selection.start - rangeStart, maxLength)),
    end: Math.max(0, Math.min(selection.end - rangeStart, maxLength)),
  };
}

function resolveActiveEditorStyle(text) {
  return resolveLiveMarkdownEditorStyle(text, true);
}

export default function BioDetailBlockEditor({
  content,
  isEditMode,
  setIsEditMode,
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  placeholder,
  placeholderTextColor,
}) {
  const [activeRange, setActiveRange] = useState(null);
  const [activeEditorKey, setActiveEditorKey] = useState("active_editor_0");
  const activeEditorKeySeqRef = useRef(0);
  const activeMethodsRef = useRef(null);
  const activeSelectionRef = useRef({ start: 0, end: 0 });
  const pendingGlobalSelectionRef = useRef(null);

  const previewBlocks = useMemo(() => parseBlocks(content), [content]);
  const activeText = activeRange
    ? content.slice(activeRange.start, activeRange.end)
    : content || "";
  const activeEditorStyle = useMemo(
    () => resolveActiveEditorStyle(activeText),
    [activeText],
  );

  useEffect(() => {
    if (!isEditMode) {
      setActiveRange(null);
      return;
    }

    if (!content?.trim()) {
      setActiveRange({ start: 0, end: content?.length || 0 });
      return;
    }

    if (!activeRange) return;

    if (activeRange.start > content.length || activeRange.end > content.length) {
      const nextStart = Math.min(activeRange.start, content.length);
      const nextEnd = Math.max(nextStart, Math.min(activeRange.end, content.length));
      setActiveRange({ start: nextStart, end: nextEnd });
    }
  }, [activeRange, content, isEditMode]);

  useEffect(() => {
    if (!methodsRef) return;

    methodsRef.current = {
      selectNode: (node) => activeMethodsRef.current?.selectNode?.(node),
      createNode: (query) => activeMethodsRef.current?.createNode?.(query),
      focus: () => activeMethodsRef.current?.focus?.(),
      setSelection: (selection) => {
        if (!activeRange) {
          activeSelectionRef.current = selection;
          activeMethodsRef.current?.setSelection?.(selection);
          return;
        }

        const localSelection = mapGlobalToLocalSelection(
          selection,
          activeRange.start,
          activeText.length,
        );
        activeSelectionRef.current = localSelection;
        activeMethodsRef.current?.setSelection?.(localSelection);
      },
    };
  }, [activeRange, activeText.length, methodsRef]);

  useEffect(() => {
    if (!activeRange || !pendingGlobalSelectionRef.current || !activeMethodsRef.current) {
      return;
    }

    activeMethodsRef.current.setSelection(
      mapGlobalToLocalSelection(
        pendingGlobalSelectionRef.current,
        activeRange.start,
        activeText.length,
      ),
    );
    activeMethodsRef.current.focus?.();
    pendingGlobalSelectionRef.current = null;
  }, [activeRange, activeText.length]);

  const activateRange = useCallback(
    (range, selection) => {
      activeEditorKeySeqRef.current += 1;
      activeSelectionRef.current = mapGlobalToLocalSelection(
        selection,
        range.start,
        range.end - range.start,
      );
      onMentionStateChange?.(null);
      onSelectionStateChange?.(selection);
      pendingGlobalSelectionRef.current = selection;
      setActiveEditorKey(`active_editor_${activeEditorKeySeqRef.current}`);
      setActiveRange(range);
      setIsEditMode(true);
    },
    [onMentionStateChange, onSelectionStateChange, setIsEditMode],
  );

  const handleActivateBlock = useCallback(
    (block) => {
      if (block.type !== "text") return;

      activateRange(
        { start: block.start, end: block.end },
        { start: block.end, end: block.end },
      );
    },
    [activateRange],
  );

  const handleActiveChange = useCallback(
    (newText) => {
      if (!activeRange) {
        onChangeText?.(newText);
        return;
      }

      const newlineEdit = resolveMarkdownNewlineEdit(
        activeText,
        newText,
        activeSelectionRef.current,
      );
      const resolvedNewText = newlineEdit.text;
      const before = content.slice(0, activeRange.start);
      const after = content.slice(activeRange.end);
      const nextEnd = activeRange.start + resolvedNewText.length;
      const nextSelection = newlineEdit.selection
        ? {
            start: activeRange.start + newlineEdit.selection.start,
            end: activeRange.start + newlineEdit.selection.end,
          }
        : null;

      setActiveRange({ start: activeRange.start, end: nextEnd });
      if (nextSelection) {
        activeSelectionRef.current = newlineEdit.selection;
        pendingGlobalSelectionRef.current = nextSelection;
        onSelectionStateChange?.(nextSelection);
      }
      onChangeText?.(before + resolvedNewText + after);
    },
    [activeRange, activeText, content, onChangeText, onSelectionStateChange],
  );

  const handleActiveSelectionChange = useCallback(
    (localSelection) => {
      activeSelectionRef.current = localSelection;
      if (!activeRange) {
        onSelectionStateChange?.(localSelection);
        return;
      }

      onSelectionStateChange?.({
        start: activeRange.start + localSelection.start,
        end: activeRange.start + localSelection.end,
      });
    },
    [activeRange, onSelectionStateChange],
  );

  const handleDeleteImage = useCallback(
    (block) => {
      Alert.alert("删除图片", "确定从文中删除这张图片？", [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: () => {
            const nextContent = content.slice(0, block.start) + content.slice(block.end);
            onChangeText?.(nextContent.replace(/\n{3,}/g, "\n\n"));
          },
        },
      ]);
    },
    [content, onChangeText],
  );

  const renderActiveEditor = useCallback(
    () => (
      <View key={activeEditorKey} style={styles.editorActiveBlock}>
        <LiveMarkdownEditor
          style={[styles.editorInput, activeEditorStyle]}
          value={activeText}
          onChangeText={handleActiveChange}
          onMentionStateChange={onMentionStateChange}
          onSelectionStateChange={handleActiveSelectionChange}
          methodsRef={activeMethodsRef}
          onPreviewImage={onPreviewImage}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor}
          showStyledPreview={true}
          syntaxVisibility="muted"
          semanticHeadingScale={true}
          autoFocus={true}
        />
      </View>
    ),
    [
      activeEditorStyle,
      activeEditorKey,
      activeText,
      handleActiveChange,
      handleActiveSelectionChange,
      onMentionStateChange,
      onPreviewImage,
      placeholder,
      placeholderTextColor,
    ],
  );

  const renderPreviewBlock = useCallback(
    (block, blockIndex) => {
      if (block.type === "image") {
        return (
          <Bounceable
            key={`img_${block.start}_${blockIndex}`}
            onPress={() => onPreviewImage?.(block.uri)}
            onLongPress={isEditMode ? () => handleDeleteImage(block) : undefined}
            style={styles.editorImageBlock}
          >
            <Image source={block.uri} style={styles.editorImage} contentFit="cover" />
          </Bounceable>
        );
      }

      return (
        <Bounceable
          key={`text_${block.start}_${blockIndex}`}
          onPress={() => handleActivateBlock(block)}
          contentStyle={styles.editorPreviewBlock}
        >
          <Markdown style={markdownStyles}>{normalizeMentions(block.text)}</Markdown>
        </Bounceable>
      );
    },
    [
      handleActivateBlock,
      handleDeleteImage,
      isEditMode,
      onPreviewImage,
    ],
  );

  if (!content?.trim() && !isEditMode) {
    return (
      <Bounceable
        onPress={() => activateRange({ start: 0, end: 0 }, { start: 0, end: 0 })}
        contentStyle={styles.editorEmptyTapArea}
      />
    );
  }

  if (!content?.trim()) {
    return renderActiveEditor();
  }

  if (activeRange) {
    const blocksBeforeActive = previewBlocks.filter(
      (block) => block.end <= activeRange.start,
    );
    const blocksAfterActive = previewBlocks.filter(
      (block) => block.start >= activeRange.end,
    );

    return (
      <View>
        {blocksBeforeActive.map(renderPreviewBlock)}
        {renderActiveEditor()}
        {blocksAfterActive.map(renderPreviewBlock)}
      </View>
    );
  }

  return <View>{previewBlocks.map(renderPreviewBlock)}</View>;
}
