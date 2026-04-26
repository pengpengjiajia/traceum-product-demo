/**
 * TimeRiver — 时间河流（Skia GPU 渲染）
 *
 * 一个视图同时回答三个问题：
 *   1. 金色有机曲线 — 我的专注趋势在上升还是下降？（带辉光 + 渐变描边）
 *   2. 弹性河岸带 — 我的生活弹性（稳态变异度）如何？（柔化模糊边缘）
 *   3. 纹理标记 — 生命的痕迹（想法♦ / 日记●）在时间中的分布
 *
 * 交互：
 *   - Tap (轻触) → 穿透进入详情页（onPress）
 *   - 长按拖拽 → 探索模式（连续游标 + 数据同步）
 *   - 双指捏合 → 切换 14/30/90 天视图（仅全景页，首页禁用）
 *
 * 架构：
 *   - useTimeRiverData.js   → 数据计算层
 *   - useTimeRiverExplore.js → 探索交互层
 *   - TimeRiver.js (本文件)  → Skia 渲染层
 *
 * v2: SVG → @shopify/react-native-skia 迁移
 *   - GPU 加速渲染
 *   - 真正的高斯模糊辉光（BlurMask）
 *   - 渐变描边（LinearGradient）
 *   - 柔化河岸边缘
 */

import React, { useMemo, useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated, LayoutAnimation } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import useTimeRiverData, { ZOOM_LEVELS } from "./useTimeRiverData";
import useTimeRiverExplore from "./useTimeRiverExplore";
import { RIVER_COLOR, TimeRiverSvgLayer } from "./time-river/timeRiverPaths";
import TimeRiverExploreOverlay from "./time-river/TimeRiverExploreOverlay";

