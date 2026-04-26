/**
 * TidalFlowSection.js — 「当下」区块（编排层）
 *
 * 从 DaseinView.js 提取，是此在空间（DaseinView）的核心渲染区块。
 *
 * ═══════════════════════════════════════════════════════════════
 * 架构
 * ═══════════════════════════════════════════════════════════════
 *
 * 拆分为 4 个文件：
 *   BreathingTimeline.constants.js — 设计 Token + 纯函数
 *   usePointerSystem.js            — 指针状态 + 手势 + 映射
 *   NowPointerOverlay.js           — 指针 UI（圆点+线+药丸）
 *   TidalFlowSection.js（本文件）  — 编排层
 *
 * ═══════════════════════════════════════════════════════════════
 * 设计哲学
 * ═══════════════════════════════════════════════════════════════
 *
 * 产品哲学：「此在空间真正在做的事情是：陪你走完一天从
 *            被活过去 到 被看见了 的那段路。」
 *
 * ── 「当下 ↔ 朝向」视角切换 ──
 *   当下（默认）：行动按时间轴排列 → 回答「我此刻在做什么」
 *   朝向：同样的行动按愿景分组 → 回答「这些事正带我去哪里」
 *
 * ── 清醒日 Rail —— 行动投影到时间河床 ──
 *   日出前短缓冲 → 23:59；凌晨睡眠不占主视觉空间。
 *
 * v6: 架构拆分 — 指针系统提取为独立 hook + 组件
 */

import React, { useCallback, useRef, useEffect } from "react";
import { View, Animated } from "react-native";
import DayRecordCard from "./DayRecordCard";
import TidalTimelinePane from "./TidalTimelinePane";
import { toTimeStr } from "./breathing-timeline/BreathingTimeline.constants";
import usePointerSystem from "./breathing-timeline/usePointerSystem";
import TidalFlowHeader from "./TidalFlowHeader";
import useTidalCapsuleState from "./tidal-flow/useTidalCapsuleState";
import useTidalHeaderState from "./tidal-flow/useTidalHeaderState";
import useTidalMomentState from "./tidal-flow/useTidalMomentState";
import useTidalRecordPanel from "./tidal-flow/useTidalRecordPanel";
import useTidalTimelineModel from "./tidal-flow/useTidalTimelineModel";

