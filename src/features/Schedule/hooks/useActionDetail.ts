import { useState, useCallback } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getHabitLogs,
  updatePlanTitle,
  syncMentionLinks,
  updatePlanSchedule,
} from "@shared/database";
import {
  syncActionToCalendar,
  syncActionToReminder,
} from "@shared/services/appleSync";
import {
  supportsAppleCalendarSync,
  supportsAppleReminderSync,
} from "@shared/platform/platformCapabilities";
import {
  prompt,
  showActionSheetWithOptions,
} from "@shared/services/platformDialogs";

import {
  getErrorMessage,
  getTodayDate,
  normalizeLocalDateString,
} from "./useActionDetail.helpers";
import { useActionDetailLifecycle } from "./useActionDetail.lifecycle";
import { useActionDetailMetrics } from "./useActionDetail.metrics";

import type {
  AppleSyncAction,
  HabitLike,
  LinkedItem,
  LogRow,
  ParentPlanLike,
  UseActionDetailParams,
  UserLabel,
} from "./useActionDetail.types";

export default function useActionDetail({
  visible,
  onClose,
  habit = null,
  parentPlan = null,
  habitLogs = null,
  linkedItems = [],
  onCheckIn,
  onUpdate,
  onDelete,
  onUpdateParent,
  onUpdateItems,
  isCreateMode = false,
  onCreate,
  initialTime = null,
  initialDate = null,
}: UseActionDetailParams) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [fullLogs, setFullLogs] = useState<LogRow[] | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");

  const [isEditingFreq, setIsEditingFreq] = useState(false);
  const [tempFreqType, setTempFreqType] = useState("none");
  const [tempFreqValue, setTempFreqValue] = useState("");
  const [tempUnit, setTempUnit] = useState("");

  const [showTimePicker, setShowTimePicker] = useState(false);
  const [timeTarget, setTimeTarget] = useState<"start" | "end">("start");
  const [tempStartHour, setTempStartHour] = useState("09");
  const [tempStartMinute, setTempStartMinute] = useState("00");
  const [tempEndHour, setTempEndHour] = useState("10");
  const [tempEndMinute, setTempEndMinute] = useState("00");

  const [timeEnabled, setTimeEnabled] = useState(false);
  const [freqEnabled, setFreqEnabled] = useState(false);

  const [createParent, setCreateParent] = useState<ParentPlanLike | null>(null);
  const [createLinkedItems, setCreateLinkedItems] = useState<LinkedItem[]>([]);
  const initialCreateDate = normalizeLocalDateString(initialDate);
  const [createColorType, setCreateColorType] = useState("pure");
  const [createStartDate, setCreateStartDate] = useState(initialCreateDate);
  const [createEndDate, setCreateEndDate] = useState(initialCreateDate);
  const [createNote, setCreateNote] = useState("");

  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showContextPicker, setShowContextPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState("context");
  const [showDateSection, setShowDateSection] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState<string | null>(null);
  const [locationText, setLocationText] = useState(habit?.location || "");

  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customColorInput, setCustomColorInput] = useState("");
  const [customLabelInput, setCustomLabelInput] = useState("");
  const [userLabels, setUserLabels] = useState<UserLabel[]>([]);
  const [showAddSection, setShowAddSection] = useState(false);

  const [localHabit, setLocalHabit] = useState<HabitLike | null>(habit);
  const [localParent, setLocalParent] = useState<ParentPlanLike | null>(parentPlan);

  const { loadUserLabels } = useActionDetailLifecycle({
    visible,
    isCreateMode,
    habit,
    parentPlan,
    initialTime,
    initialDate,
    setFullLogs,
    setIsEditingTitle,
    setTitleInput,
    setIsEditingFreq,
    setTempFreqType,
    setTempFreqValue,
    setTempUnit,
    setTempStartHour,
    setTempStartMinute,
    setTempEndHour,
    setTempEndMinute,
    setTimeEnabled,
    setFreqEnabled,
    setCreateParent,
    setCreateLinkedItems,
    setCreateColorType,
    setCreateStartDate,
    setCreateEndDate,
    setCreateNote,
    setLocationText,
    setContent,
    setImages,
    setUserLabels,
    setLocalHabit,
    setLocalParent,
  });

  const {
    logs,
    displayParent,
    soul,
    themeColor,
    streak,
    isCheckedToday,
    dailyDuration,
    totalCount,
    completionRate,
    totalHours,
    getDetailedFreqText,
    calculateTotalTimes,
    calculateDuration,
  } = useActionDetailMetrics({
    isCreateMode,
    fullLogs,
    habitLogs,
    createParent,
    localParent,
    createColorType,
    localHabit,
    habit,
    createStartDate,
    createEndDate,
    tempFreqType,
    tempFreqValue,
    tempStartHour,
    tempStartMinute,
    tempEndHour,
    tempEndMinute,
  });

  const handleSaveTime = useCallback(async () => {
    const startTime = `${tempStartHour}:${tempStartMinute}`;
    const endTime = `${tempEndHour}:${tempEndMinute}`;

    if (!isCreateMode && habit?.id) {
      await updatePlanSchedule(habit.id, {
        start_time: startTime,
        end_time: endTime,
      });
      setLocalHabit((previous) =>
        previous
          ? { ...previous, start_time: startTime, end_time: endTime }
          : previous,
      );
      onUpdate?.();

      try {
        const [calendarEnabled, remindersEnabled] = await Promise.all([
          AsyncStorage.getItem("apple_sync_calendar"),
          AsyncStorage.getItem("apple_sync_reminders"),
        ]);
        const today = getTodayDate();
        const updatedAction: AppleSyncAction = {
          ...(localHabit || habit),
          start_time: startTime,
          end_time: endTime,
        };

        if (supportsAppleCalendarSync && calendarEnabled === "true") {
          await syncActionToCalendar(updatedAction, today);
        }
        if (supportsAppleReminderSync && remindersEnabled === "true") {
          await syncActionToReminder(updatedAction, today);
        }
      } catch (syncError) {
        console.warn("Apple sync:", syncError);
      }
    }

    setShowTimePicker(false);
  }, [
    habit,
    isCreateMode,
    localHabit,
    onUpdate,
    tempEndHour,
    tempEndMinute,
    tempStartHour,
    tempStartMinute,
  ]);

  const openTimePicker = useCallback((target: "start" | "end") => {
    setTimeTarget(target);
    setShowTimePicker(true);
  }, []);

  const handleSaveTitle = useCallback(async () => {
    if (isCreateMode || !habit) {
      return;
    }

    if (!titleInput.trim()) {
      Alert.alert("提示", "标题不能为空");
      return;
    }

    if (titleInput.trim() !== habit.title) {
      await updatePlanTitle(habit.id, titleInput.trim());
      await syncMentionLinks(habit.id, habit.type || "habit", content || "");
      onUpdate?.();
    }

    setIsEditingTitle(false);
  }, [content, habit, isCreateMode, onUpdate, titleInput]);

  const handleCreateHabit = useCallback(async () => {
    if (!titleInput.trim()) {
      Alert.alert("提示", "请输入行动标题");
      return;
    }

    if (onCreate) {
      const startTime = timeEnabled ? `${tempStartHour}:${tempStartMinute}` : null;
      const endTime = timeEnabled ? `${tempEndHour}:${tempEndMinute}` : null;
      const finalFreqType = freqEnabled ? tempFreqType : "none";
      const finalFreqValue = freqEnabled ? tempFreqValue : "";
      const projectParentId = createParent?.type === "project" ? createParent.id : null;

      await onCreate(
        titleInput.trim(),
        projectParentId,
        createStartDate,
        createEndDate,
        createNote,
        createColorType,
        tempUnit,
        finalFreqType,
        finalFreqValue,
        createLinkedItems,
        startTime,
        endTime,
      );
    }

    onClose();
  }, [
    createColorType,
    createEndDate,
    createLinkedItems,
    createNote,
    createParent,
    createStartDate,
    freqEnabled,
    onClose,
    onCreate,
    tempEndHour,
    tempEndMinute,
    tempFreqType,
    tempFreqValue,
    tempStartHour,
    tempStartMinute,
    tempUnit,
    timeEnabled,
    titleInput,
  ]);

  const executeCheckIn = useCallback(
    async (value?: number | null, unit?: string | null) => {
      if (!habit?.id || !onCheckIn) {
        return;
      }

      const today = getTodayDate();
      await onCheckIn(habit.id, today, value, unit);
      const refreshedLogs = await getHabitLogs(habit.id);
      setFullLogs((refreshedLogs as LogRow[]) || []);
    },
    [habit?.id, onCheckIn],
  );

  const handleLocalCheckIn = useCallback(() => {
    if (isCreateMode || !onCheckIn || !habit) {
      return;
    }

    const today = getTodayDate();
    const currentLogs =
      fullLogs || (habitLogs ? Array.from(habitLogs).map((date) => ({ date })) : []);
    const isDoneLocally = currentLogs.some((log) => log.date === today);

    if (!isDoneLocally && habit.unit_template) {
      prompt(
        "量化打卡",
        `请输入本次完成的数值 (单位: ${habit.unit_template})`,
        [
          { text: "取消", style: "cancel" },
          {
            text: "确定",
            onPress: (value) =>
              executeCheckIn(value ? parseFloat(value) : null, habit.unit_template),
          },
        ],
        "plain-text",
        "",
      );
      return;
    }

    executeCheckIn();
  }, [executeCheckIn, fullLogs, habit, habitLogs, isCreateMode, onCheckIn]);

  const handleMoreOptions = useCallback(() => {
    if (!habit?.id) {
      return;
    }

    const options = ["取消", "编辑标题", "删除行动"];
    showActionSheetWithOptions(
      { options, destructiveButtonIndex: 2, cancelButtonIndex: 0 },
      (index) => {
        if (index === 1) {
          setIsEditingTitle(true);
          return;
        }

        if (index === 2) {
          Alert.alert("删除", "确定删除该行动吗？", [
            { text: "取消" },
            {
              text: "删除",
              style: "destructive",
              onPress: () => {
                onDelete?.(habit.id);
                onClose();
              },
            },
          ]);
        }
      },
    );
  }, [habit?.id, onClose, onDelete]);

  const handleAppleSync = useCallback(async () => {
    if (!supportsAppleCalendarSync && !supportsAppleReminderSync) {
      Alert.alert("当前平台暂不支持", "系统日历 / 提醒事项同步当前仅在 iOS 提供。");
      return;
    }

    try {
      const [calendarEnabled, remindersEnabled] = await Promise.all([
        AsyncStorage.getItem("apple_sync_calendar"),
        AsyncStorage.getItem("apple_sync_reminders"),
      ]);

      if (
        (!supportsAppleCalendarSync || calendarEnabled !== "true") &&
        (!supportsAppleReminderSync || remindersEnabled !== "true")
      ) {
        Alert.alert("未开启同步", "请在设置页开启 Apple 日历或提醒事项同步");
        return;
      }

      const today = getTodayDate();
      const action = (localHabit || habit) as AppleSyncAction | null;
      if (!action) {
        return;
      }

      let synced = false;
      if (
        supportsAppleCalendarSync &&
        calendarEnabled === "true" &&
        action.start_time &&
        action.end_time
      ) {
        await syncActionToCalendar(action, today);
        synced = true;
      }
      if (supportsAppleReminderSync && remindersEnabled === "true") {
        await syncActionToReminder(action, today);
        synced = true;
      }

      if (synced) {
        Alert.alert("✅ 已同步", "行动已同步到 Apple 日历/提醒事项");
      }
    } catch (error) {
      Alert.alert("同步失败", getErrorMessage(error));
    }
  }, [habit, localHabit]);

  return {
    currentMonth,
    setCurrentMonth,
    fullLogs,
    setFullLogs,
    isEditingTitle,
    setIsEditingTitle,
    titleInput,
    setTitleInput,
    isEditingFreq,
    setIsEditingFreq,
    tempFreqType,
    setTempFreqType,
    tempFreqValue,
    setTempFreqValue,
    tempUnit,
    setTempUnit,
    showTimePicker,
    setShowTimePicker,
    timeTarget,
    setTimeTarget,
    tempStartHour,
    setTempStartHour,
    tempStartMinute,
    setTempStartMinute,
    tempEndHour,
    setTempEndHour,
    tempEndMinute,
    setTempEndMinute,
    createParent,
    setCreateParent,
    createLinkedItems,
    setCreateLinkedItems,
    createColorType,
    setCreateColorType,
    createStartDate,
    setCreateStartDate,
    createEndDate,
    setCreateEndDate,
    createNote,
    setCreateNote,
    showStartDatePicker,
    setShowStartDatePicker,
    showEndDatePicker,
    setShowEndDatePicker,
    showContextPicker,
    setShowContextPicker,
    pickerMode,
    setPickerMode,
    showDateSection,
    setShowDateSection,
    showUnitPicker,
    setShowUnitPicker,
    locationText,
    setLocationText,
    content,
    setContent,
    images,
    setImages,
    showColorPicker,
    setShowColorPicker,
    customColorInput,
    setCustomColorInput,
    customLabelInput,
    setCustomLabelInput,
    userLabels,
    setUserLabels,
    showAddSection,
    setShowAddSection,
    localHabit,
    setLocalHabit,
    localParent,
    setLocalParent,
    timeEnabled,
    setTimeEnabled,
    freqEnabled,
    setFreqEnabled,
    logs,
    displayParent,
    soul,
    themeColor,
    streak,
    isCheckedToday,
    dailyDuration,
    totalCount,
    completionRate,
    totalHours,
    handleSaveTime,
    openTimePicker,
    handleSaveTitle,
    handleCreateHabit,
    handleLocalCheckIn,
    executeCheckIn,
    handleMoreOptions,
    handleAppleSync,
    getDetailedFreqText,
    calculateTotalTimes,
    calculateDuration,
    loadUserLabels,
    linkedItems,
    onUpdateParent,
    onUpdateItems,
  };
}
