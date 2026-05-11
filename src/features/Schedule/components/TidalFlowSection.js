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

import React, { useCallback, useEffect } from "react";
import { View, Animated } from "react-native";
import { useLanguage } from "@shared/i18n";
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
  diaryHintText,
  focusDisplay,
  actionThoughtsMap,
  focusMinutesByPlan,
  // callbacks
  onOpenPlanDetail,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
  onDiaryPress,
  onDiarySaved,
  onThoughtPress,
  onStartFocus,
  onPileSettings,
  isDaseinView = false,
  onToggleDaseinView,
  onNavigatePlanning,
  onDayRecordAccessoryStateChange,
  renderAction,
  timelineCanvasMinHeight = 360,
  recordMode,
  onEnterRecordMode,
  onExitRecordMode,

  exploreLabel,
  ac,
}) {
  const { t } = useLanguage();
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
    fadeAnim,
    closeRecordPanel,
    openDiaryTab,
  } = useTidalRecordPanel();

  const toggleDaseinView = useCallback(() => {
    onToggleDaseinView?.();
  }, [onToggleDaseinView]);

  // ── 关闭日记面板时同步退出记录模式 ──
  const handleCloseRecordPanel = useCallback(() => {
    closeRecordPanel();
    onExitRecordMode?.();
  }, [closeRecordPanel, onExitRecordMode]);

  const modeLabel = isDaseinView
    ? t("schedule.header.direction", "朝向")
    : t("schedule.header.now", "当下");

  const { titleFade, displayedTitle, displayedIsContextTitle } = useTidalHeaderState({
    exploreLabel,
    modeLabel,
  });

  useEffect(() => {
    if (isDiaryView) return;
    onDayRecordAccessoryStateChange?.(null);
  }, [isDiaryView, onDayRecordAccessoryStateChange]);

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
          recordMode={recordMode}
          onEnterRecordMode={onEnterRecordMode}
          diaryHintText={diaryHintText}
          focusDisplay={focusDisplay}
          onNavigatePlanning={onNavigatePlanning}
        />

        <View style={{ flex: 1, minHeight: isDiaryView ? timelineCanvasHeight : 0 }}>
          {isDiaryView ? (
            <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
              <DayRecordCard
                todayDiary={todayDiary}
                selectedDate={selectedDate}
                onClose={handleCloseRecordPanel}
                onDiarySaved={onDiarySaved}
                onAccessoryStateChange={onDayRecordAccessoryStateChange}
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
                  focusMinutesByPlan={focusMinutesByPlan}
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
