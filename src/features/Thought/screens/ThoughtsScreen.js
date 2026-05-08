import React, { useState, useEffect, useRef, useCallback } from "react";
import { Alert, StyleSheet, StatusBar } from "react-native";
import s from "./ThoughtsScreen.styles";
import { SafeAreaView } from "react-native-safe-area-context";

import useThoughtInput from "@shared/hooks/useThoughtInput";

import { usePlanNavigation } from "@shared/hooks/usePlanNavigation";
import { usePlanActions } from "@shared/hooks/usePlanActions";
import useThoughtCategories from "../hooks/useThoughtCategories";
import useThoughtsScreenData from "../hooks/useThoughtsScreenData";
import useThoughtsScreenFocusRefresh from "../hooks/useThoughtsScreenFocusRefresh";

import usePlanFormState from "@shared/hooks/usePlanFormState";
import {
  updateThought,
  createManualLink,
} from "@shared/database";
import ThoughtCard from "../components/ThoughtCard";
import ThoughtsModals from "../components/ThoughtsModals";
import usePileMenuAction from "@shared/hooks/usePileMenuAction";
import PilePlanPickerModal from "../components/PilePlanPickerModal";
import ThoughtsSelectionEditBar from "../components/ThoughtsSelectionEditBar";
import ThoughtsScreenContent from "../components/ThoughtsScreenContent";

import { useTheme } from "@shared/context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import { useScheduleData } from "@features/Schedule/hooks/useScheduleData";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";
import HOME_LAYOUT from "@shared/theme/homeLayout";
import useThoughtsScreenActions from "../hooks/useThoughtsScreenActions";
import {
  setThoughtMoveDraft,
  takeThoughtMoveDraft,
} from "../state/thoughtMoveDraft";

const PILE_HEADER_DEFER_MS = 340;
const PILE_ENTRY_CONSUME_MS = 900;

