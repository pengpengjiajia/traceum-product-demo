/**
 * AutocompleteInput - 带有 @提及 功能的智能输入组件
 *
 * 功能特性：
 * 1. @提及触发 - 输入 @ 后开始搜索建议
 * 2. 分类建议 - 按想法/实体/目标/项目/行动分类显示
 * 3. Smart Backspace - 删除 @链接 时整体删除
 * 4. 光标检测 - 光标在 @链接 内时触发跳转选项
 * 5. 可选 styledChildren - 由上层决定是否提供富文本预览
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { TextInput, View, Text, StyleSheet } from "react-native";
import { getOrCreateNode } from "@shared/database";
import { supportsOverlayTextPreview } from "@shared/platform/platformCapabilities";
import {
  MENTION_SEARCH_DEBOUNCE_MS,
  groupMentionSuggestions,
  searchMentionCandidates,
} from "./useMentionBridge";

// ==================== 类型配置 ====================
// 定义各实体类型的图标、标签和颜色
const TYPE_CONFIG = {
  thought: {
    icon: "bulb-outline",
    label: "想法",
    labelKey: "domain.nodeTypes.thought",
    color: "#3C3C43",
  },
  item: {
    icon: "cube-outline",
    label: "实体",
    labelKey: "domain.nodeTypes.entity",
    color: "#3C3C43",
  },
  goal: {
    icon: "flag-outline",
    label: "长期目标",
    labelKey: "domain.planTypes.goal",
    color: "#3C3C43",
  },
  project: {
    icon: "folder-outline",
    label: "项目",
    labelKey: "domain.planTypes.project",
    color: "#3C3C43",
  },
  habit: {
    icon: "flash-outline",
    label: "行动",
    labelKey: "domain.planTypes.habit",
    color: "#3C3C43",
  },
  stage: {
    icon: "git-branch-outline",
    label: "阶段",
    labelKey: "domain.nodeTypes.stage",
    color: "#8E8E93",
  },
  category: {
    icon: "albums-outline",
    label: "分类",
    labelKey: "domain.nodeTypes.category",
    color: "#8E8E93",
  },
};

// ==================== 默认空状态 ====================
const EMPTY_MENTION_STATE = {
  showSuggestions: false,
  query: "",
  suggestions: [],
  groupedSuggestions: {},
  activeLink: null,
};

function extractPreviewContainerStyle(style) {
  const flat = StyleSheet.flatten(style) || {};
  return {
    width: flat.width,
    minHeight: flat.minHeight,
    maxWidth: flat.maxWidth,
    alignSelf: flat.alignSelf,
    flex: flat.flex,
    flexGrow: flat.flexGrow,
    flexShrink: flat.flexShrink,
    flexBasis: flat.flexBasis,
    marginTop: flat.marginTop,
    marginRight: flat.marginRight,
    marginBottom: flat.marginBottom,
    marginLeft: flat.marginLeft,
    marginVertical: flat.marginVertical,
    marginHorizontal: flat.marginHorizontal,
  };
}

const commandSyntaxMap = {
  toggleBold: { type: "wrap", syntax: "**" },
  toggleItalic: { type: "wrap", syntax: "*" },
  toggleStrike: { type: "wrap", syntax: "~~" },
  toggleCode: { type: "wrap", syntax: "`" },
  toggleQuote: { type: "prefix", syntax: "> " },
  insertDivider: { type: "insert", syntax: "\n---\n" },
};

const getLineBounds = (text, cursor) => {
  const lineStart = text.lastIndexOf("\n", Math.max(0, cursor - 1)) + 1;
  const nextLineBreak = text.indexOf("\n", lineStart);
  const lineEnd = nextLineBreak === -1 ? text.length : nextLineBreak;
  return {
    lineStart,
    lineEnd,
    currentLine: text.substring(lineStart, lineEnd),
  };
};

// ==================== 主组件 ====================
const AutocompleteInput = ({
  value = "", // 当前文本值
  onChangeText, // 文本变化回调
  onLinkCreated, // 链接创建回调
  style, // 自定义样式
  placeholder, // 占位符文本
  placeholderTextColor, // 占位符颜色
  autoFocus, // 自动聚焦
  onMentionStateChange, // @提及状态变化回调
  onSelectionStateChange, // 光标位置变化回调（给 MarkdownToolbar 用）
  methodsRef, // 暴露方法的 ref
  ignoreTitle, // 忽略的标题（避免链接自己）
  ...props
}) => {
  // ==================== 状态管理 ====================
  const [query, setQuery] = useState("");
  const [, setShowSuggestions] = useState(false);
  const [, setSuggestions] = useState([]);
  const [activeLink, setActiveLink] = useState(null);

  // Ref 用于追踪最新值，避免闭包过期问题
  const callbackRef = useRef(onMentionStateChange);
  const selectionRef = useRef({ start: 0, end: 0 });
  const valueRef = useRef(value);
  const skipNextCheckRef = useRef(false); // 用于跳过 Smart Backspace 后的检查
  const lastMentionRef = useRef(null); // 保存最后一次有效的 @mention 上下文
  const mentionSearchSeqRef = useRef(0);
  const mentionSearchTimerRef = useRef(null);

  // 更新 ref
  callbackRef.current = onMentionStateChange;
  valueRef.current = value;

  // ==================== 工具函数 ====================

  /**
   * 通知父组件状态变化
   * 使用 try-catch 防止回调错误影响主流程
   */
  const notifyParent = useCallback((newState) => {
    try {
      if (callbackRef.current) {
        callbackRef.current(newState);
      }
    } catch (error) {
      console.warn("[AutocompleteInput] notifyParent error:", error);
    }
  }, []);

  /**
   * 在光标位置查找正在输入的 @mention
   * @param {string} text - 当前文本
   * @param {number} cursorPos - 光标位置
   * @returns {Object|null} - { query, atIndex } 或 null
   */
  const findMentionAtCursor = useCallback((text, cursorPos) => {
    // 边界检查
    if (!text || typeof text !== "string" || cursorPos <= 0) return null;
    if (cursorPos > text.length) cursorPos = text.length;

    // 从光标位置向前查找 @
    const textBeforeCursor = text.substring(0, cursorPos);
    const atIndex = textBeforeCursor.lastIndexOf("@");

    if (atIndex === -1) return null;

    // 获取 @ 后到光标位置的内容
    const queryText = textBeforeCursor.substring(atIndex + 1);

    // 如果包含空格、换行或其他 @，说明不是正在输入的 mention
    if (queryText.includes(" ") || queryText.includes("\n") || queryText.includes("@")) {
      return null;
    }

    // 检查光标后面是否紧跟着非空格字符（说明在已完成的 @tag 中间编辑）
    const charAfterCursor = text[cursorPos];
    if (charAfterCursor && charAfterCursor !== " " && charAfterCursor !== "\n") {
      return null;
    }

    return { query: queryText, atIndex };
  }, []);

  useEffect(
    () => () => {
      mentionSearchSeqRef.current += 1;
      if (mentionSearchTimerRef.current) {
        clearTimeout(mentionSearchTimerRef.current);
      }
    },
    [],
  );

  // ==================== 核心处理函数 ====================

  /**
   * 处理文本变化
   * 1. Smart Backspace - 删除 @链接 时整体删除
   * 2. @提及检测 - 触发搜索建议
   */
  const handleTextChange = useCallback(
    (text) => {
      try {
        const cursorPos = selectionRef.current.start;
        const currentValue = valueRef.current || "";

        // Smart Backspace Logic - 删除时整体删除 @链接
        if (currentValue.length > text.length) {
          const deletedIndex = cursorPos - 1;
          const matches = [...currentValue.matchAll(/@([^\s@]+)/g)];

          for (const m of matches) {
            const start = m.index;
            const end = start + m[0].length;
            if (deletedIndex >= start && deletedIndex <= end) {
              const prefix = currentValue.substring(0, start);
              const suffix = currentValue.substring(end);
              // 设置标志跳过下一次 checkActiveLink
              skipNextCheckRef.current = true;
              onChangeText?.(prefix + suffix);
              mentionSearchSeqRef.current += 1;
              if (mentionSearchTimerRef.current) {
                clearTimeout(mentionSearchTimerRef.current);
              }
              setShowSuggestions(false);
              setActiveLink(null);
              notifyParent(EMPTY_MENTION_STATE);
              return;
            }
          }
        }

        // 更新文本
        onChangeText?.(text);

        // 计算新光标位置
        const newCursorPos = Math.max(0, cursorPos + (text.length - currentValue.length));

        // 检测 @mention
        const mention = findMentionAtCursor(text, newCursorPos);

        if (mention) {
          const searchText = mention.query;
          const requestId = mentionSearchSeqRef.current + 1;
          mentionSearchSeqRef.current = requestId;
          if (mentionSearchTimerRef.current) {
            clearTimeout(mentionSearchTimerRef.current);
          }
          setQuery(searchText);
          setShowSuggestions(true);
          setActiveLink(null);
          setSuggestions([]);

          // 保存有效的 mention 上下文（防止点击建议时光标位置丢失）
          lastMentionRef.current = {
            query: searchText,
            atIndex: mention.atIndex,
            cursorPos: newCursorPos,
          };

          notifyParent({
            showSuggestions: true,
            query: searchText,
            suggestions: [],
            groupedSuggestions: {},
            activeLink: null,
          });

          if (searchText.length === 0) {
            return;
          }

          mentionSearchTimerRef.current = setTimeout(async () => {
            let results = [];
            try {
              results = await searchMentionCandidates(searchText, { ignoreTitle });
            } catch (error) {
              console.warn("[AutocompleteInput] searchMentionCandidates error:", error);
              results = [];
            }

            if (mentionSearchSeqRef.current !== requestId) {
              return;
            }

            setSuggestions(results);
            notifyParent({
              showSuggestions: true,
              query: searchText,
              suggestions: results,
              groupedSuggestions: groupMentionSuggestions(results),
              activeLink: null,
            });
          }, MENTION_SEARCH_DEBOUNCE_MS);
        } else {
          mentionSearchSeqRef.current += 1;
          if (mentionSearchTimerRef.current) {
            clearTimeout(mentionSearchTimerRef.current);
          }
          setShowSuggestions(false);
          setQuery("");
          lastMentionRef.current = null;
          notifyParent(EMPTY_MENTION_STATE);
        }
      } catch (error) {
        console.warn("[AutocompleteInput] handleTextChange error:", error);
      }
    },
    [ignoreTitle, onChangeText, findMentionAtCursor, notifyParent],
  );

  /**
   * 选择建议中的实体
   * 将 @query 替换为 @实体标题
   */
  const handleSelectNode = useCallback(
    (node) => {
      try {
        if (!node?.title) return;

        const cursorPos = selectionRef.current.start;
        const currentValue = valueRef.current || "";
        let mention = findMentionAtCursor(currentValue, cursorPos);

        // 如果光标位置丢失（点击建议时 TextInput 失焦），使用保存的上下文
        if (!mention && lastMentionRef.current) {
          const saved = lastMentionRef.current;
          // 验证保存的上下文仍然有效（文本中 @位置 仍存在）
          if (currentValue[saved.atIndex] === "@") {
            mention = { query: saved.query, atIndex: saved.atIndex };
          }
        }

        if (mention) {
          const prefix = currentValue.substring(0, mention.atIndex);
          const atEnd = mention.atIndex + 1 + mention.query.length;
          const suffix = currentValue.substring(atEnd);
          const insertion = `@${node.title} `;
          const newText = prefix + insertion + suffix;
          onChangeText?.(newText);
          onLinkCreated?.(node);
        }

        setShowSuggestions(false);
        setQuery("");
        lastMentionRef.current = null;
        notifyParent(EMPTY_MENTION_STATE);
      } catch (error) {
        console.warn("[AutocompleteInput] handleSelectNode error:", error);
      }
    },
    [findMentionAtCursor, onChangeText, onLinkCreated, notifyParent],
  );

  /**
   * 创建新想法并选择
   */
  const handleCreateNode = useCallback(
    async (queryText) => {
      try {
        const q = queryText || query;
        if (!q || q.trim() === "") return;

        const newNode = await getOrCreateNode(q.trim(), "thought");
        if (newNode) {
          handleSelectNode(newNode);
        }
      } catch (error) {
        console.warn("[AutocompleteInput] handleCreateNode error:", error);
      }
    },
    [query, handleSelectNode],
  );

  /**
   * 检测光标是否在已有 @链接 内
   * 使用 activeLinkRef 避免闭包问题
   */
  const activeLinkRef = useRef(activeLink);
  activeLinkRef.current = activeLink;

  const checkActiveLink = useCallback(
    (sel, currentText) => {
      try {
        const cursor = sel.start;
        // 使用传入的 currentText 或 fallback 到 valueRef
        const textToCheck = currentText !== undefined ? currentText : valueRef.current;
        const currentActiveLink = activeLinkRef.current;

        // 如果文本为空，清除 activeLink
        if (!textToCheck) {
          if (currentActiveLink !== null) {
            setActiveLink(null);
            notifyParent(EMPTY_MENTION_STATE);
          }
          return;
        }

        // 如果正在输入新的 @，不处理已有链接
        const mention = findMentionAtCursor(textToCheck, cursor);
        if (mention) {
          if (currentActiveLink !== null) {
            setActiveLink(null);
            notifyParent(EMPTY_MENTION_STATE);
          }
          return;
        }

        // 检查是否在已有 @链接 内
        const matches = [...textToCheck.matchAll(/@([^\s@]+)/g)];
        const active = matches.find((m) => {
          const start = m.index;
          const end = start + m[0].length;
          return cursor >= start && cursor <= end;
        });

        if (active) {
          const title = active[1];
          // 忽略自己
          if (ignoreTitle && title === ignoreTitle) {
            if (currentActiveLink !== null) {
              setActiveLink(null);
              notifyParent(EMPTY_MENTION_STATE);
            }
          } else if (currentActiveLink !== title) {
            setActiveLink(title);
            notifyParent({
              showSuggestions: false,
              query: "",
              suggestions: [],
              groupedSuggestions: {},
              activeLink: title,
            });
          }
        } else {
          // 光标不在任何 @链接 内，清除 activeLink
          if (currentActiveLink !== null) {
            setActiveLink(null);
            notifyParent(EMPTY_MENTION_STATE);
          }
        }
      } catch (error) {
        console.warn("[AutocompleteInput] checkActiveLink error:", error);
      }
    },
    [ignoreTitle, findMentionAtCursor, notifyParent],
  );

  // 输入框 ref — 用于 MarkdownToolbar 触发聚焦
  const inputRef = useRef(null);
  const {
    styledChildren,
    onSelectionChange: externalSelectionChange,
    multiline = false,
    ...inputProps
  } = props;
  // 保持 live preview 输入树稳定：
  // 空文本时 styledChildren 为 null，但若父层已开启 styled preview，
  // 这里仍必须走同一套包裹结构，避免 TextInput 在“有内容/空内容”之间重挂载，
  // 导致键盘与 InputAccessoryView 闪动。
  const hasStyledPreview = styledChildren !== undefined;
  // 上层编辑器已经会基于平台能力决定是否提供 styledChildren；
  // 这里继续做一次底层守门，避免未来调用方误把双层 overlay 带回 Android。
  const shouldUseOverlayPreview =
    hasStyledPreview && supportsOverlayTextPreview;
  const previewContainerStyle = extractPreviewContainerStyle(style);

  const updateSelection = useCallback(
    (nextSelection) => {
      selectionRef.current = nextSelection;
      inputRef.current?.setNativeProps?.({ selection: nextSelection });
      onSelectionStateChange?.(nextSelection);
    },
    [onSelectionStateChange],
  );

  const applyTextCommand = useCallback(
    (command, payload = {}) => {
      const mappedCommand =
        command === "toggleHeading"
          ? { type: "prefix", syntax: `${"#".repeat(payload.level || 2)} ` }
          : command === "toggleList"
            ? { type: "prefix", syntax: payload.kind === "ordered" ? "1. " : "- " }
            : command === "insertText"
              ? { type: "insert", syntax: payload.text || "" }
              : commandSyntaxMap[command];

      if (!mappedCommand) return false;

      const text = valueRef.current || "";
      const currentSelection = selectionRef.current || { start: 0, end: 0 };
      const start = currentSelection.start || 0;
      const end = currentSelection.end ?? start;
      let nextText = text;
      let nextCursor = start;

      if (mappedCommand.type === "wrap") {
        if (start !== end) {
          const selectedText = text.substring(start, end);
          nextText =
            text.substring(0, start) +
            mappedCommand.syntax +
            selectedText +
            mappedCommand.syntax +
            text.substring(end);
          nextCursor = start + mappedCommand.syntax.length + selectedText.length + mappedCommand.syntax.length;
        } else {
          nextText =
            text.substring(0, start) +
            mappedCommand.syntax +
            mappedCommand.syntax +
            text.substring(start);
          nextCursor = start + mappedCommand.syntax.length;
        }
      } else if (mappedCommand.type === "prefix") {
        const { lineStart, currentLine } = getLineBounds(text, start);
        const isHeading = /^#{1,3}\s/.test(mappedCommand.syntax);
        const headingPrefix = isHeading ? currentLine.match(/^#{1,3}\s/) : null;
        const isSamePrefix = currentLine.startsWith(mappedCommand.syntax);

        if (headingPrefix) {
          const prefix = headingPrefix[0];
          const replacement = prefix === mappedCommand.syntax ? "" : mappedCommand.syntax;
          nextText =
            text.substring(0, lineStart) +
            replacement +
            text.substring(lineStart + prefix.length);
          nextCursor = Math.max(lineStart, start + replacement.length - prefix.length);
        } else if (isSamePrefix) {
          nextText =
            text.substring(0, lineStart) +
            text.substring(lineStart + mappedCommand.syntax.length);
          nextCursor = Math.max(lineStart, start - mappedCommand.syntax.length);
        } else {
          nextText =
            text.substring(0, lineStart) +
            mappedCommand.syntax +
            text.substring(lineStart);
          nextCursor = start + mappedCommand.syntax.length;
        }
      } else if (mappedCommand.type === "insert") {
        nextText =
          text.substring(0, start) +
          mappedCommand.syntax +
          text.substring(end);
        nextCursor = start + mappedCommand.syntax.length;
      }

      handleTextChange(nextText);
      requestAnimationFrame(() => {
        const nextSelection = { start: nextCursor, end: nextCursor };
        updateSelection(nextSelection);
        inputRef.current?.focus?.();
      });
      return true;
    },
    [handleTextChange, updateSelection],
  );

  // ==================== 暴露方法给父组件 ====================
  useEffect(() => {
    if (methodsRef) {
      methodsRef.current = {
        selectNode: handleSelectNode,
        createNode: handleCreateNode,
        // 供 MarkdownToolbar 更新光标位置
        setSelection: (sel) => {
          updateSelection(sel);
        },
        // 供 MarkdownToolbar 触发聚焦
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        applyMarkdownCommand: applyTextCommand,
      };
    }
  }, [
    methodsRef,
    handleSelectNode,
    handleCreateNode,
    updateSelection,
    applyTextCommand,
  ]);

  const multilineBridgeProps = multiline
    ? {
        blurOnSubmit: false,
        returnKeyType: "default",
        submitBehavior: "newline",
      }
    : null;

  // ==================== 渲染 ====================

  const sharedInputProps = {
    ref: inputRef,
    onChangeText: handleTextChange,
    onSelectionChange: (e) => {
      const newSel = e.nativeEvent.selection;
      selectionRef.current = newSel;
      if (skipNextCheckRef.current) {
        skipNextCheckRef.current = false;
      } else {
        checkActiveLink(newSel, value);
      }
      onSelectionStateChange?.(newSel);
      externalSelectionChange?.(e);
    },
    placeholder,
    placeholderTextColor,
    autoFocus,
    value,
    ...inputProps,
    multiline,
    ...(multilineBridgeProps || {}),
  };

  if (shouldUseOverlayPreview) {
    return (
      <View style={[styles.livePreviewWrap, previewContainerStyle]}>
        {!!value && (
          <Text pointerEvents="none" style={[style, styles.previewText]}>
            {styledChildren}
          </Text>
        )}
        <TextInput
          {...sharedInputProps}
          style={[
            style,
            styles.livePreviewInput,
            value ? styles.livePreviewInputHidden : null,
          ]}
        />
      </View>
    );
  }

  return <TextInput {...sharedInputProps} style={style} />;
};

export { TYPE_CONFIG };
export default AutocompleteInput;

const styles = StyleSheet.create({
  livePreviewWrap: {
    position: "relative",
  },
  previewText: {
    includeFontPadding: false,
  },
  livePreviewInput: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    includeFontPadding: false,
  },
  livePreviewInputHidden: {
    color: "transparent",
  },
});
