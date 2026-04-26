/**
 * LiveMarkdownEditor — Obsidian 风格 Live Preview 编辑器
 *
 * 核心能力：
 * 1. 实时渲染 Markdown 格式（标题、粗体、斜体、删除线、@提及）
 *    → 利用 TextInput 的 styled children 机制，文字按 Markdown 语义着色/缩放
 * 2. 内联图片 Live Preview
 *    → 将 ![alt](uri) 渲染为真实 Image 组件
 * 3. 退化安全
 *    → 无图片时仍使用单个 AutocompleteInput（保留 @提及能力）
 */

import React, { useMemo, useRef, useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions, Alert } from "react-native";
import { Image } from "expo-image";
import AutocompleteInput from "./AutocompleteInput";
import Bounceable from "@shared/components/ui/Bounceable";
import { supportsOverlayTextPreview } from "@shared/platform/platformCapabilities";
import { READING } from "@shared/theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const IMAGE_WIDTH = SCREEN_WIDTH - 40;
const IMAGE_HEIGHT = 200;

const IMG_REGEX = /!\[([^\]]*)\]\(([^)]+)\)/g;
const HEADING_LINE_REGEX = /^(\s{0,3})(#{1,3})\s+(.*)$/;
const MAX_STYLED_PREVIEW_CHARS = 16000;
const MAX_STYLED_PREVIEW_LINES = 260;

function isWithinStyledPreviewBudget(content) {
  if (!content) return true;
  if (content.length > MAX_STYLED_PREVIEW_CHARS) return false;

  let lineCount = 1;
  for (let i = 0; i < content.length; i++) {
    if (content.charCodeAt(i) === 10) {
      lineCount += 1;
      if (lineCount > MAX_STYLED_PREVIEW_LINES) return false;
    }
  }
  return true;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Markdown → 带样式 Text 组件
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 解析单行内联样式（**粗体**、*斜体*、~~删除线~~、@提及）
 */
function parseInline(line, lineKey, syntaxStyle, baseTextStyle = null) {
  const elements = [];
  // 合并匹配：**bold**, *italic*, ~~strikethrough~~, @mention
  const inlineRegex = /(\*\*([^*]+?)\*\*)|(\*([^*\n]+?)\*)|(~~([^~]+?)~~)|(@([^\s@]+))/g;
  let last = 0;
  let match;
  let idx = 0;
  const tokenSyntaxStyle = baseTextStyle ? [baseTextStyle, syntaxStyle] : syntaxStyle;

  while ((match = inlineRegex.exec(line)) !== null) {
    // 匹配前的普通文字
    if (match.index > last) {
      elements.push(line.slice(last, match.index));
    }

    if (match[1]) {
      // **bold**
      elements.push(
        <Text key={`${lineKey}_bopen_${idx}`} style={tokenSyntaxStyle}>
          {"**"}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_b_${idx}`} style={md.bold}>
          {match[2]}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_bclose_${idx}`} style={tokenSyntaxStyle}>
          {"**"}
        </Text>,
      );
    } else if (match[3]) {
      // *italic*
      elements.push(
        <Text key={`${lineKey}_iopen_${idx}`} style={tokenSyntaxStyle}>
          {"*"}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_i_${idx}`} style={md.italic}>
          {match[4]}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_iclose_${idx}`} style={tokenSyntaxStyle}>
          {"*"}
        </Text>,
      );
    } else if (match[5]) {
      // ~~strikethrough~~
      elements.push(
        <Text key={`${lineKey}_sopen_${idx}`} style={tokenSyntaxStyle}>
          {"~~"}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_s_${idx}`} style={md.strikethrough}>
          {match[6]}
        </Text>,
      );
      elements.push(
        <Text key={`${lineKey}_sclose_${idx}`} style={tokenSyntaxStyle}>
          {"~~"}
        </Text>,
      );
    } else if (match[7]) {
      // @mention
      elements.push(
        <Text key={`${lineKey}_m${idx}`} style={md.mention}>
          {match[7]}
        </Text>,
      );
    }

    last = match.index + match[0].length;
    idx++;
  }

  // 剩余文字
  if (last < line.length) {
    elements.push(line.slice(last));
  }

  return elements.length > 0 ? elements : [line];
}

/**
 * 将整段 content 解析为 styled <Text> children
 * 供 TextInput 渲染（Obsidian 风格 live preview）
 */
function getLineTypography(line, semanticHeadingScale = false) {
  if (!semanticHeadingScale) {
    return md.paragraph;
  }

  const headingMatch = (line || "").match(HEADING_LINE_REGEX);

  if (!headingMatch) {
    return md.paragraph;
  }

  if (headingMatch[2] === "###") {
    return md.h3;
  }

  if (headingMatch[2] === "##") {
    return md.h2;
  }

  if (headingMatch[2] === "#") {
    return md.h1;
  }

  return md.paragraph;
}

export function resolveLiveMarkdownEditorStyle(
  text,
  semanticHeadingScale = false,
) {
  const lineStyle = getLineTypography(text || "", semanticHeadingScale);
  return StyleSheet.flatten(lineStyle);
}

function markdownToStyledChildren(
  content,
  syntaxVisibility = "hidden",
  semanticHeadingScale = false,
) {
  if (!content) return null;

  const lines = content.split("\n");
  const result = [];
  const syntaxStyle =
    syntaxVisibility === "muted" ? md.syntaxMuted : md.syntaxHidden;

  lines.forEach((line, i) => {
    const isLast = i === lines.length - 1;
    const suffix = isLast ? "" : "\n";
    const key = `L${i}`;

    // ── 标题检测 ──
    const headingMatch = line.match(HEADING_LINE_REGEX);

    if (headingMatch) {
      const headingStyle = getLineTypography(line, semanticHeadingScale);
      const headingSyntaxStyle = [headingStyle, syntaxStyle];
      const headingMarker = `${headingMatch[1]}${headingMatch[2]} `;
      result.push(
        <Text key={key} style={headingStyle}>
          <Text style={headingSyntaxStyle}>{headingMarker}</Text>
          {parseInline(headingMatch[3], key, syntaxStyle, headingStyle)}
          {suffix}
        </Text>,
      );
    } else if (line.startsWith("> ")) {
      // 引用
      result.push(
        <Text key={key} style={md.paragraph}>
          <Text
            style={[
              md.blockquote,
              syntaxVisibility === "muted" ? syntaxStyle : md.quoteMarker,
            ]}
          >
            {syntaxVisibility === "muted" ? "> " : "│ "}
          </Text>
          <Text style={md.blockquote}>
            {parseInline(line.slice(2), key, syntaxStyle, md.blockquote)}
          </Text>
          {suffix}
        </Text>,
      );
    } else if (/^[-*] /.test(line)) {
      // 无序列表
      const marker = line.slice(0, 2);
      const itemText = line.replace(/^[-*] /, "");
      result.push(
        <Text key={key} style={md.paragraph}>
          <Text
            style={[
              md.listItem,
              syntaxVisibility === "muted" ? syntaxStyle : md.listMarker,
            ]}
          >
            {syntaxVisibility === "muted" ? marker : "• "}
          </Text>
          <Text style={md.listItem}>
            {parseInline(itemText, key, syntaxStyle, md.listItem)}
          </Text>
          {suffix}
        </Text>,
      );
    } else if (/^\d+\. /.test(line)) {
      // 有序列表
      const match = line.match(/^(\d+)\. (.*)$/);
      const orderLabel = match?.[1] ? `${match[1]}. ` : "";
      const itemText = match?.[2] ?? line;
      result.push(
        <Text key={key} style={md.paragraph}>
          <Text
            style={[
              md.listItem,
              syntaxVisibility === "muted" ? syntaxStyle : md.listMarker,
            ]}
          >
            {orderLabel}
          </Text>
          <Text style={md.listItem}>
            {parseInline(itemText, key, syntaxStyle, md.listItem)}
          </Text>
          {suffix}
        </Text>,
      );
    } else {
      // 普通段落 — 仍解析内联样式
      result.push(
        <Text key={key} style={md.paragraph}>
          {parseInline(line, key, syntaxStyle, md.paragraph)}
          {suffix}
        </Text>,
      );
    }
  });

  return result;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 图片分割 helpers
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function splitContent(content) {
  if (!content) return [{ type: "text", value: "", globalStart: 0, globalEnd: 0 }];

  const segments = [];
  let lastIndex = 0;
  const regex = new RegExp(IMG_REGEX.source, "g");
  let match;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: content.slice(lastIndex, match.index),
        globalStart: lastIndex,
        globalEnd: match.index,
      });
    }
    segments.push({
      type: "image",
      uri: match[2],
      alt: match[1],
      raw: match[0],
      globalStart: match.index,
      globalEnd: match.index + match[0].length,
    });
    lastIndex = match.index + match[0].length;
  }

  segments.push({
    type: "text",
    value: content.slice(lastIndex),
    globalStart: lastIndex,
    globalEnd: content.length,
  });

  return segments;
}

function splitTextSegmentIntoLineBlocks(seg) {
  const lines = String(seg.value ?? "").split("\n");
  let cursor = seg.globalStart;

  return lines.map((line, lineIdx) => {
    const globalStart = cursor;
    const globalEnd = cursor + line.length;
    cursor = globalEnd + (lineIdx < lines.length - 1 ? 1 : 0);

    return {
      type: "text",
      value: line,
      globalStart,
      globalEnd,
    };
  });
}

function buildEditorBlocks(content) {
  const segments = splitContent(content || "");
  const blocks = [];

  segments.forEach((seg) => {
    if (seg.type === "image") {
      blocks.push(seg);
      return;
    }

    blocks.push(...splitTextSegmentIntoLineBlocks(seg));
  });

  return blocks.length > 0
    ? blocks
    : [{ type: "text", value: "", globalStart: 0, globalEnd: 0 }];
}

function findTextBlockIndexForSelection(blocks, selectionStart) {
  const index = blocks.findIndex(
    (block) =>
      block.type === "text" &&
      selectionStart >= block.globalStart &&
      selectionStart <= block.globalEnd,
  );

  if (index >= 0) return index;

  for (let i = blocks.length - 1; i >= 0; i--) {
    if (blocks[i].type === "text") return i;
  }

  return -1;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 主组件
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const LiveMarkdownEditor = ({
  value = "",
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef: externalMethodsRef,
  onPreviewImage,
  style,
  placeholder,
  placeholderTextColor,
  autoFocus,
  showStyledPreview = true,
  syntaxVisibility = "hidden",
  semanticHeadingScale = false,
  onFocus,
  onBlur,
  ...props
}) => {
  // ★ 所有 hooks 在最顶层无条件调用 ★
  const withinStyledPreviewBudget = useMemo(
    () => isWithinStyledPreviewBudget(value),
    [value],
  );
  const blocks = useMemo(() => buildEditorBlocks(value), [value]);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [activeBlockIdx, setActiveBlockIdx] = useState(null);
  const blockMethodsRefs = useRef({});
  // 安卓输入法在合成态下会把 TextInput 文字额外绘制一次；
  // 引擎层必须先关闭 overlay styled preview，再把 plain input 交给底层输入组件。
  const effectiveShowStyledPreview =
    showStyledPreview && supportsOverlayTextPreview && withinStyledPreviewBudget;

  const handleTextBlockChange = useCallback(
    (block, newText) => {
      if (!block || block.type !== "text") return;
      const before = value.substring(0, block.globalStart);
      const after = value.substring(block.globalEnd);
      onChangeText?.(before + newText + after);
    },
    [value, onChangeText],
  );

  const handleDeleteImage = useCallback(
    (block) => {
      if (!block || block.type !== "image") return;
      Alert.alert("删除图片", "确定从文中删除这张图片？", [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: () => {
            const before = value.substring(0, block.globalStart);
            const after = value.substring(block.globalEnd);
            const cleaned = (before + after).replace(/\n{3,}/g, "\n\n");
            onChangeText?.(cleaned);
          },
        },
      ]);
    },
    [value, onChangeText],
  );

  const handleTextBlockSelChange = useCallback(
    (block, localSel) => {
      if (!block || block.type !== "text") return;
      const gStart = block.globalStart + localSel.start;
      const gEnd = block.globalStart + localSel.end;
      onSelectionStateChange?.({ start: gStart, end: gEnd });
    },
    [onSelectionStateChange],
  );

  useEffect(() => {
    if (!externalMethodsRef) return;
    externalMethodsRef.current = {
      selectNode: (node) => blockMethodsRefs.current[focusedIdx]?.selectNode?.(node),
      createNode: (q) => blockMethodsRefs.current[focusedIdx]?.createNode?.(q),
      setSelection: (sel) => {
        const blockIdx = findTextBlockIndexForSelection(blocks, sel.start);
        const block = blocks[blockIdx];
        if (!block) return;

        const localStart = Math.max(
          0,
          Math.min(sel.start - block.globalStart, block.value.length),
        );
        const localEnd = Math.max(
          0,
          Math.min(sel.end - block.globalStart, block.value.length),
        );
        blockMethodsRefs.current[blockIdx]?.setSelection?.({
          start: localStart,
          end: localEnd,
        });
        setFocusedIdx(blockIdx);
        setActiveBlockIdx(blockIdx);
      },
      focus: () => {
        const blockIdx = blocks[focusedIdx]?.type === "text"
          ? focusedIdx
          : findTextBlockIndexForSelection(blocks, 0);
        if (blockIdx >= 0) {
          blockMethodsRefs.current[blockIdx]?.focus?.();
        }
      },
    };
  }, [blocks, externalMethodsRef, focusedIdx]);

  const getMethodsRef = useCallback((idx) => {
    if (!blockMethodsRefs.current[idx]) {
      blockMethodsRefs.current[idx] = {};
    }
    return { current: blockMethodsRefs.current[idx] };
  }, []);

  const firstTextIdx = blocks.findIndex((s) => s.type === "text");

  return (
    <View style={[s.container, style]}>
      {blocks.map((block, idx) => {
        if (block.type === "image") {
          return (
            <Bounceable
              key={`img_${idx}`}
              onPress={() =>
                onPreviewImage?.(block.uri, {
                  kind: "inline",
                  raw: block.raw,
                  globalStart: block.globalStart,
                  globalEnd: block.globalEnd,
                })
              }
              onLongPress={() => handleDeleteImage(block)}
              style={s.imageWrap}
            >
              <Image source={block.uri} style={s.image} contentFit="contain" />
            </Bounceable>
          );
        }

        const isFirst = idx === firstTextIdx;
        const mRef = getMethodsRef(idx);
        const lineStyle = resolveLiveMarkdownEditorStyle(
          block.value,
          semanticHeadingScale,
        );
        const blockInputStyle = [
          s.textInput,
          { minHeight: lineStyle.lineHeight || BASE_LINE_HEIGHT },
          lineStyle,
        ];
        const blockSyntaxVisibility =
          activeBlockIdx === idx ? syntaxVisibility : "hidden";
        const segStyled = effectiveShowStyledPreview
          ? markdownToStyledChildren(
              block.value,
              blockSyntaxVisibility,
              semanticHeadingScale,
            )
          : undefined;

        return (
          <AutocompleteInput
            key={`text_${idx}`}
            style={blockInputStyle}
            value={block.value}
            onChangeText={(newText) => handleTextBlockChange(block, newText)}
            onMentionStateChange={onMentionStateChange}
            onSelectionStateChange={(localSel) =>
              handleTextBlockSelChange(block, localSel)
            }
            methodsRef={mRef}
            placeholder={isFirst ? placeholder : undefined}
            placeholderTextColor={placeholderTextColor}
            autoFocus={isFirst && autoFocus}
            multiline
            scrollEnabled={false}
            textAlignVertical="top"
            {...props}
            onFocus={(event) => {
              setFocusedIdx(idx);
              setActiveBlockIdx(idx);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setActiveBlockIdx((currentIdx) =>
                currentIdx === idx ? null : currentIdx,
              );
              onBlur?.(event);
            }}
            styledChildren={segStyled}
          />
        );
      })}
    </View>
  );
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 样式
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LiveMarkdownEditor 的行级 block 让真实 TextInput 与预览文字共享同一套行级度量。
// BioDetail 因此可以开启标题语义缩放，同时只在当前编辑 block 弱显示源码标记。
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const BASE_FONT_SIZE = READING.body.fontSize;
const BASE_LINE_HEIGHT = READING.body.lineHeight;

const md = StyleSheet.create({
  h1: {
    fontSize: READING.title.fontSize,
    lineHeight: READING.title.lineHeight,
    fontWeight: READING.title.fontWeight,
    color: READING.title.color,
    letterSpacing: READING.title.letterSpacing,
  },
  h2: {
    fontSize: READING.lead.fontSize,
    lineHeight: READING.lead.lineHeight,
    fontWeight: READING.lead.fontWeight,
    color: READING.lead.color,
    letterSpacing: READING.lead.letterSpacing,
  },
  h3: {
    fontSize: READING.signature.fontSize,
    lineHeight: READING.signature.lineHeight,
    fontWeight: READING.signature.fontWeight,
    color: READING.signature.color,
    letterSpacing: READING.signature.letterSpacing,
  },
  paragraph: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: READING.body.color,
  },
  bold: {
    fontWeight: "600",
    color: "#1C1C1E",
  },
  syntaxHidden: {
    color: "transparent",
  },
  syntaxMuted: {
    color: "rgba(60,60,67,0.32)",
  },
  italic: {
    fontStyle: "italic",
  },
  strikethrough: {
    textDecorationLine: "line-through",
    color: "#999",
  },
  mention: {
    color: READING.linkColor,
    fontWeight: "500",
  },
  blockquote: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: "#6B7280",
    fontStyle: "italic",
  },
  quoteMarker: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: "rgba(60,60,67,0.28)",
  },
  listMarker: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: "rgba(60,60,67,0.38)",
  },
  listItem: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: READING.body.color,
  },
});

const s = StyleSheet.create({
  container: {},
  textInput: {
    fontSize: BASE_FONT_SIZE,
    lineHeight: BASE_LINE_HEIGHT,
    color: READING.body.color,
    minHeight: 20,
  },
  imageWrap: {
    marginVertical: 6,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#F4F5F9",
    alignSelf: "center",
  },
  image: {
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    borderRadius: 20,
  },
});

export default LiveMarkdownEditor;
