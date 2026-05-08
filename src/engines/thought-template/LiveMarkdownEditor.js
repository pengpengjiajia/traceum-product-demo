/**
 * LiveMarkdownEditor — 连续 Markdown 源码输入器
 *
 * 核心能力：
 * 1. 连续 Markdown 源码编辑
 *    → 文本保持一个原生输入面，优先保证光标、选区、回车、复制稳定
 * 2. 内联图片 Live Preview
 *    → 将 ![alt](uri) 渲染为真实 Image 组件
 * 3. 可选 styled preview
 *    → 仅在调用方开启且平台/性能预算允许时使用；BioDetail 默认关闭
 */

import React, { useMemo, useRef, useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions, Alert } from "react-native";
import { Image } from "expo-image";
import AutocompleteInput from "./AutocompleteInput";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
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
function parseInline(
  line,
  lineKey,
  syntaxStyle,
  baseTextStyle = null,
  syntaxVisibility = "hidden",
) {
  const elements = [];
  const shouldOmitSyntax = syntaxVisibility === "none";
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
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_bopen_${idx}`} style={tokenSyntaxStyle}>
            {"**"}
          </Text>,
        );
      }
      elements.push(
        <Text key={`${lineKey}_b_${idx}`} style={md.bold}>
          {match[2]}
        </Text>,
      );
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_bclose_${idx}`} style={tokenSyntaxStyle}>
            {"**"}
          </Text>,
        );
      }
    } else if (match[3]) {
      // *italic*
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_iopen_${idx}`} style={tokenSyntaxStyle}>
            {"*"}
          </Text>,
        );
      }
      elements.push(
        <Text key={`${lineKey}_i_${idx}`} style={md.italic}>
          {match[4]}
        </Text>,
      );
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_iclose_${idx}`} style={tokenSyntaxStyle}>
            {"*"}
          </Text>,
        );
      }
    } else if (match[5]) {
      // ~~strikethrough~~
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_sopen_${idx}`} style={tokenSyntaxStyle}>
            {"~~"}
          </Text>,
        );
      }
      elements.push(
        <Text key={`${lineKey}_s_${idx}`} style={md.strikethrough}>
          {match[6]}
        </Text>,
      );
      if (!shouldOmitSyntax) {
        elements.push(
          <Text key={`${lineKey}_sclose_${idx}`} style={tokenSyntaxStyle}>
            {"~~"}
          </Text>,
        );
      }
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

export function markdownToStyledChildren(
  content,
  syntaxVisibility = "hidden",
  semanticHeadingScale = false,
) {
  if (!content) return null;

  const lines = content.split("\n");
  const result = [];
  const syntaxStyle =
    syntaxVisibility === "muted" ? md.syntaxMuted : md.syntaxHidden;
  const shouldOmitSyntax = syntaxVisibility === "none";

  lines.forEach((line, i) => {
    const isLast = i === lines.length - 1;
    const suffix = isLast ? "" : "\n";
    const key = `L${i}`;

    // ── 标题检测 ──
    const headingMatch = line.match(HEADING_LINE_REGEX);

    if (headingMatch) {
      const headingStyle = getLineTypography(line, semanticHeadingScale);
      const headingSyntaxStyle = [headingStyle, syntaxStyle];
      const headingMarker = shouldOmitSyntax ? "" : `${headingMatch[1]}${headingMatch[2]} `;
      result.push(
        <Text key={key} style={headingStyle}>
          {headingMarker ? <Text style={headingSyntaxStyle}>{headingMarker}</Text> : null}
          {parseInline(
            headingMatch[3],
            key,
            syntaxStyle,
            headingStyle,
            syntaxVisibility,
          )}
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
            {parseInline(
              line.slice(2),
              key,
              syntaxStyle,
              md.blockquote,
              syntaxVisibility,
            )}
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
            {parseInline(itemText, key, syntaxStyle, md.listItem, syntaxVisibility)}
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
            {parseInline(itemText, key, syntaxStyle, md.listItem, syntaxVisibility)}
          </Text>
          {suffix}
        </Text>,
      );
    } else {
      // 普通段落 — 仍解析内联样式
      result.push(
        <Text key={key} style={md.paragraph}>
          {parseInline(line, key, syntaxStyle, md.paragraph, syntaxVisibility)}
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
  const { t } = useLanguage();
  const hasInlineImages = useMemo(
    () => /!\[([^\]]*)\]\(([^)]+)\)/.test(value),
    [value],
  );
  const withinStyledPreviewBudget = useMemo(
    () => isWithinStyledPreviewBudget(value),
    [value],
  );
  const shouldSplitInlineImages = hasInlineImages && withinStyledPreviewBudget;
  const segments = useMemo(
    () => (shouldSplitInlineImages ? splitContent(value) : []),
    [shouldSplitInlineImages, value],
  );
  const [focusedIdx, setFocusedIdx] = useState(0);
  const segMethodsRefs = useRef({});
  // 安卓输入法在合成态下会把 TextInput 文字额外绘制一次；
  // 引擎层必须先关闭 overlay styled preview，再把 plain input 交给底层输入组件。
  const effectiveShowStyledPreview =
    showStyledPreview && supportsOverlayTextPreview && withinStyledPreviewBudget;

  const styledContent = useMemo(
    () => {
      if (!effectiveShowStyledPreview || shouldSplitInlineImages) return null;
      return markdownToStyledChildren(
        value,
        syntaxVisibility,
        semanticHeadingScale,
      );
    },
    [
      effectiveShowStyledPreview,
      semanticHeadingScale,
      shouldSplitInlineImages,
      syntaxVisibility,
      value,
    ],
  );

  const handleSegmentChange = useCallback(
    (segIdx, newText) => {
      const seg = segments[segIdx];
      if (!seg || seg.type !== "text") return;
      const before = value.substring(0, seg.globalStart);
      const after = value.substring(seg.globalEnd);
      onChangeText?.(before + newText + after);
    },
    [onChangeText, segments, value],
  );

  const handleDeleteImage = useCallback(
    (segIdx) => {
      const seg = segments[segIdx];
      if (!seg || seg.type !== "image") return;
      Alert.alert(
        t("thoughts.editor.deleteImageTitle", "删除图片"),
        t("thoughts.editor.deleteImageMessage", "确定删除这张图片？"),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("common.delete", "删除"),
            style: "destructive",
            onPress: () => {
              const before = value.substring(0, seg.globalStart);
              const after = value.substring(seg.globalEnd);
              const cleaned = (before + after).replace(/\n{3,}/g, "\n\n");
              onChangeText?.(cleaned);
            },
          },
        ],
      );
    },
    [onChangeText, segments, t, value],
  );

  const handleSegSelChange = useCallback(
    (segIdx, localSel) => {
      const seg = segments[segIdx];
      if (!seg || seg.type !== "text") return;
      const gStart = seg.globalStart + localSel.start;
      const gEnd = seg.globalStart + localSel.end;
      onSelectionStateChange?.({ start: gStart, end: gEnd });
    },
    [onSelectionStateChange, segments],
  );

  useEffect(() => {
    if (!externalMethodsRef) return;
    externalMethodsRef.current = {
      selectNode: (node) =>
        segMethodsRefs.current[focusedIdx]?.current?.selectNode?.(node),
      createNode: (q) =>
        segMethodsRefs.current[focusedIdx]?.current?.createNode?.(q),
      setSelection: (sel) => {
        for (let i = 0; i < segments.length; i++) {
          const seg = segments[i];
          if (
            seg.type === "text" &&
            sel.start >= seg.globalStart &&
            sel.start <= seg.globalEnd
          ) {
            const localStart = Math.max(
              0,
              Math.min(sel.start - seg.globalStart, seg.value.length),
            );
            const localEnd = Math.max(
              0,
              Math.min(sel.end - seg.globalStart, seg.value.length),
            );

            segMethodsRefs.current[i]?.current?.setSelection?.({
              start: localStart,
              end: localEnd,
            });
            setFocusedIdx(i);
            return;
          }
        }
      },
      focus: () => {
        segMethodsRefs.current[focusedIdx]?.current?.focus?.();
      },
      blur: () => {
        segMethodsRefs.current[focusedIdx]?.current?.blur?.();
      },
      applyMarkdownCommand: (command, payload) =>
        segMethodsRefs.current[focusedIdx]?.current?.applyMarkdownCommand?.(
          command,
          payload,
        ),
    };
  }, [externalMethodsRef, focusedIdx, segments]);

  const getMethodsRef = useCallback((idx) => {
    if (!segMethodsRefs.current[idx]) {
      segMethodsRefs.current[idx] = { current: null };
    }
    return segMethodsRefs.current[idx];
  }, []);

  if (!shouldSplitInlineImages) {
    return (
      <AutocompleteInput
        style={style}
        multiline
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor}
        value={value}
        onChangeText={onChangeText}
        textAlignVertical="top"
        onMentionStateChange={onMentionStateChange}
        onSelectionStateChange={onSelectionStateChange}
        methodsRef={externalMethodsRef}
        scrollEnabled={false}
        autoFocus={autoFocus}
        onFocus={onFocus}
        onBlur={onBlur}
        styledChildren={effectiveShowStyledPreview ? styledContent : undefined}
        {...props}
      />
    );
  }

  const firstTextIdx = segments.findIndex((seg) => seg.type === "text");

  return (
    <View style={[s.container, style]}>
      {segments.map((seg, idx) => {
        if (seg.type === "image") {
          return (
            <Bounceable
              key={`img_${idx}`}
              onPress={() =>
                onPreviewImage?.(seg.uri, {
                  kind: "inline",
                  raw: seg.raw,
                  globalStart: seg.globalStart,
                  globalEnd: seg.globalEnd,
                })
              }
              onLongPress={() => handleDeleteImage(idx)}
              style={s.imageWrap}
            >
              <Image source={seg.uri} style={s.image} contentFit="contain" />
            </Bounceable>
          );
        }

        const isFirst = idx === firstTextIdx;
        const mRef = getMethodsRef(idx);
        const segStyled = effectiveShowStyledPreview
          ? markdownToStyledChildren(
              seg.value,
              syntaxVisibility,
              semanticHeadingScale,
            )
          : undefined;

        return (
          <AutocompleteInput
            key={`text_${idx}`}
            style={s.textInput}
            value={seg.value}
            onChangeText={(newText) => handleSegmentChange(idx, newText)}
            onMentionStateChange={onMentionStateChange}
            onSelectionStateChange={(localSel) =>
              handleSegSelChange(idx, localSel)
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
              onFocus?.(event);
            }}
            onBlur={onBlur}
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
// 编辑态以原生连续输入为第一优先级；标题等富文本外观不得牺牲光标准确性。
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
    fontWeight: READING.body.fontWeight,
    color: READING.body.color,
    letterSpacing: READING.body.letterSpacing,
    minHeight: 20,
    paddingVertical: 0,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    includeFontPadding: false,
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
