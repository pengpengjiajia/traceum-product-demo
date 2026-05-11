/**
 * FocusTimer.js
 * 
 * 专注计时器
 * 设置界面：浅色 token 体系 + 滚轮选时 + 横滑关联行动
 * 计时界面：全屏沉浸 + 圆环进度
 * 完成：保存专注；未打卡的关联行动只补打卡，不反向取消
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";

import { saveFocusSession } from "@shared/database";
import { getSoulAttribute } from "@shared/theme/constants";
import { COLOR } from "@shared/theme";
import { useLanguage } from "@shared/i18n";
import { getTodayDate } from "@shared/utils/date";
import { POMODORO_PRESETS, formatTime } from "./FocusTimer.constants";
import FocusTimerRunView from "./FocusTimerRunView";
import FocusTimerSetupView from "./FocusTimerSetupView";



// =============================================
// 主组件
// =============================================
const FocusTimer = ({
  visible,
  onClose,
  habit, // 单个行动（兼容旧调用方式）
  actions = [], // 今日行动列表（新）
  onCheckIn,
  onComplete,
}) => {
  const { t } = useLanguage();
  const [phase, setPhase] = useState("setup");
  const [mode, setMode] = useState("countdown");
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [pomodoroPreset, setPomodoroPreset] = useState(0);
  const [pomodoroPhase, setPomodoroPhase] = useState("work");
  const [currentSet, setCurrentSet] = useState(1);

  const intervalRef = useRef(null);
  const elapsedRef = useRef(0);
  const targetSecondsRef = useRef(25 * 60);
  const modeRef = useRef("countdown");
  const pomodoroPhaseRef = useRef("work");
  const currentSetRef = useRef(1);
  const totalWorkSecondsRef = useRef(0);
  const saveAndCloseRef = useRef(null);
  const isSavingRef = useRef(false);

  const availableActions = useMemo(() => {
    if (actions.length > 0) {
      return actions;
    }
    if (habit) {
      return [habit];
    }
    return [];
  }, [actions, habit]);

  useEffect(() => {
    if (visible) {
      setPhase("setup");
      setElapsed(0);
      elapsedRef.current = 0;
      setIsRunning(false);
      setIsFinished(false);
      setPomodoroPhase("work");
      pomodoroPhaseRef.current = "work";
      setCurrentSet(1);
      currentSetRef.current = 1;
      totalWorkSecondsRef.current = 0;
      setSelectedAction(null);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || !selectedAction?.id) {
      return;
    }

    const stillAvailable = availableActions.some(
      (action) => action.id === selectedAction.id,
    );
    if (!stillAvailable) {
      setSelectedAction(null);
    }
  }, [availableActions, selectedAction, visible]);

  useEffect(() => {
    if (mode === "pomodoro") {
      const preset = POMODORO_PRESETS[pomodoroPreset];
      targetSecondsRef.current =
        pomodoroPhase === "work" ? preset.work * 60 : preset.rest * 60;
      return;
    }

    targetSecondsRef.current = targetMinutes * 60;
  }, [mode, pomodoroPhase, pomodoroPreset, targetMinutes]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const targetSeconds =
    mode === "pomodoro"
      ? pomodoroPhase === "work"
        ? POMODORO_PRESETS[pomodoroPreset].work * 60
        : POMODORO_PRESETS[pomodoroPreset].rest * 60
      : targetMinutes * 60;

  const advancePomodoroPhase = useCallback(() => {
    const preset = POMODORO_PRESETS[pomodoroPreset];
    const phaseNow = pomodoroPhaseRef.current;
    const currentLoop = currentSetRef.current;

    if (phaseNow === "work") {
      totalWorkSecondsRef.current += preset.work * 60;
      if (currentLoop >= preset.sets) {
        return true;
      }

      pomodoroPhaseRef.current = "rest";
      setPomodoroPhase("rest");
      targetSecondsRef.current = preset.rest * 60;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      currentSetRef.current += 1;
      setCurrentSet(currentSetRef.current);
      pomodoroPhaseRef.current = "work";
      setPomodoroPhase("work");
      targetSecondsRef.current = preset.work * 60;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    elapsedRef.current = 0;
    setElapsed(0);
    return false;
  }, [pomodoroPreset]);

  const startTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setPhase("running");
    setIsRunning(true);

    intervalRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);

      const currentMode = modeRef.current;
      if (currentMode === "countdown" && elapsedRef.current >= targetSecondsRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setIsRunning(false);
        setIsFinished(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        void saveAndCloseRef.current?.(targetSecondsRef.current);
      } else if (
        currentMode === "pomodoro" &&
        elapsedRef.current >= targetSecondsRef.current
      ) {
        const finishedAll = advancePomodoroPhase();
        if (finishedAll) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          setIsRunning(false);
          setIsFinished(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          void saveAndCloseRef.current?.(totalWorkSecondsRef.current);
        }
      }
    }, 1000);
  }, [advancePomodoroPhase]);

  const pauseTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const resetAndClose = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = null;
    elapsedRef.current = 0;
    setElapsed(0);
    setIsRunning(false);
    setIsFinished(false);
    setPhase("setup");
    isSavingRef.current = false;
    onClose();
  }, [onClose]);

  const stopTimer = useCallback(() => {
    if (elapsedRef.current < 60) {
      resetAndClose();
      return;
    }

    Alert.alert(
      t("planning.focus.exitTitle", "退出专注？"),
      t("planning.focus.exitMessage", "当前专注将不会被保存。"),
      [
        { text: t("planning.focus.continueFocus", "继续专注"), style: "cancel" },
        {
          text: t("planning.focus.discard", "不保存"),
          style: "destructive",
          onPress: resetAndClose,
        },
        {
          text: t("planning.focus.saveFocus", "保存"),
          onPress: () => {
            void saveAndCloseRef.current?.();
          },
        },
      ],
    );
  }, [resetAndClose, t]);

  const saveAndClose = useCallback(async (durationOverride = null) => {
    if (isSavingRef.current) {
      return;
    }

    isSavingRef.current = true;

    try {
      let duration = durationOverride ?? elapsedRef.current;
      if (durationOverride == null && modeRef.current === "pomodoro") {
        duration = totalWorkSecondsRef.current;
        if (pomodoroPhaseRef.current === "work") {
          duration += elapsedRef.current;
        }
      }

      if (duration < 60) {
        resetAndClose();
        return;
      }

      const actionToSave = selectedAction;
      let targetDurationForSave = null;
      if (modeRef.current === "pomodoro") {
        const preset = POMODORO_PRESETS[pomodoroPreset];
        targetDurationForSave = preset.work * preset.sets * 60;
      } else if (modeRef.current !== "stopwatch") {
        targetDurationForSave = targetSecondsRef.current;
      }

      const saved = await saveFocusSession(
        actionToSave?.id ?? null,
        duration,
        targetDurationForSave,
        modeRef.current,
        null,
      );
      if (!saved) {
        throw new Error("saveFocusSession returned null");
      }

      if (actionToSave?.id) {
        if (onCheckIn) {
          const today = getTodayDate();
          try {
            const checkInResult = await onCheckIn(actionToSave.id, today, {
              source: "focusTimer",
              ensureOnly: true,
            });
            if (checkInResult?.error) {
              console.warn("[FocusTimer] ensure check-in returned error:", checkInResult);
            }
          } catch (checkInError) {
            console.warn("[FocusTimer] ensure check-in failed:", checkInError);
          }
        }
      }

      // 询问用户是否需要记录
      Alert.alert(
        t("planning.focus.recordTitle", "专注完成"),
        t("planning.focus.recordMessage", "是否需要记录一下？"),
        [
          {
            text: t("planning.focus.noRecord", "不用了"),
            style: "cancel",
            onPress: () => {
              onComplete?.({ savedSession: saved, action: actionToSave, wantsRecord: false });
              resetAndClose();
            },
          },
          {
            text: t("planning.focus.goRecord", "去记录"),
            onPress: () => {
              onComplete?.({ savedSession: saved, action: actionToSave, wantsRecord: true });
              resetAndClose();
            },
          },
        ],
      );
    } catch (e) {
      console.error("[FocusTimer] saveAndClose failed:", e);
      isSavingRef.current = false;
      Alert.alert(
        t("planning.detail.saveFailedTitle", "保存失败"),
        t("planning.focus.saveFocusFailedMessage", "本次专注记录未能保存，请稍后重试。"),
      );
    }
  }, [selectedAction, onCheckIn, onComplete, pomodoroPreset, resetAndClose, t]);

  useEffect(() => {
    saveAndCloseRef.current = saveAndClose;
  }, [saveAndClose]);

  const handlePrimaryAction = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startTimer();
  }, [startTimer]);

  const displayTime =
    mode === "stopwatch"
      ? formatTime(elapsed)
      : formatTime(Math.max(0, targetSeconds - elapsed));

  const progress =
    mode === "stopwatch"
      ? Math.min(1, elapsed / 3600)
      : Math.min(1, elapsed / Math.max(1, targetSeconds));

  const pomodoroLabel =
    mode === "pomodoro"
      ? pomodoroPhase === "work"
        ? t("planning.focus.pomodoroWorkLabel", "第 {{current}}/{{total}} 组 · 专注", {
            current: currentSet,
            total: POMODORO_PRESETS[pomodoroPreset].sets,
          })
        : t("planning.focus.pomodoroRestLabel", "第 {{current}}/{{total}} 组 · 休息", {
            current: currentSet,
            total: POMODORO_PRESETS[pomodoroPreset].sets,
          })
      : null;

  const themeColor =
    selectedAction ? getSoulAttribute(selectedAction.color_type)?.color || COLOR.action : COLOR.icon;

  if (phase === "setup") {
    return (
      <FocusTimerSetupView
        visible={visible}
        mode={mode}
        setMode={setMode}
        targetMinutes={targetMinutes}
        setTargetMinutes={setTargetMinutes}
        pomodoroPreset={pomodoroPreset}
        setPomodoroPreset={setPomodoroPreset}
        availableActions={availableActions}
        selectedAction={selectedAction}
        setSelectedAction={setSelectedAction}
        themeColor={themeColor}
        onPrimaryAction={handlePrimaryAction}
        onClose={resetAndClose}
      />
    );
  }

  return (
    <FocusTimerRunView
      visible={visible}
      isRunning={isRunning}
      elapsed={elapsed}
      isFinished={isFinished}
      displayTime={displayTime}
      mode={mode}
      pomodoroLabel={pomodoroLabel}
      progress={progress}
      onPause={pauseTimer}
      onResume={startTimer}
      onStop={stopTimer}
    />
  );
};

export default React.memo(FocusTimer);
