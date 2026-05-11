/**
 * useActionDurationScrub — 行动时长横向 Scrubber
 *
 * 只负责一件事：横向拖动选择本次投入时长，松手后提交。
 * 横滑没有“完成”语义；无论行动是否有开始时间，都只显示/提交分钟。
 * 每次横滑从手指按下位置换算初始分钟，不复用完成态或已提交进度。
 * 点击、取消打卡、提交反馈都不能混进手势判定里。
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { Animated, PanResponder } from "react-native";
import * as Haptics from "expo-haptics";
import { getActionDurationMinutes } from "../utils/actionTime";

const AXIS_LOCK_PX = 6;
const AXIS_LOCK_RATIO = 1.15;
const SCRUB_STEP_MINUTES = 5;
const DEFAULT_MAX_MINUTES = 60;
const COMMIT_FEEDBACK_FADE_MS = 720;
const SCRUB_PRESS_SUPPRESS_MS = 900;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function getRoundedMinutesFromRatio(ratio, maxMinutes, stepMinutes) {
  const rawMinutes = clamp(ratio, 0, 1) * maxMinutes;
  const minimumStep = Math.min(stepMinutes, maxMinutes);

  if (rawMinutes < minimumStep * 0.5) {
    return 0;
  }

  return clamp(
    Math.max(minimumStep, Math.round(rawMinutes / stepMinutes) * stepMinutes),
    minimumStep,
    maxMinutes,
  );
}

function getMaxMinutes(action) {
  if (action?.planned_minutes && action.planned_minutes > 0) {
    return action.planned_minutes;
  }

  if (action?.duration_minutes && action.duration_minutes > 0) {
    return action.duration_minutes;
  }

  const anchoredDuration = getActionDurationMinutes(action);
  if (anchoredDuration > 0) return anchoredDuration;

  return DEFAULT_MAX_MINUTES;
}

export default function useActionDurationScrub({
  action,
  onEnergyFill,
  onScrollLock,
  scrubDisabled = false,
}) {
  const scrubX = useRef(new Animated.Value(0)).current;
  const trackWidthRef = useRef(0);
  const gestureWidthRef = useRef(0);
  const startRatioRef = useRef(0);
  const activeRef = useRef(false);
  const currentMinutesRef = useRef(0);
  const lastTickRef = useRef(null);
  const suppressPressUntilRef = useRef(0);

  const maxMinutes = useMemo(() => getMaxMinutes(action), [action]);
  const stepMinutes = SCRUB_STEP_MINUTES;

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [displayMinutes, setDisplayMinutes] = useState(0);
  const [commitFeedbackVisible, setCommitFeedbackVisible] = useState(false);
  const commitFeedbackFade = useRef(new Animated.Value(0)).current;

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
      const rounded = getRoundedMinutesFromRatio(ratio, maxMinutes, stepMinutes);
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

  const resolveGestureStartRatio = useCallback((event, gestureState) => {
    const width = Math.max(gestureWidthRef.current || trackWidthRef.current || 1, 1);
    const locationX = event?.nativeEvent?.locationX;
    if (!Number.isFinite(locationX)) {
      return 0;
    }

    const gestureDx = Number.isFinite(gestureState?.dx) ? gestureState.dx : 0;
    return clamp((locationX - gestureDx) / width, 0, 1);
  }, []);

  const beginScrub = useCallback(
    (event, gestureState) => {
      suppressPressForGesture();
      activeRef.current = true;
      const width = Math.max(gestureWidthRef.current || trackWidthRef.current || 1, 1);
      const initialRatio = resolveGestureStartRatio(event, gestureState);
      const initialMinutes = getRoundedMinutesFromRatio(initialRatio, maxMinutes, stepMinutes);
      startRatioRef.current = initialRatio;
      currentMinutesRef.current = initialMinutes;
      lastTickRef.current = initialMinutes;

      setIsScrubbing(true);
      setCommitFeedbackVisible(false);
      commitFeedbackFade.setValue(0);
      onScrollLock?.(true);
      setPreviewFromRatio(initialRatio + gestureState.dx / width);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [commitFeedbackFade, maxMinutes, onScrollLock, resolveGestureStartRatio, setPreviewFromRatio, stepMinutes, suppressPressForGesture],
  );

  const finishScrub = useCallback(async () => {
    onScrollLock?.(false);
    if (!activeRef.current) return;

    suppressPressForGesture();
    activeRef.current = false;
    const minutes = currentMinutesRef.current;
    setIsScrubbing(false);

    if (minutes <= 0) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await onEnergyFill?.(action.id, 0, action);
      } catch (error) {
        console.error("Action duration scrub cancel failed:", error);
      } finally {
        setDisplayMinutes(0);
        setScrubRatio(0);
      }
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const commitResult = await onEnergyFill?.(action.id, minutes, action);
      if (commitResult === false || commitResult?.cancelled) {
        setDisplayMinutes(0);
        setScrubRatio(0);
        return;
      }
      setCommitFeedbackVisible(true);
      commitFeedbackFade.setValue(1);
      Animated.timing(commitFeedbackFade, {
        toValue: 0,
        duration: COMMIT_FEEDBACK_FADE_MS,
        useNativeDriver: false,
      }).start(() => {
        setCommitFeedbackVisible(false);
        setDisplayMinutes(0);
        setScrubRatio(0);
      });
    } catch (error) {
      console.error("Action duration scrub commit failed:", error);
    }
  }, [action, commitFeedbackFade, onEnergyFill, onScrollLock, setScrubRatio, suppressPressForGesture]);

  const cancelScrub = useCallback(() => {
    onScrollLock?.(false);
    suppressPressForGesture();
    activeRef.current = false;
    setIsScrubbing(false);
    setCommitFeedbackVisible(false);
    commitFeedbackFade.setValue(0);
    setDisplayMinutes(0);
    setScrubRatio(0);
  }, [commitFeedbackFade, onScrollLock, setScrubRatio, suppressPressForGesture]);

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
          !scrubDisabled && shouldClaimHorizontal(gestureState),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          !scrubDisabled && shouldClaimHorizontal(gestureState),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event, gestureState) => {
          beginScrub(event, gestureState);
        },
        onPanResponderMove: (_, gestureState) => {
          if (!activeRef.current) return;
          const width = Math.max(gestureWidthRef.current || trackWidthRef.current || 1, 1);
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

  return {
    panHandlers: panResponder.panHandlers,
    onGestureLayout,
    onScrubLayout,
    scrubX,
    isScrubbing,
    displayMinutes,
    maxMinutes,
    commitFeedbackVisible,
    commitFeedbackFade,
    shouldSuppressPress,
  };
}
