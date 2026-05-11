/**
 * DaseinView - 此在视图（自我觉知的镜子）
 *
 * 布局哲学：首屏是感受而非信息。
 * 不展示零（零是沉默，沉默不需要被数字化）。
 * 当前行动聚焦放大，未来行动降级为淡灰。
 *
 * 布局顺序（存在优先）：
 * 1. 周日期条
 * 2. 当下区块（行动列表·第一眼 = 你的存在）
 *
 * v6: 首页仅保留轻量周日期条，复杂专注趋势移入回望
 *   - shared ActionRow → TidalEnergyRow.js
 *   - 当下区块 → TidalFlowSection.js
 *   - 日记弹出 → DiarySheetContent.js
 *   - 图谱/设置手势 → useOverlayGesture.js
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { LayoutAnimation } from "react-native";
import styles from "./DaseinView.styles";
import FocusTimer from "./FocusTimer";
import DaseinViewContent from "./DaseinViewContent";

import { getDiaryHint } from "../utils/diaryHintEngine";

import GraphOverlay from "./GraphOverlay";
import SettingsOverlay from "./SettingsOverlay";
import DurationPickerModal from "./DurationPickerModal";

import useDaseinData from "../hooks/useDaseinData";
import useDaseinHandlers from "../hooks/useDaseinHandlers";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";

import { ActionRow } from "./TidalEnergyRow";
import useOverlayGesture from "../hooks/useOverlayGesture";
import { formatLocalDate } from "@shared/utils/date";
import { useFocusEffect } from "@react-navigation/native";
import {
  getActionEndTime,
  getActionStartTime,
  hasActionTimeAnchor,
} from "../utils/actionTime";
import {
  saveActionMomentThought,
  deleteEmptyActionMomentThought,
  getExistingActionMomentThought,
  hasMeaningfulMarkdownContent,
} from "@shared/database";

const EN_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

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
  const { t } = useLanguage();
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
    focusMinutesByPlan,
    focusDisplay,
    todayDiary,
    todayThoughts,
    selectedActions,
    loadFocusStats,
    loadAllPilesForPicker,
    loadSelectedDiary,
    loadTodayThoughts,
  } = useDaseinData({
    plans,
    habitLogs,
    habitMoods,
    selectedDate,
    isCheckedToday,
    onRefresh,
  });

  // ---- 潮汐流预计算：主行动列表由 TidalNowStripPane 统一接收 selectedActions ----
  const timedActions = useMemo(
    () => selectedActions.filter(hasActionTimeAnchor),
    [selectedActions],
  );

  useFocusEffect(
    useCallback(() => {
      loadSelectedDiary();
      loadTodayThoughts();
    }, [loadSelectedDiary, loadTodayThoughts]),
  );

  // =============================================
  // 事件处理（来自 useDaseinHandlers Hook）
  // =============================================
  const {
    todayMoments,
    handleViewMoment,
    actionThoughtsMap,
    loadActionThoughts,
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
    habitLogs,
    todayDiary,
    onCheckIn,
    onRefresh,
    loadFocusStats,
    loadSelectedDiary,
  });

  // ---- UI 状态 ----
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [isDaseinView, setIsDaseinView] = useState(false);
  const handleToggleDaseinView = useCallback(() => {
    setIsDaseinView((v) => !v);
  }, []);

  // ── 行动记录模式（单一真相源 → 此处持有）──
  const [recordMode, setRecordMode] = useState("idle"); // 'idle' | 'recording'
  const enterRecordMode = useCallback(() => {
    if (selectedDate > todayStr) return; // 未来日期禁止
    if (isDaseinView) setIsDaseinView(false); // 朝向→当下
    setRecordMode("recording");
  }, [selectedDate, todayStr, isDaseinView]);
  const exitRecordMode = useCallback(() => setRecordMode("idle"), []);

  // ── 行动记录导航：recording 模式下点击行动卡 → BioDetail（日记编辑器）──
  // 同天同行动复用唯一 thought（lazy 创建：只查不建，首次保存时才 INSERT）
  const handleActionRecord = useCallback(
    async (action) => {
      exitRecordMode();

      // 查询当天是否已有 action_moment thought
      const existing = await getExistingActionMomentThought(
        action.id,
        selectedDate,
      );

      const autoTitle = `${selectedDate} ${action.title || ""}`.trim();

      // 已有 → 带 id 打开（复用）；没有 → 不带 id 打开（lazy create on save）
      const bioItem = existing
        ? {
          id: existing.id,
          title: existing.title,
          content: existing.content,
          images: existing.images,
          date: existing.date,
          type: "thought",
        }
        : { type: "thought", date: selectedDate };

      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (newBioItem) => {
          // 业务空判断：action_moment 标题不算内容
          const hasContent =
            hasMeaningfulMarkdownContent(newBioItem.content) ||
            (newBioItem.images && newBioItem.images.length > 0);
          if (!hasContent) {
            if (newBioItem.id) {
              await deleteEmptyActionMomentThought(newBioItem.id);
            }
            loadActionThoughts();
            return null;
          }
          const thoughtId = await saveActionMomentThought({
            actionId: action.id,
            dateStr: selectedDate,
            title: newBioItem.title || autoTitle,
            content: newBioItem.content,
            images: newBioItem.images,
            thoughtId: newBioItem.id || null,
          });
          loadActionThoughts();
          return thoughtId;
        },
        onEmptySave: async (thoughtId) => {
          await deleteEmptyActionMomentThought(thoughtId);
          loadActionThoughts();
        },
        defaultTitle: existing ? undefined : autoTitle,
      });
    },
    [exitRecordMode, navigation, selectedDate, loadActionThoughts],
  );

  // ── 专注完成后：刷新数据 + 若用户选择记录则导航到日记本 ──
  const handleFocusCompleteWithRecord = useCallback(
    (result = {}) => {
      handleFocusComplete(result);
      const { wantsRecord } = result;
      if (!wantsRecord) return;
      // 延迟一帧确保 FocusTimer resetAndClose 已执行
      setTimeout(() => {
        handleDiaryPress();
      }, 100);
    },
    [handleFocusComplete, handleDiaryPress],
  );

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
    overlayPanGesture,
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
    disabled: recordMode === "recording",
  });

  // ── 日期上下文标题：非今天时展示所选日期 ──
  const exploreLabel = useMemo(() => {
    if (selectedDate === todayStr) return null;

    const d = new Date(selectedDate + "T00:00:00");
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return t("schedule.date.monthDay", "{{month}}月{{day}}日", {
      month: m,
      monthName: EN_MONTH_NAMES[m - 1],
      day,
    });
  }, [selectedDate, t, todayStr]);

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
      const startTime = getActionStartTime(timedActions[i]);
      if (startTime && startTime <= nowStr) return timedActions[i].title;
    }
    return null;
  }, [timedActions, nowStr, selectedDate, todayStr]);

  const diaryHintText = useMemo(
    () =>
      getDiaryHint({
        hour: new Date().getHours(),
        checkedCount,
        focusMinutes,
        currentActionTitle,
        avgMood: null,
        thoughtCount,
        t,
      }),
    [checkedCount, focusMinutes, currentActionTitle, thoughtCount, t],
  );

  const isCurrentTimedAction = useCallback(
    (action) => {
      const start = getActionStartTime(action);
      if (selectedDate !== todayStr || !start) return false;
      const end = getActionEndTime(action) || start;
      return start <= nowStr && nowStr < end;
    },
    [nowStr, selectedDate, todayStr],
  );

  const renderAction = useCallback(
    (action, anchorProps = {}) => {
      console.log('[DIARY-DEBUG] renderAction recordMode:', recordMode, 'action:', action.id);
      return (
        <ActionRow
          key={action.id}
          action={action}
          onPress={recordMode === "recording" ? handleActionRecord : onOpenPlanDetail}
          onCheckIn={handleCheckIn}
          onEnergyFill={handleEnergyFill}
          calcDuration={calcDuration}
          selectedDate={selectedDate}
          onScrollLock={handleScrollLock}
          onCancelCheckIn={handleCancelCheckIn}
          isCurrent={isCurrentTimedAction(action)}
          linkedThoughts={actionThoughtsMap?.[action.id] || []}
          {...anchorProps}
        />
      );
    },
    [
      recordMode,
      handleActionRecord,
      onOpenPlanDetail,
      handleCheckIn,
      handleEnergyFill,
      calcDuration,
      selectedDate,
      handleScrollLock,
      handleCancelCheckIn,
      isCurrentTimedAction,
      actionThoughtsMap,
    ],
  );

  // ── 页面失焦时退出记录模式 ──
  useFocusEffect(
    useCallback(() => {
      return () => {
        setRecordMode((m) => (m === "recording" ? "idle" : m));
      };
    }, []),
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
        overlayPanGesture={overlayPanGesture}
        handleScroll={handleScroll}
        handleScrollEndDrag={handleScrollEndDrag}
        handleScrollLayout={handleScrollLayout}
        handleScrollContentSizeChange={handleScrollContentSizeChange}
        selectedDate={selectedDate}
        isSelectedToday={isSelectedToday}
        setSelectedDate={setSelectedDate}
        navigation={navigation}
        wrappedScrollLock={wrappedScrollLock}
        selectedActions={selectedActions}
        timedActions={timedActions}
        todayStr={todayStr}
        nowStr={nowStr}
        exploreLabel={exploreLabel}
        todayDiary={todayDiary}
        todayThoughts={todayThoughts}
        diaryHintText={diaryHintText}
        focusDisplay={focusDisplay}
        actionThoughtsMap={actionThoughtsMap}
        focusMinutesByPlan={focusMinutesByPlan}
        onOpenPlanDetail={onOpenPlanDetail}
        handleEnergyFill={handleEnergyFill}
        calcDuration={calcDuration}
        handleCancelCheckIn={handleCancelCheckIn}
        handleDiaryPress={handleDiaryPress}
        loadSelectedDiary={loadSelectedDiary}
        loadTodayThoughts={loadTodayThoughts}
        handleThoughtPress={handleThoughtPress}
        handleStartFocus={handleStartFocus}
        onAdd={onAdd}
        handlePileSettings={handlePileSettings}
        isDaseinView={isDaseinView}
        handleToggleDaseinView={handleToggleDaseinView}
        recordMode={recordMode}
        enterRecordMode={enterRecordMode}
        exitRecordMode={exitRecordMode}
        todayMoments={todayMoments}
        handleViewMoment={handleViewMoment}
        renderAction={renderAction}

      />

      {/* ====== 专注计时器 Modal ====== */}
      <FocusTimer
        visible={showFocusTimer}
        onClose={handleCloseFocusTimer}
        actions={unifiedActions}
        onCheckIn={onCheckIn}
        onComplete={handleFocusCompleteWithRecord}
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