const TidalFlowSection = React.memo(function TidalFlowSection({
  selectedActions,
  timedActions,
  untimedActions,
  selectedDate,
  todayStr,
  nowStr,
  todayDiary,
  todayThoughts = [],
  diaryHintText,
  isSelectedToday,
  actionThoughtsMap,
  // callbacks
  onOpenPlanDetail,
  onEnergyFill,
  calcDuration,
  onScrollLock,
  onCancelCheckIn,
  onDiaryPress,
  onDiarySaved,
  onThoughtSaved,
  onThoughtPress,
  onViewMoment,
  onStartFocus,
  onAdd,
  onPileSettings,
  isDaseinView = false,
  onToggleDaseinView,
  onNavigatePlanning,
  onTimeProgressChange,
  renderAction,
  timelineCanvasMinHeight = 360,

  exploreTimeMins,
  exploreLabel,
  todayMoments = [],
  ac,
}) {
  const {
    isToday,
    sunTimes,
    timeRange: timelineTimeRange,
    timelineHeight: timelineCanvasHeight,
    selectedDateLabel,
    daseinGroups,
    shouldHint,
  } = useTidalTimelineModel({
    selectedActions,
    timedActions,
    selectedDate,
    todayStr,
    nowStr,
    isDaseinView,
    timelineMinHeight: timelineCanvasMinHeight,
  });

  const {
    isDiaryView,
    recordCardTab,
    fadeAnim,
    closeRecordPanel,
    openDiaryTab,
    openThoughtsTab,
  } = useTidalRecordPanel();

  // ★ Ref 桥接：onPointerTap 依赖 capsuleState
  const handlePointerTapRef = useRef(null);
  const handlePointerTapStable = useCallback(() => {
    handlePointerTapRef.current?.();
  }, []);

  // ================================================================
  // ★ 指针系统（精简版：仅位置 + 手势）
  // ================================================================
  const {
    pointerY,
    effectiveMins,
    dragTimeStr,
    pointerDragY,
    handlePointerLayout,
    handleContainerLayout,
    pointerPanResponder,
  } = usePointerSystem({
    timedActions,
    nowStr,
    isToday,
    exploreTimeMins,
    timelineHeight: timelineCanvasHeight,
    timeRange: timelineTimeRange,
    onScrollLock,
    onPointerTap: handlePointerTapStable,
    onTimeProgressChange,
  });

  // ================================================================
  // ★ 从 usePointerSystem 移出的业务逻辑
  // ================================================================

  // displayTime — 胶囊时间显示
  const displayTime = toTimeStr(effectiveMins);

  const { nearMoment } = useTidalMomentState({
    todayMoments,
    effectiveMins,
  });

  const toggleDaseinView = useCallback(() => {
    onToggleDaseinView?.();
  }, [onToggleDaseinView]);

  const { titleFade, displayedTitle } = useTidalHeaderState({
    exploreLabel,
    isDaseinView,
  });

  const { capsuleState, handleCapsulePress } = useTidalCapsuleState({
    dragTimeStr,
    nearMoment,
    isToday,
    selectedDate,
    todayStr,
    effectiveMins,
    nowStr,
    displayTime,
    onRecordThought: openThoughtsTab,
    onViewMoment,
    onAdd,
  });

  // ★ Ref-Sync: 将最新 handleCapsulePress 写入 ref 桥接
  useEffect(() => {
    handlePointerTapRef.current = handleCapsulePress;
  }, [handleCapsulePress]);

  return (
    <>
      <View style={{ paddingHorizontal: 0 }}>
        <TidalFlowHeader
          titleFade={titleFade}
          displayedTitle={displayedTitle}
          ac={ac}
          toggleDaseinView={toggleDaseinView}
          onStartFocus={onStartFocus}
          isDaseinView={isDaseinView}
          openDiaryTab={openDiaryTab}
          isDiaryView={isDiaryView}
          diaryHintText={diaryHintText}
          onNavigatePlanning={onNavigatePlanning}
        />

        <View style={{ flex: 1, minHeight: timelineCanvasHeight }}>
          {isDiaryView ? (
            <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
              <DayRecordCard
                todayDiary={todayDiary}
                todayThoughts={todayThoughts}
                selectedDate={selectedDate}
                diaryHintText={diaryHintText}
                onClose={closeRecordPanel}
                onDiarySaved={onDiarySaved}
                onThoughtSaved={onThoughtSaved}
                onThoughtPress={onThoughtPress}
                initialTab={recordCardTab}
                ac={ac}
              />
            </Animated.View>
          ) : (
            <View>
              <View style={{ marginBottom: 6, position: "relative" }}>
                <TidalTimelinePane
                  selectedActions={selectedActions}
                  timedActions={timedActions}
                  untimedActions={untimedActions}
                  selectedDate={selectedDate}
                  isSelectedToday={isSelectedToday}
                  actionThoughtsMap={actionThoughtsMap}
                  onOpenPlanDetail={onOpenPlanDetail}
                  onEnergyFill={onEnergyFill}
                  calcDuration={calcDuration}
                  onScrollLock={onScrollLock}
                  onCancelCheckIn={onCancelCheckIn}
                  onThoughtPress={onThoughtPress}
                  onAdd={onAdd}
                  renderAction={renderAction}
                  todayMoments={todayMoments}
                  ac={ac}
                  isDaseinView={isDaseinView}
                  daseinGroups={daseinGroups}
                  handlePointerLayout={handlePointerLayout}
                  handleContainerLayout={handleContainerLayout}
                  effectiveMins={effectiveMins}
                  exploreTimeMins={exploreTimeMins}
                  pointerY={pointerY}
                  pointerDragY={pointerDragY}
                  displayTime={displayTime}
                  selectedDateLabel={selectedDateLabel}
                  capsuleState={capsuleState}
                  handleCapsulePress={handleCapsulePress}
                  openThoughtsTab={openThoughtsTab}
                  pointerPanResponder={pointerPanResponder}
                  shouldHint={shouldHint}
                  sunTimes={sunTimes}
                  timeRange={timelineTimeRange}
                  minTimelineHeight={timelineCanvasHeight}
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </>
  );
});

export default TidalFlowSection;
