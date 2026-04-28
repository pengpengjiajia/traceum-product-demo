/**
 * DayRecordCard.js — 「当下」页内联「今日记录」面板
 *
 * 两区设计：
 *   ① 上方 — 日记区：LiveMarkdownEditor 长文，auto-save → cat_thought_diary
 *   ② 下方 — 想法区：今日快速想法列表 + 一键新增（insertThought）
 *
 * 接收的 Props:
 *   todayDiary       null | { id, content, title, date }
 *   todayThoughts    [{ id, title, content, created_at }]   — 今日想法列表
 *   selectedDate     string 'YYYY-MM-DD'
 *   onClose          () => void
 *   onDiarySaved     () => void   — 日记 save 后通知父组件刷新
 *   onThoughtSaved   () => void   — 想法 save 后通知父组件刷新
 *   onThoughtPress   (thought) => void — 点击想法条目，进入编辑
 *   ac               AdaptiveColors
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View,
  KeyboardAvoidingView,
  Pressable,
  Text,
  Alert,
} from "react-native";
import LiveMarkdownEditor from "@engines/thought-template/LiveMarkdownEditor";
import { hasMeaningfulMarkdownContent } from "@shared/database";
import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";
import {
  screenKeyboardAvoidBehavior,
  supportsKeyboardAccessory,
} from "@shared/platform/platformCapabilities";
import DayRecordHeader from "./day-record/DayRecordHeader";
import DayRecordContextBar from "./day-record/DayRecordContextBar";
import DayRecordThoughtsTab from "./day-record/DayRecordThoughtsTab";
import s from "./day-record/dayRecordStyles";
import {
  createDayRecordThought,
  DIARY_ACCESSORY_ID,
} from "./day-record/dayRecordShared";
import useDayRecordDiaryState from "./day-record/useDayRecordDiaryState";

const DayRecordCard = ({
  todayDiary,
  todayThoughts = [],
  selectedDate,
  onClose,
  onDiarySaved,
  onThoughtSaved,
  onThoughtPress,
  initialTab = "diary",
  ac,
}) => {
  // ── Tab 状态：'diary' | 'thoughts' ──
  const [activeTab, setActiveTab] = useState(initialTab);

  const {
    localContent,
    contentSelection,
    setContentSelection,
    keyboardVisible,
    isDiaryEditing,
    setIsDiaryEditing,
    methodsRef,
    saveNow,
    handleTextChange,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    clearDiarySaveTimer,
    getDiaryDraft,
    hasDiaryRecord,
    skipUnmountFlush,
    dismissDiaryEditor,
    diaryPreviewChildren,
    shouldShowDiaryEditor,
    enterDiaryEditing,
  } = useDayRecordDiaryState({
    todayDiary,
    selectedDate,
    onDiarySaved,
    initiallyEditing: initialTab === "diary",
  });

  // ── 快速想法输入 ──
  const [quickThought, setQuickThought] = useState("");
  const thoughtInputRef = useRef(null);
  const [extractFeedback, setExtractFeedback] = useState("");
  const extractFeedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(extractFeedbackTimerRef.current);
    };
  }, []);

  // ── 快速新增想法 ──
  const handleAddThought = useCallback(async () => {
    if (!hasMeaningfulMarkdownContent(quickThought)) return;
    const text = quickThought.trim();

    try {
      await createDayRecordThought(text, selectedDate);
      setQuickThought("");
      onThoughtSaved?.();
    } catch (e) {
      console.error("DayRecordCard handleAddThought failed:", e);
      Alert.alert("保存失败", "想法暂时没有创建成功，请稍后再试。");
    }
  }, [quickThought, selectedDate, onThoughtSaved]);

  const handleCommitAndClose = useCallback(async () => {
    clearDiarySaveTimer();

    const diaryDraft = getDiaryDraft();
    const hasThoughtDraft = hasMeaningfulMarkdownContent(quickThought);
    const thoughtDraft = hasThoughtDraft ? quickThought.trim() : "";
    const hadDiaryRecord = hasDiaryRecord() || !!todayDiary?.id;
    const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);
    const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;

    if (shouldProcessDiary) {
      const saved = await saveNow({ showAlert: true });
      if (!saved) return;
    }

    if (hasThoughtDraft) {
      try {
        await createDayRecordThought(thoughtDraft, selectedDate);
        setQuickThought("");
        onThoughtSaved?.();
      } catch (e) {
        console.error("DayRecordCard handleCommitAndClose thought save failed:", e);
        Alert.alert("保存失败", "想法暂时没有创建成功，请稍后再试。");
        return;
      }
    }

    if (activeTab === "diary" && isDiaryEditing) {
      dismissDiaryEditor();
      return;
    }

    skipUnmountFlush();
    onClose?.();
  }, [
    activeTab,
    isDiaryEditing,
    quickThought,
    todayDiary,
    clearDiarySaveTimer,
    getDiaryDraft,
    hasDiaryRecord,
    saveNow,
    dismissDiaryEditor,
    skipUnmountFlush,
    selectedDate,
    onThoughtSaved,
    onClose,
  ]);

  const rawSelectionText = useMemo(() => {
    const start = Math.min(contentSelection.start || 0, contentSelection.end || 0);
    const end = Math.max(contentSelection.start || 0, contentSelection.end || 0);
    if (start === end) return "";
    return localContent.slice(start, end);
  }, [contentSelection, localContent]);
  const selectedDiaryText = useMemo(
    () => rawSelectionText.trim(),
    [rawSelectionText],
  );
  const hasExtractableSelection = activeTab === "diary" && selectedDiaryText.length > 0;
  const hasDraftToCommit =
    hasMeaningfulMarkdownContent(localContent) ||
    hasMeaningfulMarkdownContent(quickThought) ||
    !!todayDiary?.id;
  const bgColor = ac?.isDark ? "rgba(28,28,30,0.95)" : "#FFFFFF";
  const borderColor = ac?.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
  const shadowColor = ac?.text1 || "#000000";

  const handleExtractThought = useCallback(async () => {
    if (!selectedDiaryText) return;

    try {
      await createDayRecordThought(selectedDiaryText, selectedDate);
      onThoughtSaved?.();

      const collapsed = {
        start: Math.max(contentSelection.start, contentSelection.end),
        end: Math.max(contentSelection.start, contentSelection.end),
      };
      setContentSelection(collapsed);
      methodsRef.current?.setSelection?.(collapsed);
      methodsRef.current?.focus?.();

      setExtractFeedback("已摘成想法");
      clearTimeout(extractFeedbackTimerRef.current);
      extractFeedbackTimerRef.current = setTimeout(() => {
        setExtractFeedback("");
      }, 1600);
    } catch (e) {
      console.error("DayRecordCard handleExtractThought failed:", e);
      Alert.alert("摘录失败", "这段内容暂时没有摘成想法，请稍后再试。");
    }
  }, [
    selectedDiaryText,
    selectedDate,
    onThoughtSaved,
    contentSelection,
    setContentSelection,
    methodsRef,
  ]);

  return (
    <KeyboardAvoidingView
      behavior={screenKeyboardAvoidBehavior}
      style={s.kav}
      keyboardVerticalOffset={0}
    >
      <View style={[s.card, { backgroundColor: bgColor, borderColor, shadowColor }]}>
        <DayRecordHeader
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          todayThoughtsCount={todayThoughts.length}
          hasDraftToCommit={hasDraftToCommit}
          onCommit={handleCommitAndClose}
          ac={ac}
        />

        {activeTab === "diary" && (
          <DayRecordContextBar
            hasExtractableSelection={hasExtractableSelection}
            selectedDiaryText={selectedDiaryText}
            onExtractThought={handleExtractThought}
            extractFeedback={extractFeedback}
            ac={ac}
            borderColor={borderColor}
          />
        )}

        {activeTab === "diary" && shouldShowDiaryEditor ? (
          <LiveMarkdownEditor
            style={s.editor}
            value={localContent}
            onChangeText={handleTextChange}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            showStyledPreview={false}
            placeholder="此刻想记点什么…"
            placeholderTextColor={ac?.text3 || "#C7C7CC"}
            autoFocus={activeTab === "diary" && isDiaryEditing}
            onFocus={() => setIsDiaryEditing(true)}
            onBlur={() => setIsDiaryEditing(false)}
            inputAccessoryViewID={supportsKeyboardAccessory ? DIARY_ACCESSORY_ID : undefined}
          />
        ) : activeTab === "diary" ? (
          <Pressable style={s.diaryPreview} onPress={enterDiaryEditing}>
            <Text style={s.diaryPreviewText}>{diaryPreviewChildren}</Text>
          </Pressable>
        ) : (
          <DayRecordThoughtsTab
            thoughtInputRef={thoughtInputRef}
            quickThought={quickThought}
            onChangeQuickThought={setQuickThought}
            onAddThought={handleAddThought}
            todayThoughts={todayThoughts}
            onThoughtPress={onThoughtPress}
            ac={ac}
            borderColor={borderColor}
            canSubmitThought={hasMeaningfulMarkdownContent(quickThought)}
            autoFocus={activeTab === "thoughts"}
          />
        )}
      </View>

      <KeyboardMarkdownAccessory
        enabled={activeTab === "diary"}
        keyboardVisible={keyboardVisible}
        iosAccessoryId={DIARY_ACCESSORY_ID}
        value={localContent}
        selection={contentSelection}
        onChangeText={handleTextChange}
        onSelectionUpdate={(newSel) => {
          setContentSelection(newSel);
          methodsRef.current?.setSelection?.(newSel);
          methodsRef.current?.focus?.();
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        onPickImage={null}
      />
    </KeyboardAvoidingView>
  );
};

export default DayRecordCard;
