/**
 * DayRecordCard.js — 「当下」页内联「今日记录」面板
 *
 * 单区设计：
 *   日记区：LiveMarkdownEditor 长文，auto-save → cat_thought_diary
 *
 * 接收的 Props:
 *   todayDiary       null | { id, content, title, date }
 *   selectedDate     string 'YYYY-MM-DD'
 *   onClose          () => void
 *   onDiarySaved     () => void   — 日记 save 后通知父组件刷新
 *   ac               AdaptiveColors
 */

import React, { useCallback } from "react";
import {
  View,
  KeyboardAvoidingView,
  Pressable,
  Text,
} from "react-native";
import LiveMarkdownEditor from "@engines/thought-template/LiveMarkdownEditor";
import { hasMeaningfulMarkdownContent } from "@shared/database";
import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";
import {
  screenKeyboardAvoidBehavior,
  supportsKeyboardAccessory,
} from "@shared/platform/platformCapabilities";
import DayRecordHeader from "./day-record/DayRecordHeader";
import s from "./day-record/dayRecordStyles";
import { DIARY_ACCESSORY_ID } from "./day-record/dayRecordShared";
import useDayRecordDiaryState from "./day-record/useDayRecordDiaryState";

const DayRecordCard = ({
  todayDiary,
  selectedDate,
  onClose,
  onDiarySaved,
  ac,
}) => {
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
    initiallyEditing: true,
  });

  const handleCommitAndClose = useCallback(async () => {
    clearDiarySaveTimer();

    const diaryDraft = getDiaryDraft();
    const hadDiaryRecord = hasDiaryRecord() || !!todayDiary?.id;
    const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);
    const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;

    if (shouldProcessDiary) {
      const saved = await saveNow({ showAlert: true });
      if (!saved) return;
    }

    if (isDiaryEditing) {
      dismissDiaryEditor();
      return;
    }

    skipUnmountFlush();
    onClose?.();
  }, [
    isDiaryEditing,
    todayDiary,
    clearDiarySaveTimer,
    getDiaryDraft,
    hasDiaryRecord,
    saveNow,
    dismissDiaryEditor,
    skipUnmountFlush,
    onClose,
  ]);

  const hasDraftToCommit =
    hasMeaningfulMarkdownContent(localContent) ||
    !!todayDiary?.id;
  const bgColor = ac?.isDark ? "rgba(28,28,30,0.95)" : "#FFFFFF";
  const borderColor = ac?.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
  const shadowColor = ac?.text1 || "#000000";

  return (
    <KeyboardAvoidingView
      behavior={screenKeyboardAvoidBehavior}
      style={s.kav}
      keyboardVerticalOffset={0}
    >
      <View style={[s.card, { backgroundColor: bgColor, borderColor, shadowColor }]}>
        <DayRecordHeader
          hasDraftToCommit={hasDraftToCommit}
          onCommit={handleCommitAndClose}
          ac={ac}
        />

        {shouldShowDiaryEditor ? (
          <LiveMarkdownEditor
            style={s.editor}
            value={localContent}
            onChangeText={handleTextChange}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            showStyledPreview={false}
            placeholder="此刻想记点什么…"
            placeholderTextColor={ac?.text3 || "#C7C7CC"}
            autoFocus={isDiaryEditing}
            onFocus={() => setIsDiaryEditing(true)}
            onBlur={() => setIsDiaryEditing(false)}
            inputAccessoryViewID={supportsKeyboardAccessory ? DIARY_ACCESSORY_ID : undefined}
          />
        ) : (
          <Pressable style={s.diaryPreview} onPress={enterDiaryEditing}>
            <Text style={s.diaryPreviewText}>{diaryPreviewChildren}</Text>
          </Pressable>
        )}
      </View>

      <KeyboardMarkdownAccessory
        enabled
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
