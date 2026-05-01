/**
 * GraphTimeline — 极简精致时间轴
 *
 * 设计哲学：克制、触感、精炼。
 * 较短的固定宽度在顶部居中，包含轨道本色、高亮选区，以及两个可拖拽的时间端点。
 * 折叠态化为优雅的 iOS 风格小提示条。
 */

import React, { useRef, useCallback, useEffect, useState } from "react";
import { View, StyleSheet, PanResponder, Animated, Easing } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@shared/context/ThemeContext";
import Bounceable from "@shared/components/ui/Bounceable";

const TRACK_W = 260;
const TRACK_H = 1;
const ACTIVE_TRACK_H = 2;
const DOT_SIZE = 12;
const DOT_HIT = 56;
const HANDLE_HIT_RADIUS = DOT_HIT / 2;
const TAP_MOVE_THRESHOLD = 5;
const MIN_GAP_PX = 18;
const LABEL_W = 96;
const TOP_OFFSET = 12;

const fmt = (ts) => {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}.${m}.${day}`;
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const GraphTimeline = ({
  minTime,
  maxTime,
  startTime,
  endTime,
  onRangeChange,
  visible = true,
}) => {
  const { theme } = useTheme();
  const COLORS = theme?.colors || {
    text: "#1C1C1E",
    primary: "#6C5CE7",
  };
  const isDark = theme?.dark;
  const safeText = COLORS.text || "#1C1C1E";
  const safePrimary = COLORS.primary || "#6C5CE7";

  const span = Math.max(maxTime - minTime, 1);
  const [collapsed, setCollapsed] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;
  const leftActiveAnim = useRef(new Animated.Value(0)).current;
  const rightActiveAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  const expandTimeline = useCallback(() => {
    setCollapsed(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(expandAnim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 22,
      stiffness: 200,
    }).start();
  }, [expandAnim]);

  const collapseTimeline = useCallback(() => {
    setCollapsed(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(expandAnim, {
      toValue: 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [expandAnim]);

  const toggleCollapse = useCallback(() => {
    if (collapsed) {
      expandTimeline();
    } else {
      collapseTimeline();
    }
  }, [collapseTimeline, collapsed, expandTimeline]);

  const clampTime = useCallback(
    (time) => clamp(time, minTime, maxTime),
    [maxTime, minTime],
  );
  const timeToPx = useCallback(
    (time) => ((clampTime(time) - minTime) / span) * TRACK_W,
    [clampTime, minTime, span],
  );
  const pxToTime = useCallback(
    (px) => minTime + (clamp(px, 0, TRACK_W) / TRACK_W) * span,
    [minTime, span],
  );

  const rawStart = clampTime(startTime ?? minTime);
  const rawEnd = clampTime(endTime ?? maxTime);
  const currentStart = Math.min(rawStart, rawEnd);
  const currentEnd = Math.max(rawStart, rawEnd);
  const leftPx = timeToPx(currentStart);
  const rightPx = timeToPx(currentEnd);

  const labelTop = DOT_HIT / 2 + 13;
  const leftLabelLeft = clamp(leftPx - LABEL_W / 2, 0, TRACK_W - LABEL_W);
  const rightLabelLeft = clamp(rightPx - LABEL_W / 2, 0, TRACK_W - LABEL_W);
  const labelsOverlap = Math.abs(rightLabelLeft - leftLabelLeft) < LABEL_W - 8;

  const dragType = useRef(null);
  const dragStart = useRef({ left: 0, right: 0 });
  const tapStart = useRef({ moved: false });
  const leftPxRef = useRef(leftPx);
  const rightPxRef = useRef(rightPx);
  const pxToTimeRef = useRef(pxToTime);
  const cbRef = useRef(onRangeChange);

  leftPxRef.current = leftPx;
  rightPxRef.current = rightPx;
  pxToTimeRef.current = pxToTime;
  cbRef.current = onRangeChange;

  const emitRange = useCallback((nextLeft, nextRight) => {
    cbRef.current?.(
      pxToTimeRef.current(clamp(nextLeft, 0, TRACK_W)),
      pxToTimeRef.current(clamp(nextRight, 0, TRACK_W)),
    );
  }, []);

  const setActiveHandle = useCallback((type) => {
    Animated.spring(type === "left" ? leftActiveAnim : rightActiveAnim, {
      toValue: 1,
      useNativeDriver: false,
      speed: 14,
      bounciness: 2,
    }).start();
  }, [leftActiveAnim, rightActiveAnim]);

  const releaseHandles = useCallback(() => {
    [leftActiveAnim, rightActiveAnim].forEach((anim) => {
      Animated.spring(anim, {
        toValue: 0,
        useNativeDriver: false,
        speed: 20,
        bounciness: 0,
      }).start();
    });
  }, [leftActiveAnim, rightActiveAnim]);

  const commitHandlePx = useCallback((type, px, baseLeft, baseRight) => {
    if (type === "left") {
      const nextLeft = clamp(px, 0, baseRight - MIN_GAP_PX);
      emitRange(nextLeft, baseRight);
      return;
    }
    const nextRight = clamp(px, baseLeft + MIN_GAP_PX, TRACK_W);
    emitRange(baseLeft, nextRight);
  }, [emitRange]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const px = clamp(e.nativeEvent.locationX, 0, TRACK_W);
        const leftDistance = Math.abs(px - leftPxRef.current);
        const rightDistance = Math.abs(px - rightPxRef.current);
        const isNearLeft = leftDistance <= HANDLE_HIT_RADIUS;
        const isNearRight = rightDistance <= HANDLE_HIT_RADIUS;
        tapStart.current = {
          x: e.nativeEvent.pageX ?? e.nativeEvent.locationX ?? 0,
          y: e.nativeEvent.pageY ?? e.nativeEvent.locationY ?? 0,
          moved: false,
        };

        if (!isNearLeft && !isNearRight) {
          dragType.current = "collapse";
          return;
        }

        const type = leftDistance <= rightDistance ? "left" : "right";

        dragType.current = type;
        dragStart.current = {
          left: leftPxRef.current,
          right: rightPxRef.current,
        };
        commitHandlePx(type, px, dragStart.current.left, dragStart.current.right);
        setActiveHandle(type);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      },
      onPanResponderMove: (_, gs) => {
        if (!dragType.current) return;
        if (dragType.current === "collapse") {
          if (Math.hypot(gs.dx, gs.dy) > TAP_MOVE_THRESHOLD) {
            tapStart.current.moved = true;
          }
          return;
        }

        const startPx =
          dragType.current === "left" ? dragStart.current.left : dragStart.current.right;
        commitHandlePx(
          dragType.current,
          startPx + gs.dx,
          dragStart.current.left,
          dragStart.current.right,
        );
      },
      onPanResponderRelease: () => {
        if (dragType.current === "collapse") {
          dragType.current = null;
          if (!tapStart.current.moved) {
            collapseTimeline();
          }
          return;
        }

        dragType.current = null;
        releaseHandles();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      },
      onPanResponderTerminate: () => {
        dragType.current = null;
        tapStart.current.moved = false;
        releaseHandles();
      },
    }),
  ).current;

  if (!visible) return null;

  return (
    <Animated.View style={[styles.wrap, { opacity: fadeAnim }]}>
      <Animated.View
        style={{
          opacity: expandAnim.interpolate({
            inputRange: [0, 0.4],
            outputRange: [1, 0],
            extrapolate: "clamp",
          }),
          transform: [
            { scaleX: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 2] }) },
            { scaleY: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
            { translateY: TOP_OFFSET },
          ],
          position: "absolute",
          alignSelf: "center",
          zIndex: collapsed ? 10 : -1,
        }}
      >
        <Bounceable
          onPress={toggleCollapse}
          style={styles.dashPill}
          hitSlop={{ top: 20, bottom: 20, left: 40, right: 40 }}
        >
          <View
            style={[
              styles.dash,
              { backgroundColor: isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.15)" },
            ]}
          />
        </Bounceable>
      </Animated.View>

      <Animated.View
        pointerEvents={collapsed ? "none" : "auto"}
        style={{
          opacity: expandAnim,
          transform: [
            { scale: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
            {
              translateY: expandAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-5, 0],
              }),
            },
          ],
          alignItems: "center",
          marginTop: TOP_OFFSET,
          overflow: "visible",
        }}
      >
        <Bounceable onPress={toggleCollapse} style={styles.collapseHit} />

        <View style={[styles.trackWrap, { width: TRACK_W }]} {...pan.panHandlers}>
          <View
            style={[
              styles.trackBg,
              { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" },
            ]}
          />

          <Animated.View
            style={[
              styles.trackActive,
              {
                left: leftPx,
                width: Math.max(0, rightPx - leftPx),
                backgroundColor: Animated.add(
                  leftActiveAnim,
                  rightActiveAnim,
                ).interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: [safeText, safePrimary, safePrimary],
                }),
                opacity: Animated.add(leftActiveAnim, rightActiveAnim).interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: [0.55, 1, 1],
                }),
              },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              {
                left: leftPx - DOT_SIZE / 2,
                transform: [
                  {
                    scale: leftActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.35],
                    }),
                  },
                ],
                backgroundColor: leftActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                left: rightPx - DOT_SIZE / 2,
                transform: [
                  {
                    scale: rightActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.35],
                    }),
                  },
                ],
                backgroundColor: rightActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
              },
            ]}
          />

          <Animated.Text
            style={[
              styles.time,
              {
                left: leftLabelLeft,
                top: labelTop,
                color: safeText,
                opacity: isDark ? 0.6 : 0.45,
                transform: [
                  {
                    translateY: leftActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 4],
                    }),
                  },
                ],
              },
            ]}
          >
            {fmt(currentStart)}
          </Animated.Text>
          <Animated.Text
            style={[
              styles.time,
              {
                left: rightLabelLeft,
                top: labelsOverlap ? labelTop + 18 : labelTop,
                color: safeText,
                opacity: isDark ? 0.7 : 0.55,
                transform: [
                  {
                    translateY: rightActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 4],
                    }),
                  },
                ],
              },
            ]}
          >
            {fmt(currentEnd)}
          </Animated.Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  dashPill: {
    paddingVertical: 10,
  },
  dash: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  collapseHit: {
    position: "absolute",
    top: -20,
    left: -50,
    right: -50,
    height: 20,
  },
  trackWrap: {
    height: DOT_HIT + 48,
    justifyContent: "flex-start",
  },
  trackBg: {
    position: "absolute",
    top: DOT_HIT / 2 - TRACK_H / 2,
    left: 0,
    right: 0,
    height: TRACK_H,
    borderRadius: TRACK_H,
  },
  trackActive: {
    position: "absolute",
    top: DOT_HIT / 2 - ACTIVE_TRACK_H / 2,
    height: ACTIVE_TRACK_H,
    borderRadius: ACTIVE_TRACK_H,
  },
  dot: {
    position: "absolute",
    top: DOT_HIT / 2 - DOT_SIZE / 2,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 3,
  },
  time: {
    position: "absolute",
    width: LABEL_W,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0,
    fontVariant: ["tabular-nums"],
  },
});

export default React.memo(GraphTimeline);
