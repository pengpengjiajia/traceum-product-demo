/**
 * FocusTimer.js
 * 
 * 专注计时器
 * 设置界面：浅色 token 体系 + 滚轮选时 + 横滑关联行动
 * 计时界面：全屏沉浸 + 圆环进度
 * 完成：自动打卡 + 可选感悟记录
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";

import { saveFocusSession } from "@shared/database";
import { getSoulAttribute } from "@shared/theme/constants";
import { COLOR } from "@shared/theme";
import { formatLocalDate, getTodayDate } from "@shared/utils/date";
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
  const [phase, setPhase] = useState("setup");
  const [mode, setMode] = useState("countdown");
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [note, setNote] = useState("");
  const [pomodoroPreset, setPomodoroPreset] = useState(0);
  const [pomodoroPhase, setPomodoroPhase] = useState("work");
  const [currentSet, setCurrentSet] = useState(1);
  const [retroStart, setRetroStart] = useState(() => {
    const date = new Date();
    date.setMinutes(date.getMinutes() - 30);
    date.setSeconds(0, 0);
    return date;
  });
  const [retroEnd, setRetroEnd] = useState(() => {
    const date = new Date();
    date.setSeconds(0, 0);
    return date;
  });

  const intervalRef = useRef(null);
  const elapsedRef = useRef(0);
  const targetSecondsRef = useRef(25 * 60);
  const modeRef = useRef("countdown");
  const pomodoroPhaseRef = useRef("work");
  const currentSetRef = useRef(1);
  const totalWorkSecondsRef = useRef(0);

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
      setShowNoteInput(false);
      setNote("");
      setPomodoroPhase("work");
      pomodoroPhaseRef.current = "work";
      setCurrentSet(1);
      currentSetRef.current = 1;
      totalWorkSecondsRef.current = 0;

      const firstUnchecked = availableActions.find((action) => !action._isChecked);
      setSelectedAction(firstUnchecked || availableActions[0] || null);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [availableActions, visible]);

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

  const finishSession = useCallback(() => {
    pauseTimer();
    setIsFinished(true);
    setShowNoteInput(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [pauseTimer]);

  const resetAndClose = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = null;
    elapsedRef.current = 0;
    setElapsed(0);
    setIsRunning(false);
    setIsFinished(false);
    setShowNoteInput(false);
    setNote("");
    setPhase("setup");
    onClose();
  }, [onClose]);

  const handleCloseAttempt = useCallback(() => {
    if (isRunning || elapsed > 0) {
      Alert.alert("退出专注？", "当前专注将不会被保存。", [
        { text: "继续专注", style: "cancel" },
        { text: "退出", style: "destructive", onPress: resetAndClose },
      ]);
      return;
    }

    resetAndClose();
  }, [elapsed, isRunning, resetAndClose]);

  const stopTimer = useCallback(() => {
    if (elapsedRef.current < 60) {
      Alert.alert("专注时间太短", "不足 1 分钟，不会记录。", [
        { text: "好的", onPress: resetAndClose },
      ]);
      return;
    }

    Alert.alert("结束专注", `已专注 ${formatTime(elapsedRef.current)}，是否保存？`, [
      { text: "不保存", style: "cancel", onPress: resetAndClose },
      { text: "保存", onPress: finishSession },
    ]);
  }, [finishSession, resetAndClose]);

  const saveAndClose = useCallback(async () => {
    try {
      let duration = elapsedRef.current;
      if (modeRef.current === "pomodoro") {
        duration = totalWorkSecondsRef.current;
        if (pomodoroPhaseRef.current === "work") {
          duration += elapsedRef.current;
        }
      }

      if (duration < 60) {
        resetAndClose();
        return;
      }

      const actionToSave = selectedAction || habit;
      if (actionToSave?.id) {
        const saved = await saveFocusSession(
          actionToSave.id,
          duration,
          modeRef.current !== "stopwatch" ? targetSecondsRef.current : null,
          modeRef.current,
          note.trim() || null,
        );
        if (!saved) {
          throw new Error("saveFocusSession returned null");
        }

        if (onCheckIn) {
          const today = getTodayDate();
          const minutes = Math.round(duration / 60);
          await onCheckIn(actionToSave.id, today, minutes, "min");
        }
      }

      onComplete?.();
      resetAndClose();
    } catch (e) {
      console.error("[FocusTimer] saveAndClose failed:", e);
      Alert.alert("保存失败", "本次专注记录未能保存，请稍后重试。");
    }
  }, [selectedAction, habit, note, onCheckIn, onComplete, resetAndClose]);

  const saveRetroactive = useCallback(async () => {
    try {
      const diffMs = retroEnd.getTime() - retroStart.getTime();
      const durationSeconds = Math.round(diffMs / 1000);
      if (durationSeconds < 60) {
        Alert.alert("时间无效", "补录时段不足 1 分钟。");
        return;
      }

      const actionToSave = selectedAction || habit;
      const dateStr = formatLocalDate(retroStart);

      if (actionToSave?.id) {
        const saved = await saveFocusSession(
          actionToSave.id,
          durationSeconds,
          null,
          "retroactive",
          null,
          dateStr,
        );
        if (!saved) {
          throw new Error("saveFocusSession returned null");
        }

        if (onCheckIn) {
          const minutes = Math.round(durationSeconds / 60);
          await onCheckIn(actionToSave.id, dateStr, minutes, "min");
        }
      }

      onComplete?.();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetAndClose();
    } catch (e) {
      console.error("[FocusTimer] saveRetroactive failed:", e);
      Alert.alert("补录失败", "补录专注记录失败，请稍后重试。");
    }
  }, [retroEnd, retroStart, selectedAction, habit, onCheckIn, onComplete, resetAndClose]);

  const handlePrimaryAction = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (mode === "retroactive") {
      void saveRetroactive();
      return;
    }
    startTimer();
  }, [mode, saveRetroactive, startTimer]);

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
        ? `第 ${currentSet}/${POMODORO_PRESETS[pomodoroPreset].sets} 组 · 专注`
        : `第 ${currentSet}/${POMODORO_PRESETS[pomodoroPreset].sets} 组 · 休息`
      : null;

  const themeColor =
    getSoulAttribute(selectedAction?.color_type || habit?.color_type || "health")?.color ||
    COLOR.action;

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
        retroStart={retroStart}
        retroEnd={retroEnd}
        setRetroStart={setRetroStart}
        setRetroEnd={setRetroEnd}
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
      selectedAction={selectedAction}
      habit={habit}
      displayTime={displayTime}
      mode={mode}
      pomodoroLabel={pomodoroLabel}
      progress={progress}
      themeColor={themeColor}
      showNoteInput={showNoteInput}
      note={note}
      setNote={setNote}
      onCloseAttempt={handleCloseAttempt}
      onPause={pauseTimer}
      onResume={startTimer}
      onFinish={finishSession}
      onStop={stopTimer}
      onSaveAndClose={saveAndClose}
    />
  );
};

export default React.memo(FocusTimer);
