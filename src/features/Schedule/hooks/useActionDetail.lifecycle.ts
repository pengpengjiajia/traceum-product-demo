import { useCallback, useEffect, useRef } from "react";
import { Alert } from "react-native";
import { useLanguage } from "@shared/i18n/LanguageContext";
import {
  getCustomColorLabels,
  getHabitLogs,
  getPlanById,
} from "@shared/database";

import {
  normalizeLocalDateString,
  parseImageList,
} from "./useActionDetail.helpers";

import type {
  HabitLike,
  LinkedItem,
  LogRow,
  ParentPlanLike,
  UserLabel,
} from "./useActionDetail.types";
import type { Dispatch, SetStateAction } from "react";

type UseActionDetailLifecycleParams = {
  visible: boolean;
  isCreateMode: boolean;
  habit: HabitLike | null;
  parentPlan: ParentPlanLike | null;
  initialTime: string | null;
  initialDate: string | null;
  initialTitle: string | null;
  defaultActionTitle: string;
  initialContent: string | null;
  initialImages: string[] | string | null;
  setFullLogs: Dispatch<SetStateAction<LogRow[] | null>>;
  setIsEditingTitle: Dispatch<SetStateAction<boolean>>;
  setTitleInput: Dispatch<SetStateAction<string>>;
  setIsEditingFreq: Dispatch<SetStateAction<boolean>>;
  setTempFreqType: Dispatch<SetStateAction<string>>;
  setTempFreqValue: Dispatch<SetStateAction<string>>;
  setTempStartHour: Dispatch<SetStateAction<string>>;
  setTempStartMinute: Dispatch<SetStateAction<string>>;
  setTempEndHour: Dispatch<SetStateAction<string>>;
  setTempEndMinute: Dispatch<SetStateAction<string>>;
  setTimeEnabled: Dispatch<SetStateAction<boolean>>;
  setFreqEnabled: Dispatch<SetStateAction<boolean>>;
  setCreateParent: Dispatch<SetStateAction<ParentPlanLike | null>>;
  setCreateLinkedItems: Dispatch<SetStateAction<LinkedItem[]>>;
  setCreateColorType: Dispatch<SetStateAction<string>>;
  setCreateStartDate: Dispatch<SetStateAction<string>>;
  setCreateEndDate: Dispatch<SetStateAction<string>>;
  setCreateNote: Dispatch<SetStateAction<string>>;
  setLocationText: Dispatch<SetStateAction<string>>;
  setContent: Dispatch<SetStateAction<string>>;
  setImages: Dispatch<SetStateAction<string[]>>;
  setUserLabels: Dispatch<SetStateAction<UserLabel[]>>;
  setLocalHabit: Dispatch<SetStateAction<HabitLike | null>>;
  setLocalParent: Dispatch<SetStateAction<ParentPlanLike | null>>;
};

const syncCreateModeTime = ({
  initialTime,
  setTempStartHour,
  setTempStartMinute,
  setTempEndHour,
  setTempEndMinute,
}: {
  initialTime: string | null;
  setTempStartHour: Dispatch<SetStateAction<string>>;
  setTempStartMinute: Dispatch<SetStateAction<string>>;
  setTempEndHour: Dispatch<SetStateAction<string>>;
  setTempEndMinute: Dispatch<SetStateAction<string>>;
}) => {
  if (!initialTime) {
    setTempStartHour("09");
    setTempStartMinute("00");
    setTempEndHour("10");
    setTempEndMinute("00");
    return;
  }

  const [hour, minute] = initialTime.split(":");
  const safeHour = hour || "09";
  const safeMinute = minute || "00";
  const endHour = (parseInt(safeHour, 10) + 1) % 24;

  setTempStartHour(safeHour);
  setTempStartMinute(safeMinute);
  setTempEndHour(endHour.toString().padStart(2, "0"));
  setTempEndMinute(safeMinute);
};

const resolveActionProjectParent = (parentPlan: ParentPlanLike | null) =>
  parentPlan?.type === "project" ? parentPlan : null;

const normalizeInitialImages = (value: string[] | string | null): string[] => {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }
  return parseImageList(value || null);
};

