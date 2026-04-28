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
 *   TidalNowStripPane.js           — 当下行动横条列表
 *   useActionDurationScrub.js      — 行动时长横向 Scrubber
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
 *   当下（默认）：行动以横条稳定排列，时间只做轻量上下文 → 回答「我此刻在做什么」
 *   朝向：同样的行动按愿景分组 → 回答「这些事正带我去哪里」
 *
 * v8: 当下主视图收敛为行动横条；不再渲染独立横向时间河床或记录胶囊。
 */

import React, { useCallback } from "react";
import { View, Animated } from "react-native";
import DayRecordCard from "./DayRecordCard";
import TidalTimelinePane from "./TidalTimelinePane";
import TidalFlowHeader from "./TidalFlowHeader";
import useTidalHeaderState from "./tidal-flow/useTidalHeaderState";
import useTidalRecordPanel from "./tidal-flow/useTidalRecordPanel";
import useTidalTimelineModel from "./tidal-flow/useTidalTimelineModel";

const TidalFlowSection = React.memo(function TidalFlowSection({
  selectedActions,
  timedActions,
  selectedDate,
  todayStr,
  nowStr,
  todayDiary,
  todayThoughts = [],
  diaryHintText,
  actionThoughtsMap,
  // callbacks
  onOpenPlanDetail,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
  onDiaryPress,
  onDiarySaved,
  onThoughtSaved,
  onThoughtPress,
  onStartFocus,
  onPileSettings,
  isDaseinView = false,
  onToggleDaseinView,
  onNavigatePlanning,
  renderAction,
  timelineCanvasMinHeight = 360,

  exploreLabel,
  ac,
}) {
  const {
    timelineHeight: timelineCanvasHeight,
    daseinGroups,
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
  } = useTidalRecordPanel();

  const toggleDaseinView = useCallback(() => {
    onToggleDaseinView?.();
  }, [onToggleDaseinView]);

  const modeLabel = isDaseinView ? "朝向" : "当下";

  const { titleFade, displayedTitle, displayedIsContextTitle } = useTidalHeaderState({
    exploreLabel,
    modeLabel,
  });

  return (
    <>
      <View style={{ paddingHorizontal: 0 }}>
        <TidalFlowHeader
          titleFade={titleFade}
          displayedTitle={displayedTitle}
          hasContextTitle={displayedIsContextTitle}
          ac={ac}
          toggleDaseinView={toggleDaseinView}
          onStartFocus={onStartFocus}
          isDaseinView={isDaseinView}
          openDiaryTab={openDiaryTab}
          isDiaryView={isDiaryView}
          diaryHintText={diaryHintText}
          onNavigatePlanning={onNavigatePlanning}
        />

        <View style={{ flex: 1, minHeight: isDiaryView ? timelineCanvasHeight : 0 }}>
          {isDiaryView ? (
            <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
              <DayRecordCard
                todayDiary={todayDiary}
                todayThoughts={todayThoughts}
                selectedDate={selectedDate}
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
                  selectedDate={selectedDate}
                  todayStr={todayStr}
                  nowStr={nowStr}
                  actionThoughtsMap={actionThoughtsMap}
                  onOpenPlanDetail={onOpenPlanDetail}
                  onEnergyFill={onEnergyFill}
                  onScrollLock={onScrollLock}
                  onCancelCheckIn={onCancelCheckIn}
                  onThoughtPress={onThoughtPress}
                  renderAction={renderAction}
                  ac={ac}
                  isDaseinView={isDaseinView}
                  daseinGroups={daseinGroups}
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
