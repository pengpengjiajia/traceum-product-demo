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

import React, { useMemo, useCallback, useRef, useState, useEffect } from "react";
import { View, Animated } from "react-native";
import DayRecordCard from "./DayRecordCard";
import MomentBubble from "./MomentBubble";
import TidalTimelinePane from "./TidalTimelinePane";
import { resolveTimelineHeight } from "./TidalTimelinePane.parts";
import getSunTimes from "@shared/utils/sunTimes";
import {
  toMins,
  toTimeStr,
  getEndMins,
} from "./breathing-timeline/BreathingTimeline.constants";
import { getAwakeDayTimeRange } from "./breathing-timeline/timeMapping";
import usePointerSystem from "./breathing-timeline/usePointerSystem";
import TidalFlowHeader from "./TidalFlowHeader";

const weekDayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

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
  onMomentRecord,
  onViewMoment,
  onCapsuleCapture,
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
  const isToday = selectedDate === todayStr;
  const selectedMonth = useMemo(() => {
    const month = Number(selectedDate?.split("-")?.[1]);
    return Number.isFinite(month) ? month : undefined;
  }, [selectedDate]);
  const sunTimes = useMemo(() => getSunTimes(selectedMonth), [selectedMonth]);
  const timelineTimeRange = useMemo(
    () => getAwakeDayTimeRange(sunTimes.sunriseMins),
    [sunTimes.sunriseMins],
  );
  const timelineCanvasHeight = useMemo(
    () => resolveTimelineHeight(timedActions, timelineCanvasMinHeight),
    [timedActions, timelineCanvasMinHeight],
  );

  // ── 日记/想法面板开关 + 渐入渐出动画 ──
  const [isDiaryView, setIsDiaryView] = useState(false);
  const [recordCardTab, setRecordCardTab] = useState("diary");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // 关闭：1→0 后卸载
  const toggleDiaryView = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => setIsDiaryView(false));
  }, [fadeAnim]);

  // 打开日记Tab：挂载 → 0→1
  const openDiaryTab = useCallback(() => {
    fadeAnim.setValue(0);
    setRecordCardTab("diary");
    setIsDiaryView(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // 打开想法Tab：挂载 → 0→1
  const openThoughtsTab = useCallback(() => {
    fadeAnim.setValue(0);
    setRecordCardTab("thoughts");
    setIsDiaryView(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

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

  // 当前行动索引
  const currentIdx = useMemo(() => {
    if (!isToday) return -1;
    const nm = toMins(nowStr);
    return timedActions.findIndex((a) => {
      const s = toMins(a.start_time);
      const e = getEndMins(a);
      return nm >= s && nm < e;
    });
  }, [isToday, nowStr, timedActions]);

  // displayTime — 胶囊时间显示
  const displayTime = toTimeStr(effectiveMins);

  // selectedDateLabel
  const selectedDateLabel = useMemo(() => {
    if (isToday) return null;
    const [, m, d] = selectedDate.split("-");
    const dt = new Date(selectedDate + "T00:00:00");
    return `${parseInt(m)}/${parseInt(d)} ${weekDayNames[dt.getDay()]}`;
  }, [isToday, selectedDate]);

  // momentBubble
  const [showMomentBubble, setShowMomentBubble] = useState(false);

  const handleMomentSubmit = useCallback(
    (data) => {
      setShowMomentBubble(false);
      onMomentRecord?.({
        ...data,
        actionId: null,
        actionTitle: null,
      });
    },
    [onMomentRecord],
  );

  // shouldHint — 指针提示动画
  const shouldHint = isToday && currentIdx >= 0;

  // 按愿景分组行动
  const daseinGroups = useMemo(() => {
    if (!isDaseinView) return [];
    const groups = {};
    selectedActions.forEach((a) => {
      const key = a._visionId || "__none__";
      if (!groups[key]) {
        groups[key] = {
          id: key,
          title: a._visionTitle || null,
          soul: a._soul,
          actions: [],
        };
      }
      groups[key].actions.push(a);
    });
    return Object.values(groups).sort((a, b) =>
      a.id === "__none__" ? 1 : b.id === "__none__" ? -1 : 0,
    );
  }, [isDaseinView, selectedActions]);

  const toggleDaseinView = useCallback(() => {
    onToggleDaseinView?.();
  }, [onToggleDaseinView]);

  // ================================================================
  // ★ 标题动画：单值淡出 → 切换内容 → 淡入
  // ================================================================
  const titleFade = useRef(new Animated.Value(1)).current;
  const targetTitle = exploreLabel || (isDaseinView ? "朝向" : "当下");
  const [displayedTitle, setDisplayedTitle] = useState(
    () => exploreLabel || (isDaseinView ? "朝向" : "当下"),
  );

  useEffect(() => {
    if (displayedTitle === targetTitle) return;
    Animated.timing(titleFade, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setDisplayedTitle(targetTitle);
      Animated.timing(titleFade, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start();
    });
  }, [displayedTitle, targetTitle, titleFade]);

  // ★ 临近此刻标记：指针在某个 moment ±15分钟内时，胶囊右侧显示该想法
  const nearMoment = useMemo(() => {
    if (todayMoments.length === 0) return null;
    let closest = null;
    let minDiff = Infinity;
    for (const m of todayMoments) {
      const [mh, mm2] = (m.time_point || "00:00").split(":").map(Number);
      const mMins = mh * 60 + mm2;
      const diff = Math.abs(effectiveMins - mMins);
      if (diff <= 15 && diff < minDiff) {
        minDiff = diff;
        closest = m;
      }
    }
    return closest;
  }, [todayMoments, effectiveMins]);

  // ★ 胶囊上下文状态机（SKILL 铁律 #11）
  const capsuleState = useMemo(() => {
    const isDragging = dragTimeStr != null;

    if (!isDragging) {
      // 当下（未拖拽）: 时间 + “记录”
      return { label: "记录想法", mode: "record", hasDot: false };
    }

    if (nearMoment) {
      // 拖到某时段 · 有想法
      return { label: nearMoment.title, mode: "viewMoment", hasDot: true };
    }

    // 拖到某时段 · 无想法 → 记录/安排行动
    if (!isToday) {
      const isPastDate = selectedDate < todayStr;
      return {
        label: isPastDate ? "记录行动" : "安排行动",
        mode: "addAction",
        hasDot: false,
      };
    }

    const nowMins = toMins(nowStr);
    return {
      label: effectiveMins < nowMins ? "记录行动" : "安排行动",
      mode: "addAction",
      hasDot: false,
    };
  }, [dragTimeStr, nearMoment, isToday, selectedDate, todayStr, effectiveMins, nowStr]);

  // ★ 胶囊点击（Pressable onPress）
  const handleCapsulePress = useCallback(() => {
    if (capsuleState.mode === "record") {
      openThoughtsTab();
    } else if (capsuleState.mode === "viewMoment" && nearMoment) {
      onViewMoment?.(nearMoment);
    } else if (capsuleState.mode === "addAction") {
      onAdd?.({ startTime: displayTime });
    }
  }, [capsuleState.mode, nearMoment, openThoughtsTab, onViewMoment, onAdd, displayTime]);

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
                onClose={toggleDiaryView}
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

      {/* ── MomentBubble ── */}
      <MomentBubble
        visible={showMomentBubble}
        timePoint={displayTime || nowStr}
        onSubmit={handleMomentSubmit}
        onDismiss={() => setShowMomentBubble(false)}
      />
    </>
  );
});

export default TidalFlowSection;