const TimeRiver = React.memo(
  ({
    streamData = [],
    focusDailyData = [],
    moodDailyData = [],
    lifeTextureData = [],
    textureDetailedData = [],
    todayStats,
    compact = false,
    days: initialDays = 30,
    height = 110,
    onDayPress,
    onPress,
    onPearlPress,
    onScrollLock,
    onExploreTime,
    showMetricLabels = true,
    showIdleRiver = true,
    // ── weekNav 模式 props ──
    weekNav = false,
    selectedDate,
    // ── 时间指针同步 ──
    timeProgress = null,
  }) => {
    // ── 缩放状态 ──
    const [activeDays, setActiveDays] = useState(weekNav ? 7 : initialDays);
    const days = activeDays;
    const isWeekNavActive = weekNav && days <= 7;

    const [containerWidth, setContainerWidth] = useState(200);

    // ── 金色光点呼吸灯 ──
    const dotGlowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(dotGlowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(dotGlowAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }, [dotGlowAnim]);

    // ── Pinch 手势（仅全景页） ──
    const MIN_DAYS = 5;
    const MAX_DAYS = 90;
    const pinchRef = useRef({ baseDays: days, lastHapticDays: days, lastUpdateTs: 0 });
    const activeDaysRef = useRef(days);
    activeDaysRef.current = days;

    const pinchGesture = useMemo(
      () =>
        Gesture.Pinch()
          .onStart(() => {
            pinchRef.current.baseDays = activeDaysRef.current;
            pinchRef.current.lastHapticDays = activeDaysRef.current;
            pinchRef.current.lastUpdateTs = 0;
          })
          .onUpdate((e) => {
            const now = Date.now();
            if (now - pinchRef.current.lastUpdateTs < 150) return;
            const minDays = weekNav ? 7 : MIN_DAYS;
            const newDays = Math.round(
              Math.min(MAX_DAYS, Math.max(minDays, pinchRef.current.baseDays / e.scale)),
            );
            if (newDays !== activeDaysRef.current) {
              pinchRef.current.lastUpdateTs = now;
              const crossed = ZOOM_LEVELS.find(
                (z) =>
                  z > Math.min(pinchRef.current.lastHapticDays, newDays) &&
                  z <= Math.max(pinchRef.current.lastHapticDays, newDays),
              );
              if (crossed) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                pinchRef.current.lastHapticDays = newDays;
              }
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setActiveDays(newDays);
            }
          })
          .onEnd((e) => {
            const minDays = weekNav ? 7 : MIN_DAYS;
            const finalDays = Math.round(
              Math.min(MAX_DAYS, Math.max(minDays, pinchRef.current.baseDays / e.scale)),
            );
            if (finalDays !== activeDaysRef.current) {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setActiveDays(finalDays);
            }
          })
          .enabled(!weekNav),
      [weekNav],
    );

    // ════════════════════════════════════════
    // Hook 1: 数据计算层
    // ════════════════════════════════════════
    const {
      coords,
      dateWindow,
      curvePoints,
      realPts,
      upperPts,
      lowerPts,
      hasData,
      leftEmaValue,
      leftEmaY,
      textureHitTargets,
      activeDot,
      trendText,
    } = useTimeRiverData({
      streamData,
      moodDailyData,
      textureDetailedData,
      days,
      weekNav,
      isWeekNavActive,
      containerWidth,
      height,
      timeProgress,
    });

    const { PAD_X, PAD_TOP, BOTTOM_Y, usableW, colW } = coords;

    // ════════════════════════════════════════
    // Hook 2: 探索交互层
    // ════════════════════════════════════════
    const {
      isExploring,
      exploreX,
      exploreDate,
      explorePearl,
      exploreOpacityAnim,
      explorePanResponder,
      formatExploreDate,
      xToDateInfo,
      handlePearlCardPress,
    } = useTimeRiverExplore({
      realPts,
      textureHitTargets,
      dateWindow,
      coords,
      isWeekNavActive,
      onPress,
      onDayPress,
      onScrollLock,
      onExploreTime,
      onPearlPress,
    });

    // ── realPtsRef: 渲染层查询曲线 Y 坐标 ──
    const realPtsRef = useRef(realPts);
    useEffect(() => {
      realPtsRef.current = realPts;
    }, [realPts]);

    const dotGlowOpacity = dotGlowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0.5],
    });
    const dotGlowScale = dotGlowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.8],
    });

    // ════════════════════════════════════════
    // 渲染
    // ════════════════════════════════════════
    return (
      <GestureDetector gesture={pinchGesture}>
        <View
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
          collapsable={false}
        >
          {/* ── 趋势文案（compact 和 weekNav 隐藏） ── */}
          {!compact && !isWeekNavActive && (
            <View style={s.subHeaderRow}>
              <Text style={s.trendLabel}>{trendText || " "}</Text>
            </View>
          )}

          <View style={{ position: "relative", height }}>
            <TimeRiverSvgLayer
              containerWidth={containerWidth}
              height={height}
              hasData={hasData}
              upperPts={upperPts}
              lowerPts={lowerPts}
              curvePoints={curvePoints}
              PAD_X={PAD_X}
              BOTTOM_Y={BOTTOM_Y}
              usableW={usableW}
              isWeekNavActive={isWeekNavActive}
              dateWindow={dateWindow}
              colW={colW}
              textureHitTargets={textureHitTargets}
              activeDot={activeDot}
              isExploring={isExploring}
              showIdleRiver={showIdleRiver}
              selectedDate={selectedDate}
            />

            {/* ── EMA 基数值（RN Text overlay） ── */}
            {showMetricLabels && hasData && leftEmaValue > 0 && (
              <View
                style={[s.emaLabel, { left: PAD_X + 2, top: leftEmaY - 14 }]}
                pointerEvents="none"
              >
                <Text style={s.emaValue}>{Math.round(leftEmaValue)}</Text>
                <Text style={s.emaUnit}>min</Text>
              </View>
            )}

            {/* ── 触控层 ── */}
            <View
              style={[s.touchLayer, { height, top: 0, left: PAD_X, right: PAD_X }]}
              {...explorePanResponder.panHandlers}
            />

            {/* ── 探索覆盖层：竖线 + 光点 + 时间标签 ── */}
            <TimeRiverExploreOverlay
              exploreOpacityAnim={exploreOpacityAnim}
              exploreX={exploreX}
              PAD_X={PAD_X}
              PAD_TOP={PAD_TOP}
              BOTTOM_Y={BOTTOM_Y}
              realPtsRef={realPtsRef}
              containerWidth={containerWidth}
              formatExploreDate={formatExploreDate}
              xToDateInfo={xToDateInfo}
              exploreDate={exploreDate}
              explorePearl={explorePearl}
              handlePearlCardPress={handlePearlCardPress}
              activeDot={activeDot}
              hasData={hasData}
              isExploring={isExploring}
              dotGlowScale={dotGlowScale}
              dotGlowOpacity={dotGlowOpacity}
            />
          </View>

          {/* ── Empty state ── */}
          {!hasData && !showIdleRiver && (
            <EmptyStateBlock
              title="等待第一滴水"
              style={s.emptyOverlay}
              titleStyle={[s.emptyText, { marginTop: 0, fontWeight: "400" }]}
            />
          )}
        </View>
      </GestureDetector>
    );
  },
);

const s = StyleSheet.create({
  subHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 2,
  },
  trendLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: "rgba(60, 60, 67, 0.42)",
    letterSpacing: 0,
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: "#C7C7CC",
    textAlign: "center",
    lineHeight: 18,
  },
  touchLayer: {
    position: "absolute",
    flexDirection: "row",
  },
  emaLabel: {
    position: "absolute",
    opacity: 0.6,
  },
  emaValue: {
    fontSize: 10,
    fontWeight: "600",
    color: RIVER_COLOR,
  },
  emaUnit: {
    fontSize: 7,
    fontWeight: "500",
    color: RIVER_COLOR,
    opacity: 0.5,
  },
});
TimeRiver.displayName = "TimeRiver";

export default TimeRiver;
