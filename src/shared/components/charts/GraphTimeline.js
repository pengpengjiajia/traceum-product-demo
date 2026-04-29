/**
 * GraphTimeline — 极简精致时间轴
 *
 * 设计哲学：克制、触感、精炼。
 * 较短的固定宽度在顶部居中，包含轨道本色、高亮进度，以及一个可拖拽的时间游标。
 * 折叠态化为优雅的 iOS 风格小提示条。
 */

import React, { useRef, useCallback, useEffect, useState } from "react";
import { View, StyleSheet, PanResponder, Animated, Easing } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@shared/context/ThemeContext";
import Bounceable from "@shared/components/ui/Bounceable";

// 居中，固定优雅长度
const TRACK_W = 260;
const TRACK_H = 1; // 极细底轨
const ACTIVE_TRACK_H = 2; // 稍微明显的活跃轨
const DOT_SIZE = 12; // 纯色触感点
const DOT_HIT = 56; // 扩大触摸热区
const LABEL_W = 96;

// 顶部边距
const TOP_OFFSET = 12;

const fmt = (ts) => {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}.${m}.${day}`;
};

const GraphTimeline = ({
  minTime,
  maxTime,
  valueTime,
  onTimeChange,
  visible = true,
}) => {
  const { theme } = useTheme();
  // Default to a monochrome text color for 'no color', and use primary for 'spotlight'
  const COLORS = theme?.colors || {
    text: "#1C1C1E",
    primary: "#6C5CE7",
    border: "rgba(0,0,0,0.1)",
  };
  const isDark = theme?.dark;
  // ★ 颜色安全兜底 — interpolate outputRange 不允许 undefined
  const safeText = COLORS.text || "#1C1C1E";
  const safePrimary = COLORS.primary || "#6C5CE7";

  const span = Math.max(maxTime - minTime, 1);
  const [collapsed, setCollapsed] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current; // 0=collapsed, 1=expanded

  const activeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  const toggleCollapse = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (next) {
      // 收起：快速干脆，无回弹
      Animated.timing(expandAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      // 展开：弹性自然
      Animated.spring(expandAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 22,
        stiffness: 200,
      }).start();
    }
  }, [collapsed, expandAnim]);

  const clampPx = useCallback((px) => Math.max(0, Math.min(TRACK_W, px)), []);
  const clampTime = useCallback(
    (time) => Math.max(minTime, Math.min(maxTime, time)),
    [maxTime, minTime],
  );
  const timeToPx = useCallback(
    (time) => ((clampTime(time) - minTime) / span) * TRACK_W,
    [clampTime, minTime, span],
  );
  const pxToTime = useCallback(
    (px) => minTime + (clampPx(px) / TRACK_W) * span,
    [clampPx, minTime, span],
  );

  const currentTime = clampTime(valueTime ?? maxTime);
  const valuePx = timeToPx(currentTime);
  const labelLeft = Math.max(0, Math.min(TRACK_W - LABEL_W, valuePx - LABEL_W / 2));

  const dragStart = useRef({ value: 0 });

  const pxToTimeRef = useRef(pxToTime);
  const cbRef = useRef(onTimeChange);
  pxToTimeRef.current = pxToTime;
  cbRef.current = onTimeChange;

  const commitPx = useCallback((px) => {
    cbRef.current?.(pxToTimeRef.current(clampPx(px)));
  }, [clampPx]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const px = Math.max(0, Math.min(TRACK_W, e.nativeEvent.locationX));
        dragStart.current = { value: px };
        commitPx(px);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        Animated.spring(activeAnim, {
          toValue: 1,
          useNativeDriver: false, // backgroundColor/shadow 必须 false
          speed: 14,
          bounciness: 2,
        }).start();
      },
      onPanResponderMove: (_, gs) => {
        commitPx(dragStart.current.value + gs.dx);
      },
      onPanResponderRelease: () => {
        Animated.spring(activeAnim, {
          toValue: 0,
          useNativeDriver: false,
          speed: 20,
          bounciness: 0,
        }).start();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // 松手轻震
      },
      onPanResponderTerminate: () => {
        Animated.spring(activeAnim, {
          toValue: 0,
          useNativeDriver: false,
          speed: 20,
        }).start();
      },
    }),
  ).current;

  if (!visible) return null;

  return (
    <Animated.View style={[styles.wrap, { opacity: fadeAnim }]}>
      {/* 折叠态：优雅的小抓手 dash */}
      <Animated.View
        style={{
          opacity: expandAnim.interpolate({
            inputRange: [0, 0.4],
            outputRange: [1, 0],
            extrapolate: "clamp",
          }),
          transform: [
            {
              scaleX: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 2] }),
            },
            {
              scaleY: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            },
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

      {/* 展开态：线 + 当前时间游标 */}
      {/* 聚光灯祖先必须 overflow: 'visible' */}
      <Animated.View
        style={{
          opacity: expandAnim,
          transform: [
            {
              scale: expandAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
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
        {/* 顶部隐形点击区，用于折叠 */}
        <Bounceable onPress={toggleCollapse} style={styles.collapseHit} />

        <View style={[styles.trackWrap, { width: TRACK_W }]} {...pan.panHandlers}>
          {/* 底轨道: 极弱无色 */}
          <View
            style={[
              styles.trackBg,
              { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" },
            ]}
          />

          {/* 活跃段（高亮线）: 没操作时无色黑灰，操作任一点时变 primary */}
          <Animated.View
            style={[
              styles.trackActive,
              {
                left: 0,
                width: valuePx,
                backgroundColor: activeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
                opacity: activeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.55, 1],
                }),
              },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              {
                left: valuePx - DOT_SIZE / 2,
                transform: [
                  {
                    scale: activeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.35],
                    }),
                  },
                ],
                backgroundColor: activeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
                shadowColor: safePrimary,
                shadowOpacity: activeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.15, 0.55],
                }),
                shadowRadius: activeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [3, 16],
                }),
              },
            ]}
          />
          <Animated.Text
            style={[
              styles.time,
              {
                left: labelLeft,
                color: safeText,
                opacity: isDark ? 0.6 : 0.45,
                transform: [
                  {
                    translateY: activeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 4],
                    }),
                  },
                ],
              },
            ]}
          >
            {fmt(currentTime)}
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
  // ─── 折叠提示条 ───
  dashPill: {
    paddingVertical: 10,
  },
  dash: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  // ─── 展开态 ───
  collapseHit: {
    position: "absolute",
    top: -20,
    left: -50,
    right: -50,
    height: 20,
  },
  trackWrap: {
    height: DOT_HIT + 24,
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
    top: DOT_HIT / 2 + 13,
    width: LABEL_W,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0,
    fontVariant: ["tabular-nums"],
  },
});

export default React.memo(GraphTimeline);
