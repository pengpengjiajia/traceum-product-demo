/**
 * DayRecordCard.js — 「当下」页内联「今日记录」面板
 *
 * 单区设计：
 *   日记区：ThoughtDocumentEditor 长文 + compact @mention，auto-save → cat_thought_diary
 *
 * 接收的 Props:
 *   todayDiary       null | { id, content, title, date }
 *   selectedDate     string 'YYYY-MM-DD'
 *   onClose          () => void
 *   onDiarySaved     () => void   — 日记 save 后通知父组件刷新
 *   onAccessoryStateChange (state | null) => void — 可选，交给页面根层承载键盘附件栈
 *   ac               AdaptiveColors
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  KeyboardAvoidingView,
  Pressable,
  Text,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import ThoughtDocumentEditor from "@engines/thought-template/ThoughtDocumentEditor";
import MentionAssistPanel from "@engines/thought-template/MentionAssistPanel";
import useMentionActions from "@engines/thought-template/useMentionActions";
import {
  hasMeaningfulMarkdownContent,
  getActionMomentThoughtsByDate,
  saveActionMomentThought,
  deleteEmptyActionMomentThought,
} from "@shared/database";
import { markdownToStyledChildren } from "@engines/thought-template/LiveMarkdownEditor";
import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";
import { useLanguage } from "@shared/i18n";
import {
  screenKeyboardAvoidBehavior,
} from "@shared/platform/platformCapabilities";
import DayRecordHeader from "./day-record/DayRecordHeader";
import s, {
  DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT,
} from "./day-record/dayRecordStyles";
import { DIARY_ACCESSORY_ID } from "./day-record/dayRecordShared";
import useDayRecordDiaryState from "./day-record/useDayRecordDiaryState";

const DayRecordCard = ({
  todayDiary,
  selectedDate,
  onClose,
  onDiarySaved,
  onAccessoryStateChange,
  ac,
}) => {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [mentionState, setMentionState] = useState(null);
  const {
    localContent,
    contentSelection,
    setContentSelection,
    keyboardVisible,
    keyboardHeight,
    isDiaryEditing,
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
    handleEditorFocus,
    diaryPreviewChildren,
    shouldShowDiaryEditor,
    enterDiaryEditing,
  } = useDayRecordDiaryState({
    todayDiary,
    selectedDate,
    onDiarySaved,
    initiallyEditing: true,
  });

  // ── 行动记录预览列表 ──
  const [actionMoments, setActionMoments] = useState([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const map = await getActionMomentThoughtsByDate(selectedDate);
        if (cancelled) return;
        // 扁平化为有序列表
        const flat = Object.values(map).flat();
        flat.sort((a, b) => (a.created_at || 0) - (b.created_at || 0));
        setActionMoments(flat);
      } catch {
        if (!cancelled) setActionMoments([]);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedDate]);

  const handleMomentPress = useCallback(async (moment) => {
    // 先保存当前日记草稿
    await saveNow({ showAlert: false });
    // 导航到 BioDetail 编辑该行动记录
    navigation.navigate("BioDetail", {
      bioItem: {
        id: moment.id,
        type: "thought",
        title: moment.title || "",
        content: moment.content || "",
        images: moment.images || [],
        date: moment.date || selectedDate,
      },
      onSave: async (newBioItem) => {
        const hasContent =
          hasMeaningfulMarkdownContent(newBioItem.content) ||
          (newBioItem.images && newBioItem.images.length > 0);
        if (!hasContent) {
          if (newBioItem.id) {
            await deleteEmptyActionMomentThought(newBioItem.id);
          }
          return null;
        }
        const thoughtId = await saveActionMomentThought({
          actionId: moment.action_id,
          dateStr: selectedDate,
          title: "",
          content: newBioItem.content,
          images: newBioItem.images,
          thoughtId: newBioItem.id || null,
        });
        return thoughtId;
      },
      onEmptySave: async (thoughtId) => {
        await deleteEmptyActionMomentThought(thoughtId);
      },
      defaultTitle: "",
    });
  }, [saveNow, navigation, selectedDate]);

  const {
    toolbarContent,
    handleSelectSuggestion,
    handleCreateNewThought,
    handleCreateNewEntity,
    handleJumpToEntity,
  } = useMentionActions({
    mentionState,
    setMentionState,
    methodsRef,
    navigation,
    onBeforeNavigate: () => saveNow({ showAlert: false }),
  });

  const keyboardAccessoryVisible = keyboardVisible && keyboardHeight > 0;
  const accessoryVisible = keyboardAccessoryVisible;
  const accessoryBottom = keyboardAccessoryVisible ? keyboardHeight : 0;
  const accessoryStackHeight =
    DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT + accessoryBottom;
  const mentionPanelBottom =
    DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT + accessoryBottom;

  useEffect(() => {
    if (!accessoryVisible) {
      setMentionState(null);
    }
  }, [accessoryVisible]);

  const shouldShowMentionAssist =
    accessoryVisible && (Boolean(mentionState?.showSuggestions) || Boolean(toolbarContent));
  const shouldUseRootAccessory = typeof onAccessoryStateChange === "function";

  const mentionAssistElement = useMemo(() => {
    if (!shouldShowMentionAssist) return null;
    return (
      <MentionAssistPanel
        variant="compact"
        mentionState={mentionState}
        toolbarContent={toolbarContent}
        onSelectSuggestion={handleSelectSuggestion}
        onCreateNewThought={handleCreateNewThought}
        onCreateNewEntity={handleCreateNewEntity}
        onJumpToEntity={handleJumpToEntity}
      />
    );
  }, [
    shouldShowMentionAssist,
    mentionState,
    toolbarContent,
    handleSelectSuggestion,
    handleCreateNewThought,
    handleCreateNewEntity,
    handleJumpToEntity,
  ]);

  const handleAccessorySelectionUpdate = useCallback(
    (newSel) => {
      setContentSelection(newSel);
      methodsRef.current?.setSelection?.(newSel);
      methodsRef.current?.focus?.();
    },
    [methodsRef, setContentSelection],
  );

  const markdownAccessoryElement = useMemo(
    () => (
      <KeyboardMarkdownAccessory
        enabled
        keyboardVisible={accessoryVisible}
        iosAccessoryId={DIARY_ACCESSORY_ID}
        value={localContent}
        selection={contentSelection}
        onChangeText={handleTextChange}
        onSelectionUpdate={handleAccessorySelectionUpdate}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        onPickImage={null}
        commandTargetRef={methodsRef}
        preferNativeAccessory={false}
      />
    ),
    [
      accessoryVisible,
      localContent,
      contentSelection,
      handleTextChange,
      handleAccessorySelectionUpdate,
      handleUndo,
      handleRedo,
      canUndo,
      canRedo,
      methodsRef,
    ],
  );

  const accessoryState = useMemo(() => {
    if (!accessoryVisible) return null;
    return {
      visible: true,
      accessoryBottom,
      mentionPanelBottom,
      mentionAssistElement,
      markdownAccessoryElement,
    };
  }, [
    accessoryVisible,
    accessoryBottom,
    mentionPanelBottom,
    mentionAssistElement,
    markdownAccessoryElement,
  ]);

  useEffect(() => {
    if (!shouldUseRootAccessory) return;
    onAccessoryStateChange(accessoryState);
  }, [shouldUseRootAccessory, onAccessoryStateChange, accessoryState]);

  useEffect(() => {
    if (!shouldUseRootAccessory) return undefined;
    return () => {
      onAccessoryStateChange(null);
    };
  }, [shouldUseRootAccessory, onAccessoryStateChange]);

  const handleCommitAndClose = useCallback(async () => {
    setMentionState(null);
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
      <View
        style={[
          s.card,
          accessoryVisible && s.cardWithAccessory,
          accessoryVisible && { marginBottom: accessoryStackHeight },
          { backgroundColor: bgColor, borderColor, shadowColor },
        ]}
      >
        <DayRecordHeader
          hasDraftToCommit={hasDraftToCommit}
          onCommit={handleCommitAndClose}
          ac={ac}
        />

        {shouldShowDiaryEditor ? (
          <ThoughtDocumentEditor
            style={s.editor}
            value={localContent}
            onChangeText={handleTextChange}
            onMentionStateChange={setMentionState}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            placeholder={t("schedule.dayRecord.placeholder", "此刻想记点什么…")}
            autoFocus={isDiaryEditing}
            onFocus={handleEditorFocus}
          />
        ) : (
          <Pressable style={s.diaryPreview} onPress={enterDiaryEditing}>
            <Text style={s.diaryPreviewText}>{diaryPreviewChildren}</Text>
          </Pressable>
        )}

        {/* ── 行动记录预览 ── */}
        {actionMoments.length > 0 && (
          <View style={momentStyles.section}>
            <Text style={[momentStyles.sectionLabel, { color: ac?.text3 || "#8E8E93" }]}>
              {t("schedule.dayRecord.actionMoments", "行动记录")}
            </Text>
            <ScrollView
              horizontal={false}
              style={momentStyles.list}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {actionMoments.map((m) => {
                const preview = m.content
                  ? markdownToStyledChildren(m.content.substring(0, 80))
                  : t("schedule.dayRecord.emptyMoment", "空记录");
                return (
                  <Pressable
                    key={m.id}
                    style={momentStyles.item}
                    onPress={() => handleMomentPress(m)}
                  >
                    {m.action_title ? (
                      <Text
                        style={[momentStyles.actionTitle, { color: ac?.text2 || "#636366" }]}
                        numberOfLines={1}
                      >
                        {m.action_title}
                      </Text>
                    ) : null}
                    <Text
                      style={[momentStyles.preview, { color: ac?.text1 || "#1C1C1E" }]}
                      numberOfLines={2}
                    >
                      {preview}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {!shouldUseRootAccessory && mentionAssistElement ? (
        <View style={[s.mentionPanelHost, { bottom: mentionPanelBottom }]}>
          {mentionAssistElement}
        </View>
      ) : null}

      {!shouldUseRootAccessory ? (
        <View
          style={[s.markdownAccessoryHost, { bottom: accessoryBottom }]}
          pointerEvents={accessoryVisible ? "auto" : "none"}
        >
          {markdownAccessoryElement}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
};

export default DayRecordCard;

const momentStyles = StyleSheet.create({
  section: {
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.08)",
    paddingTop: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.2,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  list: {
    maxHeight: 160,
  },
  item: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(60,60,67,0.06)",
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 2,
  },
  preview: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
});