export default function ThoughtsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors("thoughts");
  const { t } = useLanguage();
  const tabBarVis = useTabBarVisibility();
  const currentPile = route.params?.pile;
  const [isMoveMode, setIsMoveMode] = useState(false);
  const [moveTargetCategoryId, setMoveTargetCategoryId] = useState(null);
  const [moveDraftItems, setMoveDraftItems] = useState([]);
  const [pendingMoveTargetId, setPendingMoveTargetId] = useState(null);
  const [pendingMoveBeginToken, setPendingMoveBeginToken] = useState(0);
  const clearMoveDraftItems = useCallback(() => setMoveDraftItems([]), []);

  // Plan & Project State (must be before screen data hook)
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null); // For Standalone Projects
  const [isPlanDetailVisible, setIsPlanDetailVisible] = useState(false);
  const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
  const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);

  const {
    diaries,
    thoughts,
    selectedPlanItems,
    setSelectedPlanItems,
    loadDiaries,
    loadCategoryBoards,
    loadThoughts,
  } = useThoughtsScreenData({
    currentPile,
    isHabitDetailVisible,
    selectedPlan,
  });

  // --- Shared thought input hook ---
  const loadThoughtsRef = useRef(() => {});
  loadThoughtsRef.current = loadThoughts;
  const thoughtInput = useThoughtInput({
    navigation,
    loadThoughts: (...args) => loadThoughtsRef.current(...args),
    loadDiaries,
  });
  const {
    setInputText,
    setDiaryTitle,
    setSelectedImages,
    setEditingDiaryId,
    isAddModalVisible,
    setIsAddModalVisible,
    startEditing,
    handleSaveFromDetail,
    handleDeleteFromDetail,
  } = thoughtInput;

  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedThoughtIds, setSelectedThoughtIds] = useState(new Set());
  const [searchVisible, setSearchVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDraggingCategory, setIsDraggingCategory] = useState(false);

  // 动画隐藏/显示底部系统导航栏
  useEffect(() => {
    if (isSelectionMode || searchVisible) tabBarVis?.hide();
    else tabBarVis?.show();
  }, [isSelectionMode, searchVisible, tabBarVis]);

  // Modal State — Plan Form（提取到共享 Hook）
  const planForm = usePlanFormState();
  const {
    isHabitCreateModalVisible,
    setIsHabitCreateModalVisible,
    parentPlanId,
    setParentPlanId,
    upgradeSourceHabit,
    setUpgradeSourceHabit,
  } = planForm;

  // Schedule Data Hook
  // 当打卡需要量化输入时，进入原生规划详情页填写，保持右滑返回一致。
  const scheduleData = useScheduleData((plan) => {
    navigation.navigate("SchedulePlanDetail", {
      detailType: "habit",
      plan,
    });
  });
  const { plans, loadPlans, loadHabitLogs } = scheduleData;

  // 想法堆内页面判断
  const isInsidePile = !!route.params?.pile;
  const [pileEntryPosition, setPileEntryPosition] = useState(
    route.params?.pilePosition || null,
  );
  const [isPileEntrySettling, setIsPileEntrySettling] = useState(
    !!route.params?.pilePosition,
  );
  const {
    activeDrawerTab,
    pillsData,
    displayItems,
    isLeafTabSelected,
    loadTabContent,
    handlePillPress,
    // 编辑模式回调（顶层）
    handlePillAdd,
    handlePillDelete,
    handlePillRename,
    handlePillReorder,
    // N级子栏
    selectionPath,
    subPillRows,
    handleSubPillPress,
    handleSubCategoryAdd,
    handleSubCategoryDelete,
    handleSubCategoryReorder,
  } = useThoughtCategories({
    thoughts,
    isInsidePile,
    onDataChanged: loadThoughts,
    isMoveMode,
    setMoveTargetCategoryId,
  });

  const {
    pileLinkedPlans,
    showPilePlanPicker,
    setShowPilePlanPicker,
    handleCreatePile,
    handleAddThought,
    handleBatchDelete,
    handleBatchPin,
    handleMoveSelected,
    isMoveReady,
    selectedItemsForMoveDraft,
    selectionSourceKind,
    canCreatePileFromSelection,
    canMoveSelectionIntoPile,
    handleAddVision,
    handleAddStandaloneProject,
    editBarPinLabel,
    handleThoughtsEditToggle,
    handleOpenCurrentPileWhiteboard,
    handleRenameCurrentPile,
    handleSubPillDeletePrompt,
    handleSubPillAddPrompt,
    handleUnlinkPilePlan,
    loadPileLinkedPlans,
    refreshThoughtLists,
  } = useThoughtsScreenActions({
    navigation,
    currentPile,
    activeDrawerTab,
    isSelectionMode,
    selectedThoughtIds,
    setSelectedThoughtIds,
    thoughts,
    displayItems,
    isMoveMode,
    setIsMoveMode,
    moveTargetCategoryId,
    setMoveTargetCategoryId,
    isLeafTabSelected,
    setIsSelectionMode,
    setIsEditing,
    loadThoughts,
    loadPlans,
    loadTabContent,
    handleSaveFromDetail,
    handleDeleteFromDetail,
    handleSubCategoryDelete,
    handleSubCategoryAdd,
    moveDraftItems,
    onClearMoveDraftItems: clearMoveDraftItems,
  });

  const consumeThoughtMoveDraft = useCallback(() => {
    const draft = takeThoughtMoveDraft();
    if (!draft) return;

    const ids = Array.isArray(draft.ids) ? draft.ids : [];
    if (ids.length === 0) return;

    setSelectedThoughtIds(new Set(ids));
    setMoveDraftItems(Array.isArray(draft.items) ? draft.items : []);
    setIsSelectionMode(true);
    setIsEditing(false);
    setIsMoveMode(false);
    setMoveTargetCategoryId(null);
    setPendingMoveTargetId(draft.targetId ?? null);
    setPendingMoveBeginToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (navigation.isFocused?.()) {
      consumeThoughtMoveDraft();
    }
    const unsubscribe = navigation.addListener("focus", consumeThoughtMoveDraft);
    return unsubscribe;
  }, [consumeThoughtMoveDraft, navigation]);

  const handledPendingMoveTokenRef = useRef(0);
  useEffect(() => {
    if (
      pendingMoveBeginToken === 0 ||
      handledPendingMoveTokenRef.current === pendingMoveBeginToken ||
      selectedThoughtIds.size === 0
    ) {
      return;
    }

    handledPendingMoveTokenRef.current = pendingMoveBeginToken;
    const targetId = pendingMoveTargetId;
    setPendingMoveTargetId(null);
    void handleMoveSelected(
      targetId != null ? { targetId } : { forceNoTarget: true },
    );
  }, [
    handleMoveSelected,
    pendingMoveBeginToken,
    pendingMoveTargetId,
    selectedThoughtIds.size,
  ]);

  useThoughtsScreenFocusRefresh({
    navigation,
    activeDrawerTab,
    loadDiaries,
    loadThoughts,
    loadPlans,
    loadHabitLogs,
    loadCategoryBoards,
    loadTabContent,
  });

  useEffect(() => {
    if (!pileEntryPosition) {
      setIsPileEntrySettling(false);
      return undefined;
    }

    setIsPileEntrySettling(true);
    const headerTimer = setTimeout(() => {
      setIsPileEntrySettling(false);
    }, PILE_HEADER_DEFER_MS);
    const consumeTimer = setTimeout(() => {
      setPileEntryPosition(null);
    }, PILE_ENTRY_CONSUME_MS);
    return () => {
      clearTimeout(headerTimer);
      clearTimeout(consumeTimer);
    };
  }, [pileEntryPosition]);

  // 使用共享 hook 的 handleCreateHabitSubmit（消除重复代码，同时修复缺失 startTime/endTime 的 bug）
  const { handleCreateHabitSubmit } = usePlanActions({
    loadPlans,
    upgradeSourceHabit,
    setUpgradeSourceHabit,
  });

  usePlanNavigation({
    navigation,
    plans,
    thoughts,
    diaries,
    handleAddVision,
    handleAddStandaloneProject,
    loadPlans,
    isAddModalVisible,
    setIsAddModalVisible,
    startEditing,
    setDiaryTitle,
    setInputText,
    setSelectedImages,
    setEditingDiaryId,
  });

  const handleOpenPile = useCallback(
    (pile, position) => {
      if (!position) {
        navigation.push("ThoughtPile", { pile });
        return;
      }
      navigation.push("ThoughtPile", { pile, pilePosition: position });
    },
    [navigation],
  );

  const handleOpenPileAsMoveTarget = useCallback(
    (pile) => {
      if (!pile?.id || selectedThoughtIds.size === 0) return;

      setThoughtMoveDraft({
        ids: Array.from(selectedThoughtIds),
        items: selectedItemsForMoveDraft,
        targetId: pile.id,
        targetType: "pile",
      });

      setSelectedThoughtIds(new Set());
      setMoveDraftItems([]);
      setIsSelectionMode(false);
      setIsEditing(false);
      setIsMoveMode(false);
      setMoveTargetCategoryId(null);

      navigation.push("ThoughtPile", { pile });
    },
    [
      navigation,
      selectedItemsForMoveDraft,
      selectedThoughtIds,
      setSelectedThoughtIds,
    ],
  );

  const handleThoughtsGoBack = useCallback(() => {
    if (currentPile && isMoveMode && selectedThoughtIds.size > 0) {
      setThoughtMoveDraft({
        ids: Array.from(selectedThoughtIds),
        items: selectedItemsForMoveDraft,
        sourcePileId: currentPile.id,
      });
    }
    navigation.goBack();
  }, [
    currentPile,
    isMoveMode,
    navigation,
    selectedItemsForMoveDraft,
    selectedThoughtIds,
  ]);

  const renderThoughtOrPile = (item, options = {}) => {
    const shouldAnimatePileEntry =
      isInsidePile && !!pileEntryPosition && options.entryIndex != null;
    const animIndex = shouldAnimatePileEntry ? options.entryIndex : undefined;
    return (
      <ThoughtCard
        key={item.id}
        item={item}
        COLORS={COLORS}
        isSelectionMode={isSelectionMode}
        selectedThoughtIds={selectedThoughtIds}
        setSelectedThoughtIds={setSelectedThoughtIds}
        setIsSelectionMode={setIsSelectionMode}
        setIsEditing={setIsEditing}
        startEditing={startEditing}
        navigation={navigation}
        onOpenPile={handleOpenPile}
        onOpenPileAsMoveTarget={handleOpenPileAsMoveTarget}
        onNavigateStart={options.onNavigateStart}
        isMoveMode={isMoveMode}
        selectionSourceKind={selectionSourceKind}
        canMoveSelectionIntoPile={canMoveSelectionIntoPile}
        enterAnimIndex={animIndex}
        openFromPosition={shouldAnimatePileEntry ? pileEntryPosition : null}
      />
    );
  };

  usePileMenuAction({
    currentPile,
    navigation,
    updateThought,
    loadThoughts,
    setShowPilePlanPicker,
  });

  const thoughtsGradientColors = ac.isDark
    ? ["#1C1C1E", "#1C1C1E", "#1C1C1E"]
    : [ac.pageBg, ac.pageBg, ac.pageBg];

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        s.root,
        {
          backgroundColor: ac.isDark ? "#1C1C1E" : thoughtsGradientColors[0],
        },
      ]}
    >
      <LinearGradient
        colors={thoughtsGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <StatusBar barStyle={ac.bar} />
      <ThoughtsScreenContent
        currentPile={currentPile}
        deferPileHeader={isPileEntrySettling}
        colors={COLORS}
        isEditing={isEditing}
        isSelectionMode={isSelectionMode}
        isMoveMode={isMoveMode}
        spotlightPillId={isMoveMode ? moveTargetCategoryId : null}
        onSearch={() => setSearchVisible(true)}
        onToggleEdit={handleThoughtsEditToggle}
        onGoBack={handleThoughtsGoBack}
        onOpenCurrentPileWhiteboard={handleOpenCurrentPileWhiteboard}
        onRenameCurrentPile={handleRenameCurrentPile}
        pillsData={pillsData}
        activeDrawerTab={activeDrawerTab}
        onPillPress={handlePillPress}
        onPillReorder={handlePillReorder}
        onPillDelete={handlePillDelete}
        onPillAdd={handlePillAdd}
        onPillRename={handlePillRename}
        onDragStart={() => setIsDraggingCategory(true)}
        onDragEnd={() => setIsDraggingCategory(false)}
        selectionPath={selectionPath}
        subPillRows={subPillRows}
        onSubPillPress={handleSubPillPress}
        onSubPillReorder={handleSubCategoryReorder}
        onSubPillDeletePrompt={handleSubPillDeletePrompt}
        onSubPillAddPrompt={handleSubPillAddPrompt}
        pileLinkedPlans={pileLinkedPlans}
        onUnlinkPlan={handleUnlinkPilePlan}
        displayItems={displayItems}
        renderThoughtOrPile={renderThoughtOrPile}
        isDraggingCategory={isDraggingCategory}
      />

      <ThoughtsModals
        isHabitDetailVisible={isHabitDetailVisible}
        setIsHabitDetailVisible={setIsHabitDetailVisible}
        selectedPlan={selectedPlan}
        setSelectedPlan={setSelectedPlan}
        selectedPlanItems={selectedPlanItems}
        setSelectedPlanItems={setSelectedPlanItems}
        scheduleData={scheduleData}
        isHabitCreateModalVisible={isHabitCreateModalVisible}
        setIsHabitCreateModalVisible={setIsHabitCreateModalVisible}
        parentPlanId={parentPlanId}
        setParentPlanId={setParentPlanId}
        plans={plans}
        handleCreateHabitSubmit={handleCreateHabitSubmit}
        isVisionDetailVisible={isVisionDetailVisible}
        setIsVisionDetailVisible={setIsVisionDetailVisible}
        loadPlans={loadPlans}
        isPlanDetailVisible={isPlanDetailVisible}
        setIsPlanDetailVisible={setIsPlanDetailVisible}
        selectedProject={selectedProject}
        setSelectedProject={setSelectedProject}
        searchVisible={searchVisible}
        setSearchVisible={setSearchVisible}
        renderThoughtOrPile={renderThoughtOrPile}
        navigation={navigation}
      />

      <PilePlanPickerModal
        visible={showPilePlanPicker}
        onClose={() => setShowPilePlanPicker(false)}
        plans={plans}
        pileLinkedPlans={pileLinkedPlans}
        currentPileId={currentPile?.id}
        onLinkPlan={async (p) => {
          try {
            if (currentPile?.id) {
              await createManualLink(currentPile.id, "thought", String(p.id), p.type);
              await loadPileLinkedPlans();
              setShowPilePlanPicker(false);
            }
          } catch (e) {
            console.error("[ThoughtsScreen] link plan failed:", e);
            Alert.alert(
              t("thoughts.piles.linkFailedTitle", "关联失败"),
              t("thoughts.piles.linkFailedMessage", "想法堆关联规划失败，请稍后重试。"),
            );
          }
        }}
      />

      {/* ╢╢ 浮动添加按钮 (FAB) — 仅「非编辑模式且叶子分类选中」时可见（铁律） ╢╢ */}
      {!isSelectionMode && !isEditing && isLeafTabSelected && (
        <GlassIconButton
          onPress={handleAddThought}
          icon="add"
          size={HOME_LAYOUT.fab.size}
          iconSize={HOME_LAYOUT.fab.iconSize}
          style={s.fabShadow}
        />
      )}

      {/* ╢╢ 底部编辑聚合栏 (对齐仓库页) ╢╢ */}
      <ThoughtsSelectionEditBar
        isVisible={isSelectionMode}
        selectedCount={selectedThoughtIds.size}
        isPinnedSelection={editBarPinLabel}
        isMoveMode={isMoveMode}
        isMoveReady={isMoveReady}
        canCreatePile={canCreatePileFromSelection}
        colors={COLORS}
        onTogglePin={() => handleBatchPin(!editBarPinLabel)}
        onMove={handleMoveSelected}
        onCreatePile={handleCreatePile}
        onDelete={handleBatchDelete}
      />
    </SafeAreaView>
  );
}
