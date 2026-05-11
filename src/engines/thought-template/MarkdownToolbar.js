/**
 * MarkdownToolbar - Markdown 格式化快捷工具栏
 *
 * 分组设计：
 * [撤销|重做] | [H B I S] | [• 1.] | [❝ </> @ ─ 🖼️ 🎙]
 *
 * H 按钮：点击插入 ##，长按弹出 H1/H2/H3 选择
 * 🎙 按钮：语音转文字 — 实时识别并插入光标处
 */
import React, { useState, useRef, useCallback, useEffect, memo } from "react";
import { View, Text, StyleSheet, ScrollView, Animated } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { GROUPS, HEADING_LEVELS } from "./toolbarConfig";
import useSpeechToText from "./useSpeechToText";

const ToolbarButton = memo(function ToolbarButton({ item, onPress }) {
  const handlePress = useCallback(() => onPress(item), [item, onPress]);

  return (
    <Bounceable style={s.btn} onPress={handlePress}>
      {item.icon ? (
        item.iconFamily === "mci" ? (
          <MaterialCommunityIcons name={item.icon} size={item.iconSize || 18} color={item.color} style={item.iconStyle} />
        ) : (
          <Ionicons name={item.icon} size={item.iconSize || 18} color={item.color} style={item.iconStyle} />
        )
      ) : (
        <Text
          style={[
            s.btnText,
            { color: item.color },
            item.fontWeight && { fontWeight: item.fontWeight },
            item.fontStyle && { fontStyle: item.fontStyle },
            item.textDecorationLine && { textDecorationLine: item.textDecorationLine },
            item.fontSize && { fontSize: item.fontSize },
            item.fontStyle === "italic" && { paddingRight: 2 },
          ]}
        >
          {item.label}
        </Text>
      )}
    </Bounceable>
  );
});