const initializeCreateMode = ({
  parentPlan,
  initialTime,
  initialDate,
  initialTitle,
  defaultActionTitle,
  initialContent,
  initialImages,
  setTitleInput,
  setTempFreqType,
  setTempFreqValue,
  setCreateParent,
  setCreateLinkedItems,
  setCreateColorType,
  setCreateStartDate,
  setCreateEndDate,
  setCreateNote,
  setIsEditingTitle,
  setIsEditingFreq,
  setLocalHabit,
  setFullLogs,
  setContent,
  setImages,
  setLocationText,
  setTimeEnabled,
  setFreqEnabled,
  setTempStartHour,
  setTempStartMinute,
  setTempEndHour,
  setTempEndMinute,
}: Pick<
  UseActionDetailLifecycleParams,
  | "parentPlan"
  | "initialTime"
  | "initialDate"
  | "initialTitle"
  | "defaultActionTitle"
  | "initialContent"
  | "initialImages"
  | "setTitleInput"
  | "setTempFreqType"
  | "setTempFreqValue"
  | "setCreateParent"
  | "setCreateLinkedItems"
  | "setCreateColorType"
  | "setCreateStartDate"
  | "setCreateEndDate"
  | "setCreateNote"
  | "setIsEditingTitle"
  | "setIsEditingFreq"
  | "setLocalHabit"
  | "setFullLogs"
  | "setContent"
  | "setImages"
  | "setLocationText"
  | "setTimeEnabled"
  | "setFreqEnabled"
  | "setTempStartHour"
  | "setTempStartMinute"
  | "setTempEndHour"
  | "setTempEndMinute"
>) => {
  const createDate = normalizeLocalDateString(initialDate);
  const projectParent = resolveActionProjectParent(parentPlan);

  setTitleInput((initialTitle || "").trim());
  setTempFreqType("none");
  setTempFreqValue("");
  setCreateParent(projectParent);
  setCreateLinkedItems([]);
  setCreateColorType(projectParent?.color_type || "pure");
  setCreateStartDate(createDate);
  setCreateEndDate(createDate);
  setCreateNote(initialContent || "");
  setIsEditingTitle(true);
  setIsEditingFreq(false);
  setLocalHabit({
    id: "create_habit_preview",
    type: "habit",
    title: (initialTitle || "").trim() || defaultActionTitle,
    color_type: projectParent?.color_type || "pure",
  });
  setFullLogs([]);
  setContent(initialContent || "");
  setImages(normalizeInitialImages(initialImages));
  setLocationText("");
  setTimeEnabled(Boolean(initialTime));
  setFreqEnabled(false);

  syncCreateModeTime({
    initialTime,
    setTempStartHour,
    setTempStartMinute,
    setTempEndHour,
    setTempEndMinute,
  });
};

const syncEditModeTime = ({
  habit,
  setTempStartHour,
  setTempStartMinute,
  setTempEndHour,
  setTempEndMinute,
}: {
  habit: HabitLike;
  setTempStartHour: Dispatch<SetStateAction<string>>;
  setTempStartMinute: Dispatch<SetStateAction<string>>;
  setTempEndHour: Dispatch<SetStateAction<string>>;
  setTempEndMinute: Dispatch<SetStateAction<string>>;
}) => {
  if (habit.start_time) {
    const [hour, minute] = habit.start_time.split(":");
    setTempStartHour(hour || "09");
    setTempStartMinute(minute || "00");
  } else {
    setTempStartHour("09");
    setTempStartMinute("00");
  }

  if (habit.end_time) {
    const [hour, minute] = habit.end_time.split(":");
    setTempEndHour(hour || "10");
    setTempEndMinute(minute || "00");
    return;
  }

  setTempEndHour("10");
  setTempEndMinute("00");
};

