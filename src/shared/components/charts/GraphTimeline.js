/**
 * GraphTimeline — 极简精致时间轴
 *
 * 设计哲学：克制、触感、精炼。
 * 较短的固定宽度在顶部居中，包含轨道本色、高亮选区，以及拟物的珍珠质感缩放点。
 * 折叠态化为优雅的 iOS 风格小提示条。
 */

import React, { useRef, useCallback, useEffect, useState } from "react";
import { View, StyleSheet, PanResponder, Animated, Easing } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@shared/context/ThemeContext";
import Bounceable from "@shared/components/ui/Bounceable";

// 居中，固定优雅长度
const TRACK_W = 240;
const TRACK_H = 1; // 极细底轨
const ACTIVE_TRACK_H = 2; // 稍微明显的活跃轨
const DOT_SIZE = 10; // 纯色触感点
const DOT_HIT = 32; // 扩大触摸热区
const MIN_GAP_PX = 20; // 左右点最小间距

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
  startTime,
  endTime,
  onRangeChange,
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

  const span = maxTime - minTime || 1;
  const [collapsed, setCollapsed] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current; // 0=collapsed, 1=expanded

  // Spotlight 动画值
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

  const timeToPx = useCallback((t) => ((t - minTime) / span) * TRACK_W, [minTime, span]);
  const pxToTime = useCallback((px) => minTime + (px / TRACK_W) * span, [minTime, span]);

  const leftPx = timeToPx(startTime);
  const rightPx = timeToPx(endTime);

  const dragType = useRef(null);
  const dragStart = useRef({ left: 0, right: 0 });

  const leftRef = useRef(leftPx);
  const rightRef = useRef(rightPx);
  const pxToTimeRef = useRef(pxToTime);
  const cbRef = useRef(onRangeChange);
  leftRef.current = leftPx;
  rightRef.current = rightPx;
  pxToTimeRef.current = pxToTime;
  cbRef.current = onRangeChange;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const px = e.nativeEvent.locationX;
        const dl = Math.abs(px - leftRef.current);
        const dr = Math.abs(px - rightRef.current);

        let targetAnim = null;
        if (dl <= DOT_HIT && dl <= dr) {
          dragType.current = "left";
          targetAnim = leftActiveAnim;
        } else if (dr <= DOT_HIT) {
          dragType.current = "right";
          targetAnim = rightActiveAnim;
        } else {
          dragType.current = null;
        }

        dragStart.current = { left: leftRef.current, right: rightRef.current };

        if (dragType.current) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // 越界/阈值起始重震动
          // 弹簧放大聚光灯
          Animated.spring(targetAnim, {
            toValue: 1,
            useNativeDriver: false, // backgroundColor/shadow 必须 false
            speed: 14,
            bounciness: 2, // 动画原则
          }).start();
        }
      },
      onPanResponderMove: (_, gs) => {
        if (!dragType.current) return;
        const dx = gs.dx;
        let l = dragStart.current.left;
        let r = dragStart.current.right;
        if (dragType.current === "left") {
          l = Math.max(0, Math.min(dragStart.current.left + dx, r - MIN_GAP_PX));
        } else {
          r = Math.min(TRACK_W, Math.max(dragStart.current.right + dx, l + MIN_GAP_PX));
        }
        cbRef.current?.(pxToTimeRef.current(l), pxToTimeRef.current(r));
      },
      onPanResponderRelease: () => {
        if (dragType.current === "left") {
          Animated.spring(leftActiveAnim, {
            toValue: 0,
            useNativeDriver: false,
            speed: 20,
            bounciness: 0,
          }).start();
        } else if (dragType.current === "right") {
          Animated.spring(rightActiveAnim, {
            toValue: 0,
            useNativeDriver: false,
            speed: 20,
            bounciness: 0,
          }).start();
        }
        dragType.current = null;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // 松手轻震
      },
      onPanResponderTerminate: () => {
        Animated.spring(leftActiveAnim, {
          toValue: 0,
          useNativeDriver: false,
          speed: 20,
        }).start();
        Animated.spring(rightActiveAnim, {
          toValue: 0,
          useNativeDriver: false,
          speed: 20,
        }).start();
        dragType.current = null;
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

      {/* 展开态：线 + 活跃段 + 两个点 + 时间标签 */}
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
                left: leftPx,
                width: rightPx - leftPx,
                backgroundColor: Animated.add(
                  leftActiveAnim,
                  rightActiveAnim,
                ).interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: [safeText, safePrimary, safePrimary],
                }),
                opacity: Animated.add(leftActiveAnim, rightActiveAnim).interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: [0.6, 1, 1],
                }),
              },
            ]}
          />

          {/* 左点 */}
          <Animated.View
            style={[
              styles.dot,
              {
                left: leftPx - DOT_SIZE / 2,
                transform: [
                  {
                    scale: leftActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.4],
                    }),
                  },
                ],
                backgroundColor: leftActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
                shadowColor: safePrimary,
                shadowOpacity: leftActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.15, 0.55],
                }),
                shadowRadius: leftActiveAnim.interpolate({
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
                left: leftPx - 40,
                color: COLORS.text,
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
            {fmt(startTime)}
          </Animated.Text>

          {/* 右点 */}
          <Animated.View
            style={[
              styles.dot,
              {
                left: rightPx - DOT_SIZE / 2,
                transform: [
                  {
                    scale: rightActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.4],
                    }),
                  },
                ],
                backgroundColor: rightActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [safeText, safePrimary],
                }),
                shadowColor: safePrimary,
                shadowOpacity: rightActiveAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.15, 0.55],
                }),
                shadowRadius: rightActiveAnim.interpolate({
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
                left: rightPx - 40,
                color: COLORS.text,
                opacity: isDark ? 0.6 : 0.45,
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
            {fmt(endTime)}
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
    height: DOT_SIZE + 28, // 容纳点和底部文字
    justifyContent: "flex-start",
  },
  trackBg: {
    position: "absolute",
    top: DOT_SIZE / 2 - TRACK_H / 2,
    left: 0,
    right: 0,
    height: TRACK_H,
    borderRadius: TRACK_H,
  },
  trackActive: {
    position: "absolute",
    top: DOT_SIZE / 2 - ACTIVE_TRACK_H / 2,
    height: ACTIVE_TRACK_H,
    borderRadius: ACTIVE_TRACK_H,
  },
  dot: {
    position: "absolute",
    top: 0,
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
    top: DOT_SIZE + 10,
    width: 80,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
    fontVariant: ["tabular-nums"],
  },
});

export default React.memo(GraphTimeline);
