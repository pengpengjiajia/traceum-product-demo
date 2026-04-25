/**
 * DaseinView - 此在视图（自我觉知的镜子）
 *
 * 布局哲学：首屏是感受而非信息。
 * 不展示零（零是沉默，沉默不需要被数字化）。
 * 当前行动聚焦放大，未来行动降级为淡灰。
 *
 * 布局顺序（存在优先）：
 * 1. 日期头
 * 2. 晨曦区域（一日之形 + 智能晨语）
 * 3. 当下区块（行动列表·第一眼 = 你的存在）
 * 4. 时间河流（向下滚动 = 从做走向看）
 * 6. 最近沉思
 * 7. 规划入口
 *
 * v5: 布局重构 · 存在优先 — WeekStrip 删除，行动列表上移至首屏
 *   - ActionRow / TidalEnergyRow → TidalEnergyRow.js
 *   - 当下区块 → TidalFlowSection.js
 *   - 晨曦区域 → DawnHeader.js
 *   - 日记弹出 → DiarySheetContent.js
 *   - 图谱/设置手势 → useOverlayGesture.js
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { LayoutAnimation } from "react-native";
import styles from "./DaseinView.styles";
import FocusTimer from "./FocusTimer";
import DaseinViewContent from "./DaseinViewContent";

import { getThoughtsAndDiariesByDate } from "@shared/database";
import { getDiaryHint } from "../utils/diaryHintEngine";

import GraphOverlay from "./GraphOverlay";
import SettingsOverlay from "./SettingsOverlay";
import DurationPickerModal from "./DurationPickerModal";

import useDaseinData from "../hooks/useDaseinData";
import useDaseinHandlers from "../hooks/useDaseinHandlers";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";

import { ActionRow } from "./TidalEnergyRow";
import useOverlayGesture from "../hooks/useOverlayGesture";
import { formatLocalDate } from "@shared/utils/date";

// =============================================
// 主组件
// =============================================
const DaseinView = ({
  plans,
  habitLogs,
  habitMoods,
  unifiedActions,
  onRefresh,
  onOpenPlanDetail,
  onOpenCreateHabit,
  onCheckIn,
  onCreateAction,
  onEventTimeUpdate,
  navigation,
  COLORS,
  isDarkBg: _isDarkBgProp, // kept for backward compat but unused
  onSearch,
  onAdd,
  graphData,
}) => {
  const ac = useAdaptiveColors("schedule");
  // --- (已废弃：日记卡片展开动画) ---

  // =============================================
  // 数据（来自 useDaseinData Hook）
  // =============================================
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatLocalDate(today), [today]);

  const [selectedDate, setSelectedDateRaw] = useState(todayStr);
  const setSelectedDate = useCallback((date) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedDateRaw(date);
  }, []);
  const isSelectedToday = selectedDate === todayStr;

  // ★ 时间河流 × 指针同步：0~1 表示一天内的时间进度
  const [timeProgress, setTimeProgress] = useState(null);
  const [exploreTimeMins, setExploreTimeMins] = useState(null); // 探索模式时间（分钟），非探索时为 null

  const isCheckedOnDate = useCallback(
    (id, dateStr) => habitLogs[id]?.has(dateStr) || false,
    [habitLogs],
  );
  const isCheckedToday = useCallback(
    (id) => isCheckedOnDate(id, todayStr),
    [isCheckedOnDate, todayStr],
  );

  const {
    linkedThoughts,
    setShowPilePicker,
    focusMinutes,
    todayDiary,
    todayThoughts,
    selectedActions,
    focusDailyData,
    focusEmaDailyData,
    moodDailyData,
    streamDailyData,
    lifeTextureData,
    lifeTextureDetailedData,
    loadFocusStats,
    loadFocusHistory,
    loadAllPilesForPicker,
    loadSelectedDiary,
    loadTodayThoughts,
  } = useDaseinData({
    plans,
    habitLogs,
    habitMoods,
    selectedDate,
    todayStr,
    isCheckedToday,
    onRefresh,
  });

  // ---- 潮汐流预计算（必须在 useDaseinHandlers 之前，因 handleCapsuleCapture 依赖 timedActions）----
  const { timedActions, untimedActions } = useMemo(
    () => ({
      timedActions: selectedActions.filter((a) => a.start_time),
      untimedActions: selectedActions.filter((a) => !a.start_time),
    }),
    [selectedActions],
  );

  // =============================================
  // 事件处理（来自 useDaseinHandlers Hook）
  // =============================================
  const {
    todayMoments,
    handleViewMoment,
    handleCapsuleCapture,
    handleMomentRecord,
    actionThoughtsMap,
    handleThoughtPress,
    showFocusTimer,
    durationPickerVisible,
    pendingCheckIn,
    handleStartFocus,
    handleCloseFocusTimer,
    handleFocusComplete,
    handleCheckIn,
    handleCancelCheckIn,
    handleEnergyFill,
    handleDurationClose,
    handleDurationComplete,
    handleDiaryPress,
  } = useDaseinHandlers({
    navigation,
    selectedDate,
    todayStr,
    timedActions,
    exploreTimeMins,
    habitLogs,
    todayDiary,
    onCheckIn,
    onRefresh,
    loadFocusStats,
    loadFocusHistory,
    loadSelectedDiary,
  });

  // ---- UI 状态 ----
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [isDaseinView, setIsDaseinView] = useState(false);
  const handleToggleDaseinView = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsDaseinView((v) => !v);
  }, []);

  // ── 纹理标记 · 悬浮预览卡片 ──
  const [texturePreview, setTexturePreview] = useState(null);

  // ── 每分钟更新的时间字符串（驱动时间指针移动）──
  const [nowStr, setNowStr] = useState(() => {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
  });
  useEffect(() => {
    const timer = setInterval(() => {
      const n = new Date();
      setNowStr(
        `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`,
      );
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // ── 能量条/指针拖拽时锁定滚动 ──
  const scrollViewRef = useRef(null);
  const handleScrollLock = useCallback((locked) => {
    // ★ 原生级同步禁用：绕过 React 异步 setState，立即在原生层禁用 ScrollView
    scrollViewRef.current?.setNativeProps({ scrollEnabled: !locked });
    setScrollEnabled(!locked);
  }, []);

  // ---- 图谱/设置 overlay（提取到 useOverlayGesture hook）----
  const tabBarVis = useTabBarVisibility();
  const {
    graphOpen,
    graphPeekAnim,
    handleCloseGraph,
    handleGraphNodePress,
    settingsOpen,
    settingsPeekAnim,
    handleCloseSettings,
    pullDownPan,
    handleScroll,
    handleScrollEndDrag,
    handleScrollLayout,
    handleScrollContentSizeChange,
    wrappedScrollLock,
  } = useOverlayGesture({
    plans,
    onOpenPlanDetail,
    tabBarVis,
    onScrollLock: handleScrollLock,
    navigation,
  });

  // ── 动态状态机：探索模式下的标题标签 ──
  const exploreLabel = useMemo(() => {
    // SKILL L198: 未探索 OR 探索日期===今天 → 均显示「当下」
    if (exploreTimeMins === null) return null;
    if (selectedDate === todayStr) return null; // 今天探索：仍是「当下」

    const d = new Date(selectedDate + "T00:00:00");
    const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const w = weekdays[d.getDay()];
    return `${m}月${day}日 周${w}`;
  }, [selectedDate, todayStr, exploreTimeMins]);

  // ---- 仪表盘预计算（避免 JSX 内 .filter/.reduce）----
  const checkedCount = useMemo(
    () => selectedActions.filter((a) => isCheckedToday(a.id)).length,
    [selectedActions, isCheckedToday],
  );
  const thoughtCount = useMemo(
    () => linkedThoughts.reduce((sum, g) => sum + g.thoughts.length, 0),
    [linkedThoughts],
  );

  const handlePileSettings = useCallback(() => {
    loadAllPilesForPicker();
    setShowPilePicker(true);
  }, [loadAllPilesForPicker, setShowPilePicker]);

  // ---- 辅助：计算时长文字 ----
  const calcDuration = useCallback((start, end) => {
    if (!start || !end) return null;
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    let diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) return null;
    if (diff >= 60) {
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      if (m === 0) return `${h}h`;
      if (m === 30) return `${h}.5h`;
      return `${h}h${m}m`;
    }
    return `${diff}m`;
  }, []);

  // =============================================
  // 渲染：行动条目（useCallback 缓存）
  // =============================================
  // ── 日记提示语（呼吸式，§3.4 ❸ 邀请层）──
  const currentActionTitle = useMemo(() => {
    if (selectedDate !== todayStr) return null;
    for (let i = timedActions.length - 1; i >= 0; i--) {
      if (timedActions[i].start_time <= nowStr) return timedActions[i].title;
    }
    return null;
  }, [timedActions, nowStr, selectedDate, todayStr]);

  const avgMood = useMemo(() => {
    const checked = selectedActions.filter(
      (a) => isCheckedToday(a.id) && a._lastMood > 0,
    );
    if (checked.length === 0) return null;
    return checked.reduce((s, a) => s + a._lastMood, 0) / checked.length;
  }, [selectedActions, isCheckedToday]);

  const diaryHintText = useMemo(
    () =>
      getDiaryHint({
        hour: new Date().getHours(),
        checkedCount,
        focusMinutes,
        currentActionTitle,
        avgMood,
        thoughtCount,
      }),
    [checkedCount, focusMinutes, currentActionTitle, avgMood, thoughtCount],
  );

  const renderAction = useCallback(
    (action) => (
      <ActionRow
        key={action.id}
        action={action}
        onPress={onOpenPlanDetail}
        onCheckIn={handleCheckIn}
        onEnergyFill={handleEnergyFill}
        calcDuration={calcDuration}
        selectedDate={selectedDate}
        onScrollLock={handleScrollLock}
        onCancelCheckIn={handleCancelCheckIn}
      />
    ),
    [
      onOpenPlanDetail,
      handleCheckIn,
      handleEnergyFill,
      calcDuration,
      selectedDate,
      handleScrollLock,
      handleCancelCheckIn,
    ],
  );

  // =============================================
  // 主渲染
  // =============================================
  return (
    <>
      <DaseinViewContent
        ac={ac}
        styles={styles}
        scrollViewRef={scrollViewRef}
        scrollEnabled={scrollEnabled}
        pullDownPan={pullDownPan}
        handleScroll={handleScroll}
        handleScrollEndDrag={handleScrollEndDrag}
        handleScrollLayout={handleScrollLayout}
        handleScrollContentSizeChange={handleScrollContentSizeChange}
        selectedDate={selectedDate}
        streamDailyData={streamDailyData}
        focusDailyData={focusDailyData}
        moodDailyData={moodDailyData}
        lifeTextureData={lifeTextureData}
        lifeTextureDetailedData={lifeTextureDetailedData}
        isSelectedToday={isSelectedToday}
        timeProgress={timeProgress}
        setSelectedDate={setSelectedDate}
        navigation={navigation}
        focusEmaDailyData={focusEmaDailyData}
        wrappedScrollLock={wrappedScrollLock}
        setExploreTimeMins={setExploreTimeMins}
        setTimeProgress={setTimeProgress}
        setTexturePreview={setTexturePreview}
        texturePreview={texturePreview}
        selectedActions={selectedActions}
        timedActions={timedActions}
        untimedActions={untimedActions}
        todayStr={todayStr}
        nowStr={nowStr}
        exploreTimeMins={exploreTimeMins}
        exploreLabel={exploreLabel}
        todayDiary={todayDiary}
        todayThoughts={todayThoughts}
        diaryHintText={diaryHintText}
        actionThoughtsMap={actionThoughtsMap}
        onOpenPlanDetail={onOpenPlanDetail}
        handleEnergyFill={handleEnergyFill}
        calcDuration={calcDuration}
        handleCancelCheckIn={handleCancelCheckIn}
        handleDiaryPress={handleDiaryPress}
        loadSelectedDiary={loadSelectedDiary}
        loadTodayThoughts={loadTodayThoughts}
        handleThoughtPress={handleThoughtPress}
        handleMomentRecord={handleMomentRecord}
        handleStartFocus={handleStartFocus}
        onAdd={onAdd}
        handlePileSettings={handlePileSettings}
        isDaseinView={isDaseinView}
        handleToggleDaseinView={handleToggleDaseinView}
        todayMoments={todayMoments}
        handleViewMoment={handleViewMoment}
        handleCapsuleCapture={handleCapsuleCapture}
        renderAction={renderAction}
        getThoughtsAndDiariesByDate={getThoughtsAndDiariesByDate}
      />

      {/* ====== 专注计时器 Modal ====== */}
      <FocusTimer
        visible={showFocusTimer}
        onClose={handleCloseFocusTimer}
        actions={unifiedActions}
        onCheckIn={onCheckIn}
        onComplete={handleFocusComplete}
      />

      {/* ====== ⚠️ 关系图谱覆盖层 — 跟手交互，勿修改（见 gesture-principles.md）====== */}
      <GraphOverlay
        visible={graphOpen}
        peekAnim={graphPeekAnim}
        onClose={handleCloseGraph}
        graphData={graphData}
        onNodePress={handleGraphNodePress}
      />

      {/* ====== 设置覆盖层 — 底部上滑呼出（与图谱对称）====== */}
      <SettingsOverlay
        visible={settingsOpen}
        peekAnim={settingsPeekAnim}
        onClose={handleCloseSettings}
        navigation={navigation}
      />

      {/* ====== 打卡完成度选择器 ====== */}
      <DurationPickerModal
        visible={durationPickerVisible}
        pendingCheckIn={pendingCheckIn}
        onClose={handleDurationClose}
        onComplete={handleDurationComplete}
      />

      {/* 日记已直接由 navigation.navigate('BioDetail') 从底部弹出，无需额外 overlay */}
    </>
  );
};

export default DaseinView;