export const useActionDetailLifecycle = ({
  visible,
  isCreateMode,
  habit,
  parentPlan,
  initialTime,
  initialDate,
  initialTitle,
  defaultActionTitle,
  initialContent,
  initialImages,
  setFullLogs,
  setIsEditingTitle,
  setTitleInput,
  setIsEditingFreq,
  setTempFreqType,
  setTempFreqValue,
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
}: UseActionDetailLifecycleParams) => {
  const { t } = useLanguage();
  const lastDetailKeyRef = useRef<string | null>(null);
  const loadUserLabels = useCallback(async () => {
    try {
      const rows = (await getCustomColorLabels()) as UserLabel[] | null;
      setUserLabels(rows || []);
    } catch (e) {
      console.error("useActionDetailLifecycle loadUserLabels failed:", e);
      setUserLabels([]);
      if (visible) {
        Alert.alert(
          t("common.loadingFailed", "加载失败"),
          t("planning.detail.colorLabelsLoadFailed", "颜色标签暂时无法读取，请稍后再试。"),
        );
      }
    }
  }, [setUserLabels, t, visible]);

  useEffect(() => {
    void loadUserLabels();
  }, [loadUserLabels]);

  useEffect(() => {
    let isCancelled = false;
    if (!visible) {
      lastDetailKeyRef.current = null;
      return () => {
        isCancelled = true;
      };
    }
    const detailKey = isCreateMode
      ? `create:${parentPlan?.id || "inbox"}:${initialDate || ""}:${initialTime || ""}:${initialTitle || ""}`
      : habit?.id
        ? `habit:${habit.id}`
        : "empty";
    const shouldResetTransientPanels = lastDetailKeyRef.current !== detailKey;
    lastDetailKeyRef.current = detailKey;

    const syncVisibleState = async () => {
      try {
        if (isCreateMode) {
          initializeCreateMode({
            parentPlan,
            initialTime,
            initialDate,
            initialTitle,
            defaultActionTitle,
            initialContent,
            initialImages,
            setTitleInput,
            setTempFreqType,
            setTempFreqValue,
            setCreateParent,
            setCreateLinkedItems,
            setCreateColorType,
            setCreateStartDate,
            setCreateEndDate,
            setCreateNote,
            setIsEditingTitle,
            setIsEditingFreq,
            setLocalHabit,
            setFullLogs,
            setContent,
            setImages,
            setLocationText,
            setTimeEnabled,
            setFreqEnabled,
            setTempStartHour,
            setTempStartMinute,
            setTempEndHour,
            setTempEndMinute,
          });
          return;
        }

        const projectParent = resolveActionProjectParent(parentPlan);

        setLocalHabit(habit);
        if (!habit) {
          setLocalParent(projectParent);
          return;
        }

        setTitleInput(habit.title);
        setTempFreqType(habit.frequency_type || "none");
        setTempFreqValue(habit.frequency_value || "");
        setIsEditingTitle(false);
        if (shouldResetTransientPanels) {
          setIsEditingFreq(false);
        }

        if (projectParent) {
          setLocalParent(projectParent);
        } else if (habit.parent_id) {
          const plan = await getPlanById(habit.parent_id);
          if (!isCancelled) {
            setLocalParent(resolveActionProjectParent(plan as ParentPlanLike | null));
          }
        } else {
          setLocalParent(null);
        }

        setContent(habit.content || "");
        setLocationText(habit.location || "");
        setTimeEnabled(Boolean(habit.start_time));
        setFreqEnabled(Boolean(habit.frequency_type && habit.frequency_type !== "none"));
        setImages(parseImageList(habit.images));

        syncEditModeTime({
          habit,
          setTempStartHour,
          setTempStartMinute,
          setTempEndHour,
          setTempEndMinute,
        });
      } catch (e) {
        console.error("useActionDetailLifecycle syncVisibleState failed:", e);
        if (!isCancelled && visible) {
          Alert.alert(
            t("common.loadingFailed", "加载失败"),
            t("planning.detail.actionDetailLoadFailed", "行动详情暂时无法完整打开，请稍后再试。"),
          );
        }
      }
    };

    void syncVisibleState();

    return () => {
      isCancelled = true;
    };
  }, [
    habit,
    defaultActionTitle,
    initialDate,
    initialImages,
    initialContent,
    initialTitle,
    initialTime,
    isCreateMode,
    parentPlan,
    setContent,
    setCreateColorType,
    setCreateEndDate,
    setCreateLinkedItems,
    setCreateNote,
    setCreateParent,
    setCreateStartDate,
    setFreqEnabled,
    setFullLogs,
    setImages,
    setIsEditingFreq,
    setIsEditingTitle,
    setLocalHabit,
    setLocalParent,
    setLocationText,
    setTempEndHour,
    setTempEndMinute,
    setTempFreqType,
    setTempFreqValue,
    setTempStartHour,
    setTempStartMinute,
    setTimeEnabled,
    setTitleInput,
    t,
    visible,
  ]);

  useEffect(() => {
    let isCancelled = false;

    const loadLogs = async () => {
      if (!visible || isCreateMode || !habit?.id) {
        return;
      }

      try {
        const rows = await getHabitLogs(habit.id);
        if (!isCancelled) {
          setFullLogs((rows as LogRow[]) || []);
        }
      } catch (e) {
        console.error("useActionDetailLifecycle loadLogs failed:", e);
        if (!isCancelled) {
          setFullLogs([]);
        }
        if (!isCancelled && visible) {
          Alert.alert(
            t("common.loadingFailed", "加载失败"),
            t("planning.detail.actionLogsLoadFailed", "行动记录暂时无法读取，请稍后再试。"),
          );
        }
      }
    };

    void loadLogs();

    return () => {
      isCancelled = true;
    };
  }, [visible, habit?.id, isCreateMode, setFullLogs, t]);

  return { loadUserLabels };
};