const MarkdownToolbar = ({
  value = "",
  selection = { start: 0, end: 0 },
  onChangeText,
  onSelectionUpdate,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onPickImage,
  onPickBottomImage = null,
  commandTargetRef = null,
  resetSignal = 0,
  onDismissKeyboard = null,
}) => {
  const { t } = useLanguage();
  const [showHeadingPicker, setShowHeadingPicker] = useState(false);
  const headingBtnRef = useRef(null);
  const toolbarScrollRef = useRef(null);

  const valueRef = useRef(value);
  const selectionRef = useRef(selection);

  valueRef.current = value;
  selectionRef.current = selection;

  const runEditorCommand = useCallback(
    (command, payload = {}) => {
      const target = commandTargetRef?.current;
      if (!target?.applyMarkdownCommand) return false;
      target.applyMarkdownCommand(command, payload);
      target.focus?.();
      return true;
    },
    [commandTargetRef],
  );

  const runFormatCommand = useCallback(
    (type, syntax) => {
      if (type === "wrap") {
        if (syntax === "**") return runEditorCommand("toggleBold");
        if (syntax === "*") return runEditorCommand("toggleItalic");
        if (syntax === "~~") return runEditorCommand("toggleStrike");
        if (syntax === "`") return runEditorCommand("toggleCode");
        if (syntax === "==") return runEditorCommand("toggleHighlight");
      }

      if (type === "prefix") {
        const headingMatch = syntax.match(/^(#{1,6})\s$/);
        if (headingMatch) {
          return runEditorCommand("toggleHeading", { level: headingMatch[1].length });
        }
        if (syntax === "- ") return runEditorCommand("toggleList", { kind: "bullet" });
        if (syntax === "1. ") return runEditorCommand("toggleList", { kind: "ordered" });
        if (syntax === "- [ ] ") return runEditorCommand("toggleTaskList");
        if (syntax === "> ") return runEditorCommand("toggleQuote");
      }

      if (type === "insert") {
        if (syntax === "@") return runEditorCommand("insertText", { text: "@" });
        if (syntax === "\n---\n") return runEditorCommand("insertDivider");
      }

      if (type === "action") {
        if (syntax.command) return runEditorCommand(syntax.command);
      }

      return false;
    },
    [runEditorCommand],
  );

  const {
    displayText,
    handleCancelStt,
    handleConfirmStt,
    handleStartListening,
    isListening,
    pulseAnim,
  } = useSpeechToText({
    valueRef,
    selectionRef,
    runEditorCommand,
    onChangeText,
    onSelectionUpdate,
  });

  useEffect(() => {
    if (isListening || showHeadingPicker) return;
    requestAnimationFrame(() => {
      toolbarScrollRef.current?.scrollTo?.({ x: 0, y: 0, animated: false });
    });
  }, [isListening, resetSignal, showHeadingPicker]);

  // ── 核心格式化逻辑 ──
  const applyFormat = useCallback(
    (type, syntax) => {
      if (runFormatCommand(type, syntax)) return;

      const text = valueRef.current || "";
      const currentSelection = selectionRef.current || { start: 0, end: 0 };
      const start = currentSelection.start || 0;
      const end = currentSelection.end || start;
      let newText = "";
      let newCursorPos = start;

      if (type === "wrap") {
        if (start !== end) {
          // 有选区：用 syntax 包裹选中文字
          const selectedText = text.substring(start, end);
          const before = text.substring(0, start);
          const after = text.substring(end);
          newText = before + syntax + selectedText + syntax + after;
          newCursorPos = start + syntax.length + selectedText.length + syntax.length;
        } else {
          // 无选区：在光标处插入 syntax|syntax，光标置于中间
          const before = text.substring(0, start);
          const after = text.substring(start);
          newText = before + syntax + syntax + after;
          newCursorPos = start + syntax.length; // 光标在两个 syntax 中间
        }
      } else if (type === "prefix") {
        const lineStart = text.lastIndexOf("\n", start - 1) + 1;
        const lineContent = text.substring(lineStart);
        const lineEnd = lineContent.indexOf("\n");
        const currentLine =
          lineEnd === -1 ? lineContent : lineContent.substring(0, lineEnd);

        if (currentLine.startsWith(syntax)) {
          const before = text.substring(0, lineStart);
          const after = text.substring(lineStart + syntax.length);
          newText = before + after;
          newCursorPos = Math.max(lineStart, start - syntax.length);
        } else {
          // 如果是标题语法 → 替换已有标题前缀
          if (syntax.startsWith("#")) {
            const headingMatch = currentLine.match(/^#{1,3}\s/);
            if (headingMatch) {
              const before = text.substring(0, lineStart);
              const after = text.substring(lineStart + headingMatch[0].length);
              newText = before + syntax + after;
              newCursorPos =
                lineStart +
                syntax.length +
                Math.max(0, start - lineStart - headingMatch[0].length);
            } else {
              newText = text.substring(0, lineStart) + syntax + text.substring(lineStart);
              newCursorPos = start + syntax.length;
            }
          } else {
            newText = text.substring(0, lineStart) + syntax + text.substring(lineStart);
            newCursorPos = start + syntax.length;
          }
        }
      } else if (type === "insert") {
        newText = text.substring(0, start) + syntax + text.substring(start);
        newCursorPos = start + syntax.length;
      } else if (type === "action") {
        return;
      }

      onChangeText?.(newText);
      if (onSelectionUpdate) {
        setTimeout(
          () => onSelectionUpdate({ start: newCursorPos, end: newCursorPos }),
          50,
        );
      }
    },
    [onChangeText, onSelectionUpdate, runFormatCommand],
  );

  const handleFormat = useCallback(
    (item) => {
      applyFormat(item.type, item.type === "action" ? item : item.syntax);
    },
    [applyFormat],
  );

  // ── 标题按钮：点击 = ## ，长按 = 弹出选择 ──
  const handleHeadingPress = useCallback(() => {
    applyFormat("prefix", "## ");
  }, [applyFormat]);

  const handleHeadingLongPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowHeadingPicker(true);
  }, []);

  const handleSelectHeading = useCallback(
    (level) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setShowHeadingPicker(false);
      applyFormat("prefix", level.syntax);
    },
    [applyFormat],
  );

  const handlePickImage = useCallback(() => {
    const hasInlineImagePicker = typeof onPickImage === "function";
    const hasBottomImagePicker = typeof onPickBottomImage === "function";
    const currentSelection = selectionRef.current;

    if (hasInlineImagePicker && hasBottomImagePicker) {
      const cancelButtonIndex = 2;
      showActionSheetWithOptions(
        {
          title: t("thoughts.editor.insertImage", "插入图片"),
          options: [
            t("thoughts.editor.insertInlineImage", "文中插入"),
            t("thoughts.editor.insertBottomImage", "底部插入"),
            t("common.cancel", "取消"),
          ],
          cancelButtonIndex,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) {
            onPickImage(currentSelection);
            return;
          }
          if (buttonIndex === 1) {
            onPickBottomImage(currentSelection);
          }
        },
      );
      return;
    }

    if (hasInlineImagePicker) {
      onPickImage(currentSelection);
      return;
    }

    if (hasBottomImagePicker) {
      onPickBottomImage(currentSelection);
    }
  }, [onPickBottomImage, onPickImage, t]);

  // ── 渲染按钮 ──
  const renderButton = useCallback(
    (item) => (
      <ToolbarButton key={item.id} item={item} onPress={handleFormat} />
    ),
    [handleFormat],
  );

  return (
    <BlurView intensity={60} tint="systemChromeMaterial" style={s.blurWrap}>
      <View style={s.container}>
        <ScrollView
          style={s.scroll}
          ref={toolbarScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="always"
        >
          {isListening ? (
            /* ── 语音转文字录音面板 ── */
            <View style={s.sttPanel}>
              {/* 红色脉冲指示器 */}
              <Animated.View
                style={[s.sttPulse, { transform: [{ scale: pulseAnim }] }]}
              />
              {/* 实时识别文字预览 */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={s.sttTextScroll}
                contentContainerStyle={s.sttTextContent}
              >
                <Text style={s.sttText} numberOfLines={1}>
                  {displayText || t("thoughts.editor.listening", "正在聆听…")}
                </Text>
              </ScrollView>
              {/* 确认 ✓ */}
              <Bounceable
                style={[s.sttActionBtn, s.sttConfirmBtn]}
                onPress={handleConfirmStt}
              >
                <Ionicons name="checkmark" size={18} color="#3C3C43" />
              </Bounceable>
              {/* 取消 ✕ */}
              <Bounceable
                style={[s.sttActionBtn, s.sttCancelBtn]}
                onPress={handleCancelStt}
              >
                <Ionicons name="close" size={16} color="#FF3B30" />
              </Bounceable>
            </View>
          ) : showHeadingPicker ? (
            /* ── 标题级别内联选择 ── */
            <View style={s.group}>
              {HEADING_LEVELS.map((level) => (
                <Bounceable
                  key={level.id}
                  style={s.inlinePickerBtn}
                  onPress={() => handleSelectHeading(level)}
                >
                  <Text
                    style={[
                      s.btnText,
                      {
                        fontSize: level.size,
                        fontWeight: level.weight,
                        color: "#1C1C1E",
                      },
                    ]}
                  >
                    {level.label}
                  </Text>
                  <Text style={{ fontSize: 10, color: "#8E8E93", marginTop: 1 }}>
                    {t(level.sublabelKey, level.sublabel)}
                  </Text>
                </Bounceable>
              ))}
              <Bounceable
                style={[s.btn, { marginLeft: 4 }]}
                onPress={() => setShowHeadingPicker(false)}
              >
                <Ionicons name="close" size={16} color="#8E8E93" />
              </Bounceable>
            </View>
          ) : (
            <>
              {/* ── 撤销 / 重做 ── */}
              <View style={s.group}>
                <Bounceable
                  style={[s.btn, !canUndo && s.btnDisabled]}
                  onPress={onUndo}
                  disabled={!canUndo}
                >
                  <Ionicons
                    name="arrow-undo"
                    size={17}
                    color={canUndo ? "#333" : "#C7C7CC"}
                  />
                </Bounceable>
                <Bounceable
                  style={[s.btn, !canRedo && s.btnDisabled]}
                  onPress={onRedo}
                  disabled={!canRedo}
                >
                  <Ionicons
                    name="arrow-redo"
                    size={17}
                    color={canRedo ? "#333" : "#C7C7CC"}
                  />
                </Bounceable>
              </View>

              {/* ── 标题 + 行内样式 ── */}
              <View style={s.group}>
                <Bounceable
                  ref={headingBtnRef}
                  style={s.btn}
                  onPress={handleHeadingPress}
                  onLongPress={handleHeadingLongPress}
                  delayLongPress={300}
                >
                  <Text
                    style={[
                      s.btnText,
                      { color: "#1C1C1E", fontWeight: "600", fontSize: 15 },
                    ]}
                  >
                    H
                  </Text>
                </Bounceable>
                {GROUPS[0].items.map(renderButton)}
              </View>

              {/* ── 列表 ── */}
              <View style={s.group}>{GROUPS[1].items.map(renderButton)}</View>

              {/* ── 其他 + 图片 + 语音按钮 ── */}
              <View style={s.group}>
                {GROUPS[2].items.map(renderButton)}
                {GROUPS[3].items.map(renderButton)}
                {(onPickImage || onPickBottomImage) && (
                  <Bounceable style={s.btn} onPress={handlePickImage}>
                    <Ionicons name="image-outline" size={18} color="#3C3C43" />
                  </Bounceable>
                )}
                <Bounceable style={s.btn} onPress={handleStartListening}>
                  <Ionicons name="mic-outline" size={18} color="#FF2D55" />
                </Bounceable>
              </View>
            </>
          )}
        </ScrollView>
        <View style={[s.group, s.dismissGroup]}>
          <Bounceable style={s.btn} onPress={onDismissKeyboard}>
            <Ionicons name="chevron-down" size={18} color="#8E8E93" />
          </Bounceable>
        </View>
      </View>
    </BlurView>
  );
};

const s = StyleSheet.create({
  blurWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.10)",
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 6,
  },
  group: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderRadius: 11,
    padding: 2,
    gap: 1,
  },
  dismissGroup: {
    marginRight: 8,
    flexShrink: 0,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // ── 内联标题级别选择按钮 ──
  inlinePickerBtn: {
    paddingHorizontal: 14,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },

  // ── 语音转文字面板 ──
  sttPanel: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.84)",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 8,
    flex: 1,
    minWidth: 260,
  },
  sttPulse: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FF3B30",
    flexShrink: 0,
  },
  sttTextScroll: {
    flex: 1,
    maxHeight: 34,
  },
  sttTextContent: {
    alignItems: "center",
  },
  sttText: {
    fontSize: 13,
    color: "#1C1C1E",
    fontWeight: "500",
  },
  sttActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  sttConfirmBtn: {
    backgroundColor: "rgba(60,60,67,0.08)",
  },
  sttCancelBtn: {
    backgroundColor: "rgba(255,59,48,0.10)",
  },
});

export default memo(MarkdownToolbar);
