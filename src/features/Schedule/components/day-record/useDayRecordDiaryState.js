import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Alert, Dimensions, Keyboard } from "react-native";
import { markdownToStyledChildren } from "@engines/thought-template/LiveMarkdownEditor";
import {
  hasMeaningfulMarkdownContent,
  saveDiaryToThoughtsPile,
} from "@shared/database";
import { useLanguage } from "@shared/i18n";
import {
  keyboardAccessoryHideEvent,
  keyboardAccessoryShowEvent,
} from "@shared/platform/platformCapabilities";
import {
  DEBOUNCE_MS,
  syncThoughtMentionsBestEffort,
} from "./dayRecordShared";

const useDayRecordDiaryState = ({
  todayDiary,
  selectedDate,
  onDiarySaved,
  initiallyEditing,
}) => {
  const { t } = useLanguage();
  const [localContent, setLocalContent] = useState(todayDiary?.content || "");
  const [contentSelection, setContentSelection] = useState({ start: 0, end: 0 });
  const [keyboardVisible, setKeyboardVisible] = useState(Boolean(initiallyEditing));
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isDiaryEditing, setIsDiaryEditing] = useState(initiallyEditing);

  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoRef = useRef(false);
  const debounceRef = useRef(null);
  const contentRef = useRef(todayDiary?.content || "");
  const diaryIdRef = useRef(todayDiary?.id || null);
  const selectedDateRef = useRef(selectedDate);
  const onDiarySavedRef = useRef(onDiarySaved);
  const methodsRef = useRef(null);
  const skipUnmountFlushRef = useRef(false);
  const appliedDiaryVersionRef = useRef(null);
  const hasLocalDiaryEditRef = useRef(false);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);

  useEffect(() => {
    onDiarySavedRef.current = onDiarySaved;
  }, [onDiarySaved]);

  useEffect(() => {
    const resolveKeyboardHeight = (event) => {
      const eventHeight = Number(event?.endCoordinates?.height) || 0;
      const screenY = Number(event?.endCoordinates?.screenY);
      const windowHeight = Dimensions.get("window").height;
      const screenYHeight = Number.isFinite(screenY)
        ? Math.max(0, windowHeight - screenY)
        : 0;
      return Math.ceil(Math.max(eventHeight, screenYHeight));
    };

    const show = Keyboard.addListener(keyboardAccessoryShowEvent, (event) => {
      setKeyboardVisible(true);
      setKeyboardHeight(resolveKeyboardHeight(event));
    });
    const hide = Keyboard.addListener(keyboardAccessoryHideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    const incomingContent = todayDiary?.content || "";
    const incomingId = todayDiary?.id || null;
    const incomingVersion = [
      selectedDate,
      incomingId || "empty",
      todayDiary?.updated_at || "0",
      incomingContent,
    ].join(":");

    if (appliedDiaryVersionRef.current === incomingVersion) return;
    if (hasLocalDiaryEditRef.current && incomingId === diaryIdRef.current) return;

    clearTimeout(debounceRef.current);
    setLocalContent(incomingContent);
    contentRef.current = incomingContent;
    diaryIdRef.current = incomingId;
    undoStackRef.current = [];
    redoStackRef.current = [];
    hasLocalDiaryEditRef.current = false;
    appliedDiaryVersionRef.current = incomingVersion;
  }, [selectedDate, todayDiary?.id, todayDiary?.content, todayDiary?.updated_at]);

  const saveNow = useCallback(async ({ showAlert = false } = {}) => {
    try {
      const content = contentRef.current;
      const hasDiaryContent = hasMeaningfulMarkdownContent(content);
      const savedId = await saveDiaryToThoughtsPile({
        id: diaryIdRef.current,
        title: selectedDateRef.current || t("domain.nodeTypes.diary", "日记"),
        content,
        date: selectedDateRef.current,
        images: [],
      });

      if (savedId) {
        diaryIdRef.current = savedId;
        await syncThoughtMentionsBestEffort(savedId, content);
        hasLocalDiaryEditRef.current = false;
      } else if (!hasDiaryContent) {
        diaryIdRef.current = null;
        hasLocalDiaryEditRef.current = false;
      }

      onDiarySavedRef.current?.();
      return true;
    } catch (e) {
      console.error("DayRecordCard saveNow failed:", e);
      if (showAlert) {
        Alert.alert(
          t("common.saveFailed", "保存失败"),
          t(
            "schedule.dayRecord.saveFailedMessage",
            "今日记录暂时没有保存成功，请稍后再试。",
          ),
        );
      }
      return false;
    }
  }, [t]);

  const handleTextChange = useCallback(
    (text) => {
      if (!isUndoRedoRef.current) {
        undoStackRef.current.push(localContent);
        if (undoStackRef.current.length > 200) undoStackRef.current.shift();
        redoStackRef.current = [];
      }
      setLocalContent(text);
      contentRef.current = text;
      hasLocalDiaryEditRef.current = true;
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
    hasLocalDiaryEditRef.current = true;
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
    hasLocalDiaryEditRef.current = true;
    setTimeout(() => {
      isUndoRedoRef.current = false;
    }, 50);
  }, [localContent]);

  useEffect(() => {
    return () => {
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
        title: selectedDateRef.current || t("domain.nodeTypes.diary", "日记"),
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
            hasLocalDiaryEditRef.current = false;
          } else if (!hasMeaningfulMarkdownContent(diaryContent)) {
            diaryIdRef.current = null;
            hasLocalDiaryEditRef.current = false;
          }
          onDiarySavedRef.current?.();
        })
        .catch((e) => {
          console.error("DayRecordCard unmount save failed:", e);
        });
    };
  }, [t]);

  const clearDiarySaveTimer = useCallback(() => {
    clearTimeout(debounceRef.current);
  }, []);

  const getDiaryDraft = useCallback(() => contentRef.current || "", []);

  const hasDiaryRecord = useCallback(() => !!diaryIdRef.current, []);

  const skipUnmountFlush = useCallback(() => {
    skipUnmountFlushRef.current = true;
  }, []);

  const dismissDiaryEditor = useCallback(() => {
    Keyboard.dismiss();
    setIsDiaryEditing(false);
    setKeyboardVisible(false);
    setKeyboardHeight(0);
  }, []);

  const handleEditorFocus = useCallback(() => {
    setIsDiaryEditing(true);
    setKeyboardVisible(true);
  }, []);

  const diaryPreviewChildren = useMemo(
    () => markdownToStyledChildren(localContent, "none", true),
    [localContent],
  );

  const shouldShowDiaryEditor =
    isDiaryEditing || !hasMeaningfulMarkdownContent(localContent);

  const enterDiaryEditing = useCallback(() => {
    setIsDiaryEditing(true);
    setKeyboardVisible(true);
    requestAnimationFrame(() => {
      methodsRef.current?.focus?.();
    });
  }, []);

  return {
    localContent,
    contentSelection,
    setContentSelection,
    keyboardVisible,
    keyboardHeight,
    isDiaryEditing,
    setIsDiaryEditing,
    methodsRef,
    saveNow,
    handleTextChange,
    handleUndo,
    handleRedo,
    canUndo: undoStackRef.current.length > 0,
    canRedo: redoStackRef.current.length > 0,
    clearDiarySaveTimer,
    getDiaryDraft,
    hasDiaryRecord,
    skipUnmountFlush,
    dismissDiaryEditor,
    handleEditorFocus,
    diaryPreviewChildren,
    shouldShowDiaryEditor,
    enterDiaryEditing,
  };
};

export default useDayRecordDiaryState;
