/**
 * useActionDurationScrub — 行动时长横向 Scrubber
 *
 * 只负责一件事：横向拖动选择本次投入时长，松手后提交。
 * 点击、取消打卡、情绪展示都不能混进手势判定里。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder } from "react-native";
import * as Haptics from "expo-haptics";
import { updateHabitMood } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

const AXIS_LOCK_PX = 6;
const AXIS_LOCK_RATIO = 1.15;
const DEFAULT_MAX_MINUTES = 60;
const COMMIT_FEEDBACK_FADE_MS = 720;
const SCRUB_PRESS_SUPPRESS_MS = 900;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function getMaxMinutes(action) {
  if (action?.planned_minutes && action.planned_minutes > 0) {
    return action.planned_minutes;
  }

  if (action?.duration_minutes && action.duration_minutes > 0) {
    return action.duration_minutes;
  }

  if (action?.start_time && action?.end_time) {
    const [startH, startM] = action.start_time.split(":").map(Number);
    const [endH, endM] = action.end_time.split(":").map(Number);
    const duration = endH * 60 + endM - (startH * 60 + startM);
    if (duration > 0) return duration;
  }

  return DEFAULT_MAX_MINUTES;
}

function getStepMinutes(maxMinutes) {
  if (maxMinutes <= 15) return 1;
  if (maxMinutes <= 45) return 5;
  return 10;
}

export default function useActionDurationScrub({
  action,
  checked,
  selectedDate,
  onEnergyFill,
  onScrollLock,
}) {
  const scrubX = useRef(new Animated.Value(0)).current;
  const trackWidthRef = useRef(0);
  const gestureWidthRef = useRef(0);
  const startRatioRef = useRef(0);
  const activeRef = useRef(false);
  const currentMinutesRef = useRef(0);
  const lastTickRef = useRef(null);
  const moodTimerRef = useRef(null);
  const suppressPressUntilRef = useRef(0);

  const maxMinutes = useMemo(() => getMaxMinutes(action), [action]);
  const stepMinutes = useMemo(() => getStepMinutes(maxMinutes), [maxMinutes]);

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [displayMinutes, setDisplayMinutes] = useState(0);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const moodFade = useRef(new Animated.Value(0)).current;

  const setScrubRatio = useCallback(
    (ratio) => {
      const width = trackWidthRef.current || gestureWidthRef.current || 1;
      scrubX.setValue(clamp(ratio, 0, 1) * width);
    },
    [scrubX],
  );

  const suppressPressForGesture = useCallback(() => {
    suppressPressUntilRef.current = Date.now() + SCRUB_PRESS_SUPPRESS_MS;
  }, []);

  const shouldSuppressPress = useCallback(
    () => activeRef.current || Date.now() < suppressPressUntilRef.current,
    [],
  );

  const setPreviewFromRatio = useCallback(
    (ratio) => {
      const rawMinutes = clamp(ratio, 0, 1) * maxMinutes;
      const rounded =
        rawMinutes < stepMinutes * 0.5
          ? 0
          : clamp(
              Math.max(stepMinutes, Math.round(rawMinutes / stepMinutes) * stepMinutes),
              stepMinutes,
              maxMinutes,
            );
      const nextRatio = maxMinutes > 0 ? rounded / maxMinutes : 0;

      currentMinutesRef.current = rounded;
      setDisplayMinutes(rounded);
      setScrubRatio(nextRatio);

      if (lastTickRef.current !== rounded) {
        lastTickRef.current = rounded;
        Haptics.selectionAsync();
      }
    },
    [maxMinutes, setScrubRatio, stepMinutes],
  );

  const beginScrub = useCallback(
    (gestureState) => {
      if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
      suppressPressForGesture();
      activeRef.current = true;
      const initialMinutes = checked ? maxMinutes : 0;
      const initialRatio = initialMinutes / maxMinutes;
      startRatioRef.current = initialRatio;
      currentMinutesRef.current = initialMinutes;
      lastTickRef.current = initialMinutes;

      setIsScrubbing(true);
      setShowMoodPicker(false);
      moodFade.setValue(0);
      onScrollLock?.(true);
      setPreviewFromRatio(initialRatio + gestureState.dx / Math.max(gestureWidthRef.current, 1));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [checked, maxMinutes, moodFade, onScrollLock, setPreviewFromRatio, suppressPressForGesture],
  );

  const finishScrub = useCallback(async () => {
    onScrollLock?.(false);
    if (!activeRef.current) return;

    suppressPressForGesture();
    activeRef.current = false;
    const minutes = currentMinutesRef.current;
    setIsScrubbing(false);

    if (minutes > 0) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const commitResult = await onEnergyFill?.(action.id, minutes, action);
        if (commitResult === false || commitResult?.cancelled) {
          setDisplayMinutes(0);
          setScrubRatio(0);
          return;
        }
        setShowMoodPicker(true);
        moodFade.setValue(1);
        if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
        Animated.timing(moodFade, {
          toValue: 0,
          duration: COMMIT_FEEDBACK_FADE_MS,
          useNativeDriver: false,
        }).start(() => {
          setShowMoodPicker(false);
          setDisplayMinutes(0);
          setScrubRatio(0);
        });
      } catch (error) {
        console.error("Action duration scrub commit failed:", error);
      }
    } else {
      setDisplayMinutes(0);
      setScrubRatio(0);
    }
  }, [action, moodFade, onEnergyFill, onScrollLock, setScrubRatio, suppressPressForGesture]);

  const cancelScrub = useCallback(() => {
    onScrollLock?.(false);
    suppressPressForGesture();
    activeRef.current = false;
    setIsScrubbing(false);
    setShowMoodPicker(false);
    moodFade.setValue(0);
    setDisplayMinutes(0);
    setScrubRatio(0);
  }, [moodFade, onScrollLock, setScrubRatio, suppressPressForGesture]);

  const shouldClaimHorizontal = useCallback((gestureState) => {
    const absDx = Math.abs(gestureState.dx);
    const absDy = Math.abs(gestureState.dy);
    const shouldClaim = absDx > AXIS_LOCK_PX && absDx > absDy * AXIS_LOCK_RATIO;
    if (shouldClaim) {
      suppressPressForGesture();
    }
    return shouldClaim;
  }, [suppressPressForGesture]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          shouldClaimHorizontal(gestureState),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          shouldClaimHorizontal(gestureState),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (_, gestureState) => {
          beginScrub(gestureState);
        },
        onPanResponderMove: (_, gestureState) => {
          if (!activeRef.current) return;
          const width = Math.max(gestureWidthRef.current, 1);
          setPreviewFromRatio(startRatioRef.current + gestureState.dx / width);
        },
        onPanResponderRelease: () => {
          finishScrub();
        },
        onPanResponderTerminate: () => {
          cancelScrub();
        },
      }),
    [beginScrub, cancelScrub, finishScrub, setPreviewFromRatio, shouldClaimHorizontal],
  );

  const onGestureLayout = useCallback((event) => {
    gestureWidthRef.current = event.nativeEvent.layout.width;
  }, []);

  const onScrubLayout = useCallback(
    (event) => {
      trackWidthRef.current = event.nativeEvent.layout.width;
      if (displayMinutes > 0) {
        setScrubRatio(displayMinutes / maxMinutes);
      }
    },
    [displayMinutes, maxMinutes, setScrubRatio],
  );

  const handleMoodSelect = useCallback(
    async (mood) => {
      if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
      const dateStr = selectedDate || getTodayDate();
      try {
        await updateHabitMood(action.id, dateStr, mood);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (error) {
        console.error("Action duration mood update failed:", error);
      } finally {
        Animated.timing(moodFade, {
          toValue: 0,
          duration: 160,
          useNativeDriver: false,
        }).start(() => setShowMoodPicker(false));
      }
    },
    [action.id, moodFade, selectedDate],
  );

  useEffect(
    () => () => {
      if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
    },
    [],
  );

  return {
    panHandlers: panResponder.panHandlers,
    onGestureLayout,
    onScrubLayout,
    scrubX,
    isScrubbing,
    displayMinutes,
    maxMinutes,
    showMoodPicker,
    moodFade,
    handleMoodSelect,
    shouldSuppressPress,
  };
}
