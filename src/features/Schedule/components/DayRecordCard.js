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
  Keyboard,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import LiveMarkdownEditor from "@engines/thought-template/LiveMarkdownEditor";
import {
  THOUGHT_UNCATEGORIZED_ID,
  hasMeaningfulMarkdownContent,
  saveDiaryToThoughtsPile,
  insertThought,
} from "@shared/database";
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
  buildThoughtTitleFromExcerpt,
  DEBOUNCE_MS,
  DIARY_ACCESSORY_ID,
  syncThoughtMentionsBestEffort,
} from "./day-record/dayRecordShared";

const DayRecordCard = ({
  todayDiary,
  todayThoughts = [],
  selectedDate,
  diaryHintText,
  onClose,
  onDiarySaved,
  onThoughtSaved,
  onThoughtPress,
  initialTab = "diary",
  ac,
}) => {
  // ── Tab 状态：'diary' | 'thoughts' ──
  const [activeTab, setActiveTab] = useState(initialTab);

  // ── 日记编辑状态 ──
  const [localContent, setLocalContent] = useState(todayDiary?.content || "");
  const [contentSelection, setContentSelection] = useState({ start: 0, end: 0 });
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // undo/redo
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoRef = useRef(false);

  // debounce + Ref-Sync
  const debounceRef = useRef(null);
  const contentRef = useRef(todayDiary?.content || "");
  const diaryIdRef = useRef(todayDiary?.id || null);
  const selectedDateRef = useRef(selectedDate);
  const onDiarySavedRef = useRef(onDiarySaved);
  const methodsRef = useRef(null);
  const skipUnmountFlushRef = useRef(false);

  // ── 快速想法输入 ──
  const [quickThought, setQuickThought] = useState("");
  const thoughtInputRef = useRef(null);
  const [extractFeedback, setExtractFeedback] = useState("");
  const extractFeedbackTimerRef = useRef(null);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);
  useEffect(() => {
    onDiarySavedRef.current = onDiarySaved;
  }, [onDiarySaved]);

  // ── 键盘监听 ──
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // ── todayDiary 外部变化同步（仅空时同步一次）──
  useEffect(() => {
    if (todayDiary?.content && localContent === "") {
      setLocalContent(todayDiary.content);
      contentRef.current = todayDiary.content;
    }
    if (todayDiary?.id) diaryIdRef.current = todayDiary.id;
  }, [todayDiary, localContent]);

  // ── 日记保存 ──
  const saveNow = useCallback(
    async ({ showAlert = false } = {}) => {
      try {
        const content = contentRef.current;
        const hasDiaryContent = hasMeaningfulMarkdownContent(content);
        const savedId = await saveDiaryToThoughtsPile({
          id: diaryIdRef.current,
          title: content.split("\n")[0]?.slice(0, 40) || "日记",
          content,
          date: selectedDateRef.current,
          images: [],
        });

        if (savedId) {
          diaryIdRef.current = savedId;
          await syncThoughtMentionsBestEffort(savedId, content);
        } else if (!hasDiaryContent) {
          diaryIdRef.current = null;
        }

        onDiarySavedRef.current?.();
        return true;
      } catch (e) {
        console.error("DayRecordCard saveNow failed:", e);
        if (showAlert) {
          Alert.alert("保存失败", "今日记录暂时没有保存成功，请稍后再试。");
        }
        return false;
      }
    },
    [],
  );

  const handleTextChange = useCallback(
    (text) => {
      if (!isUndoRedoRef.current) {
        undoStackRef.current.push(localContent);
        if (undoStackRef.current.length > 200) undoStackRef.current.shift();
        redoStackRef.current = [];
      }
      setLocalContent(text);
      contentRef.current = text;
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        void saveNow();
      }, DEBOUNCE_MS);
    },
    [localContent, saveNow],
  );

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    isUndoRedoRef.current = true;
    redoStackRef.current.push(localContent);
    const prev = undoStackRef.current.pop();
    setLocalContent(prev);
    contentRef.current = prev;
    setTimeout(() => {
      isUndoRedoRef.current = false;
    }, 50);
  }, [localContent]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    isUndoRedoRef.current = true;
    undoStackRef.current.push(localContent);
    const next = redoStackRef.current.pop();
    setLocalContent(next);
    contentRef.current = next;
    setTimeout(() => {
      isUndoRedoRef.current = false;
    }, 50);
  }, [localContent]);

  // ── 快速新增想法 ──
  const handleAddThought = useCallback(async () => {
    if (!hasMeaningfulMarkdownContent(quickThought)) return;
    const text = quickThought.trim();

    try {
      const thoughtId = await insertThought(
        buildThoughtTitleFromExcerpt(text),
        text,
        selectedDate,
        [], // images
        "seed",
        "thought",
        THOUGHT_UNCATEGORIZED_ID,
      );
      await syncThoughtMentionsBestEffort(thoughtId, text);
      setQuickThought("");
      onThoughtSaved?.();
    } catch (e) {
      console.error("DayRecordCard handleAddThought failed:", e);
      Alert.alert("保存失败", "想法暂时没有创建成功，请稍后再试。");
    }
  }, [quickThought, selectedDate, onThoughtSaved]);

  const handleCommitAndClose = useCallback(async () => {
    clearTimeout(debounceRef.current);

    const diaryDraft = contentRef.current || "";
    const hasThoughtDraft = hasMeaningfulMarkdownContent(quickThought);
    const thoughtDraft = hasThoughtDraft ? quickThought.trim() : "";
    const hadDiaryRecord = !!diaryIdRef.current || !!todayDiary?.id;
    const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryDraft);
    const shouldProcessDiary = hasDiaryDraft || hadDiaryRecord;

    if (shouldProcessDiary) {
      const saved = await saveNow({ showAlert: true });
      if (!saved) return;
    }

    if (hasThoughtDraft) {
      try {
        const thoughtId = await insertThought(
          buildThoughtTitleFromExcerpt(thoughtDraft),
          thoughtDraft,
          selectedDate,
          [],
          "seed",
          "thought",
          THOUGHT_UNCATEGORIZED_ID,
        );
        await syncThoughtMentionsBestEffort(thoughtId, thoughtDraft);
        setQuickThought("");
        onThoughtSaved?.();
      } catch (e) {
        console.error("DayRecordCard handleCommitAndClose thought save failed:", e);
        Alert.alert("保存失败", "想法暂时没有创建成功，请稍后再试。");
        return;
      }
    }

    skipUnmountFlushRef.current = true;
    onClose?.();
  }, [quickThought, todayDiary, saveNow, selectedDate, onThoughtSaved, onClose]);

  // ── 卸载时 flush ──
  useEffect(() => {
    return () => {
      clearTimeout(extractFeedbackTimerRef.current);
      clearTimeout(debounceRef.current);

      if (skipUnmountFlushRef.current) {
        return;
      }

      const diaryContent = contentRef.current || "";
      const hasDiaryDraft = hasMeaningfulMarkdownContent(diaryContent);
      const hadDiaryRecord = !!diaryIdRef.current;
      if (!hasDiaryDraft && !hadDiaryRecord) {
        return;
      }

      saveDiaryToThoughtsPile({
        id: diaryIdRef.current,
        title: diaryContent.split("\n")[0]?.slice(0, 40) || "日记",
        content: diaryContent,
        date: selectedDateRef.current,
        images: [],
      })
        .then(async (savedId) => {
          if (savedId && savedId !== diaryIdRef.current) {
            diaryIdRef.current = savedId;
          }
          if (savedId) {
            await syncThoughtMentionsBestEffort(savedId, diaryContent);
          } else if (!hasMeaningfulMarkdownContent(diaryContent)) {
            diaryIdRef.current = null;
          }
          onDiarySavedRef.current?.();
        })
        .catch((e) => {
          console.error("DayRecordCard unmount save failed:", e);
        });
    };
  }, []);

  const canUndo = undoStackRef.current.length > 0;
  const canRedo = redoStackRef.current.length > 0;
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
      const thoughtId = await insertThought(
        buildThoughtTitleFromExcerpt(selectedDiaryText),
        selectedDiaryText,
        selectedDate,
        [],
        "seed",
        "thought",
      );
      await syncThoughtMentionsBestEffort(thoughtId, selectedDiaryText);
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
  }, [selectedDiaryText, selectedDate, onThoughtSaved, contentSelection]);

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
            showDiaryHint={!hasMeaningfulMarkdownContent(localContent)}
            diaryHintText={diaryHintText}
            ac={ac}
            borderColor={borderColor}
          />
        )}

        {activeTab === "diary" ? (
          <LiveMarkdownEditor
            style={s.editor}
            value={localContent}
            onChangeText={handleTextChange}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            placeholder={diaryHintText || "此刻想记点什么…"}
            placeholderTextColor={ac?.text3 || "#C7C7CC"}
            autoFocus={activeTab === "diary"}
            inputAccessoryViewID={supportsKeyboardAccessory ? DIARY_ACCESSORY_ID : undefined}
          />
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
