/**
 * WhiteboardScreen — 无限画布白板（编排层）
 *
 * 支持三种活跃白板类型：
 *   1. thought   — 想法文件夹白板（普通模式）
 *   2. warehouse — 仓库白板（子分类→分组框，实体→卡片）
 *   3. panorama  — 全景规划空间
 *
 * legacy_goal 仅用于旧目标白板的迁移占位，不再作为活跃产品类型。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, StatusBar, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { getOrCreatePlanningBoard } from "@shared/database";
import useWhiteboardLinks from "@engines/whiteboard/hooks/useWhiteboardLinks";
import useWhiteboardRadialMenu from "@engines/whiteboard/hooks/useWhiteboardRadialMenu";
import useCanvasGesture from "@engines/whiteboard/hooks/useCanvasGesture";
import { RadialMenu } from "@engines/whiteboard";
import ImportCardModal from "../components/ImportCardModal";
import WhiteboardHeader from "../components/whiteboard/WhiteboardHeader";
import WhiteboardCanvas from "../components/whiteboard/WhiteboardCanvas";
import WhiteboardLocateButton from "../components/whiteboard/WhiteboardLocateButton";
import useBoardType from "../hooks/useBoardType";
import useWhiteboardData from "../hooks/useWhiteboardData";
import useWhiteboardLifecycle from "../hooks/useWhiteboardLifecycle";
import useWhiteboardDragHandlers from "../hooks/useWhiteboardDragHandlers";
import styles from "./WhiteboardScreen.styles";

export default function WhiteboardScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const board = route.params?.board;
  const paramCategoryId = route.params?.categoryId;
  const paramGoalId = route.params?.goalId;
  const paramBoardType = route.params?.boardType;

  const { boardType, categoryId, boardTypeReady } = useBoardType(
    board,
    paramCategoryId,
    paramGoalId,
    paramBoardType,
  );
  const isPanoramaBoard =
    paramBoardType === "panorama" ||
    paramBoardType === "legacy_goal" ||
    boardType === "panorama" ||
    boardType === "legacy_goal";
  const ac = useAdaptiveColors(isPanoramaBoard ? "schedule" : "thoughts");
  const isLegacyGoalBoard = boardType === "legacy_goal";
  const onBlankLongPressRef = useRef(() => {});

  useEffect(() => {
    if (!boardTypeReady || !isLegacyGoalBoard) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const planningBoard = await getOrCreatePlanningBoard();
        if (cancelled) {
          return;
        }
        if (planningBoard?.id) {
          navigation.replace("Whiteboard", {
            board: planningBoard,
            boardType: "panorama",
          });
          return;
        }
        navigation.replace("PlanPanorama");
      } catch (e) {
        console.error("[WhiteboardScreen] legacy goal board redirect failed:", e);
        if (!cancelled) {
          navigation.replace("PlanPanorama");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [boardTypeReady, isLegacyGoalBoard, navigation]);

  const {
    nativeScrollView,
    scrollRef,
    scrollEnabled,
    handleScroll,
    handleScrollBeginDrag,
    viewportPanHandlers,
    backgroundPanHandlers,
    canvasTransformStyle,
    setScrollEnabled,
    handleCanvasLayout,
    jumpTo,
    scale,
    zoomPercent,
    viewportBounds,
  } = useCanvasGesture({ onBlankLongPressRef });

  const [editMode, setEditMode] = useState(false);
  const [selectedCards, setSelectedCards] = useState(new Set());
  const [importVisible, setImportVisible] = useState(false);
  const [importInitialTab, setImportInitialTab] = useState("thought");

  const toggleEditMode = useCallback(() => {
    setEditMode((prev) => {
      if (prev) {
        setSelectedCards(new Set());
      }
      return !prev;
    });
  }, []);

  const {
    cards,
    setCards,
    entityCards,
    setEntityCards,
    entityNotesMap,
    planCards,
    setPlanCards,
    panoramaActionsMap,
    links,
    groups,
    notes,
    linksVersion,
    setLinksVersion,
    tempLine,
    setTempLine,
    cardPosMap,
    cardHeightMap,
    tempLineRef,
    loadAll,
    loadCards,
    loadLinks,
    loadGroups,
    loadNotes,
    resetAllState,
  } = useWhiteboardData({ board, boardType, categoryId });

  const {
    radialItems,
    radialMenu,
    radialAnim,
    openRadialMenuAt,
    closeRadialMenu,
    handleRadialSelect,
    handleRadialGestureMove,
    handleRadialGestureEnd,
  } = useWhiteboardRadialMenu({
    boardId: board?.id,
    boardType,
    notesCount: notes.length,
    editMode,
    loadCards,
    loadNotes,
    loadGroups,
    setScrollEnabled,
    setImportVisible,
    setImportInitialTab,
  });

  const { canvasReady } = useWhiteboardLifecycle({
    board,
    boardType,
    categoryId,
    boardTypeReady,
    loadAll,
    cardPosMap,
    cardHeightMap,
    resetAllState,
    jumpTo,
    navigation,
  });

  const {
    computedLinks,
    handleCardHeight,
    handleLinkReconnect,
    handleLinkDelete,
    handleEditLabel,
    bestPorts,
  } = useWhiteboardLinks({
    links,
    linksVersion,
    cardPosMap,
    cardHeightMap,
    loadLinks,
    setLinksVersion,
  });

  const {
    handleDragEnd,
    handleDragMove,
    handleCardPress,
    handleEntityPress,
    handleEntityDragEnd,
    handleEntityDragMove,
    handlePlanDragEnd,
    handlePlanDragMove,
    handlePlanPress,
    handleSelect,
    handlePortDragStart,
    handlePortDragMove,
    handlePortDragEnd,
    handleCreateGroup,
    handleDeleteGroup,
    handleGroupRename,
    handleDeleteSelected,
    handleGroupResize,
    handleGroupDragEnd,
    handleGroupDragMove,
    handleGroupDragCancel,
    handleGroupFrameMetrics,
    groupDragPreview,
    handleNoteDragEnd,
    handleNoteEdit,
  } = useWhiteboardDragHandlers({
    board,
    boardType,
    navigation,
    editMode,
    cards,
    setCards,
    entityCards,
    setEntityCards,
    planCards,
    setPlanCards,
    groups,
    links,
    cardPosMap,
    cardHeightMap,
    setLinksVersion,
    setSelectedCards,
    selectedCards,
    setScrollEnabled,
    setTempLine,
    tempLineRef,
    loadAll,
    loadLinks,
    loadNotes,
    loadGroups,
    bestPorts,
  });

  const handleBlankLongPress = useCallback((payload) => {
    if (payload?.phase === "move") {
      handleRadialGestureMove(payload);
      return;
    }
    if (payload?.phase === "end") {
      handleRadialGestureEnd(payload);
      return;
    }
    if (payload?.phase === "cancel") {
      closeRadialMenu();
      return;
    }
    if (editMode) {
      return;
    }
    openRadialMenuAt(payload);
  }, [
    closeRadialMenu,
    editMode,
    handleRadialGestureEnd,
    handleRadialGestureMove,
    openRadialMenuAt,
  ]);
  onBlankLongPressRef.current = handleBlankLongPress;

  const totalCards = useMemo(
    () => cards.length + entityCards.length + planCards.length,
    [cards.length, entityCards.length, planCards.length],
  );
  const panoramaStats = useMemo(() => {
    if (!isPanoramaBoard) {
      return null;
    }

    const goals = planCards.filter((card) => card.type === "goal").length;
    const projects = planCards.filter((card) => card.type === "project").length;
    const actions = Object.values(panoramaActionsMap).reduce(
      (sum, projectActions) => sum + projectActions.length,
      0,
    );
    const stages = groups.filter((group) => group.stage_id).length;

    return { goals, projects, actions, stages };
  }, [groups, isPanoramaBoard, panoramaActionsMap, planCards]);
  const backgroundColors = useMemo(() => {
    if (isPanoramaBoard) {
      return ac.isDark
        ? [ac.pageBg, "rgba(36,40,54,0.96)", ac.pageBg]
        : [ac.pageBg, "#FAFBFF", ac.pageBg];
    }
    return [ac.pageBg, ac.cardBg, ac.pageBg];
  }, [ac.cardBg, ac.isDark, ac.pageBg, isPanoramaBoard]);

  return (
    <View style={[styles.root, { backgroundColor: ac.pageBg }]}>
      <StatusBar
        barStyle={ac.isDark ? "light-content" : "dark-content"}
        translucent
        backgroundColor="transparent"
      />
      <LinearGradient
        colors={backgroundColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <WhiteboardHeader
        ac={ac}
        styles={styles}
        insetsTop={insets.top || 12}
        boardType={boardType}
        boardTitle={board?.title}
        editMode={editMode}
        selectedCount={selectedCards.size}
        canCreateGroup={!isPanoramaBoard}
        canDeleteSelected={!isPanoramaBoard}
        onBack={() => navigation.goBack()}
        onToggleEditMode={toggleEditMode}
        onCreateGroup={handleCreateGroup}
        onDeleteSelected={handleDeleteSelected}
      />

      <WhiteboardCanvas
        styles={styles}
        canvasReady={canvasReady}
        isLegacyGoalBoard={isLegacyGoalBoard}
        nativeScrollView={nativeScrollView}
        scrollRef={scrollRef}
        scrollEnabled={scrollEnabled}
        handleScroll={handleScroll}
        handleScrollBeginDrag={handleScrollBeginDrag}
        viewportPanHandlers={viewportPanHandlers}
        backgroundPanHandlers={backgroundPanHandlers}
        canvasTransformStyle={canvasTransformStyle}
        handleCanvasLayout={handleCanvasLayout}
        computedLinks={computedLinks}
        planCards={planCards}
        tempLine={tempLine}
        editMode={editMode}
        cardPosMap={cardPosMap}
        cardHeightMap={cardHeightMap}
        setScrollEnabled={setScrollEnabled}
        setTempLine={setTempLine}
        tempLineRef={tempLineRef}
        handleLinkReconnect={handleLinkReconnect}
        handleLinkDelete={handleLinkDelete}
        handleEditLabel={handleEditLabel}
        scale={scale}
        zoomPercent={zoomPercent}
        viewportBounds={viewportBounds}
        cards={cards}
        selectedCards={selectedCards}
        handleDragEnd={handleDragEnd}
        handleDragMove={handleDragMove}
        handleCardPress={handleCardPress}
        handleSelect={handleSelect}
        handlePortDragStart={handlePortDragStart}
        handlePortDragMove={handlePortDragMove}
        handlePortDragEnd={handlePortDragEnd}
        handleCardHeight={handleCardHeight}
        notes={notes}
        handleNoteDragEnd={handleNoteDragEnd}
        handleNoteEdit={handleNoteEdit}
        groups={groups}
        handleDeleteGroup={handleDeleteGroup}
        handleGroupRename={handleGroupRename}
        handleGroupDragEnd={handleGroupDragEnd}
        handleGroupDragMove={handleGroupDragMove}
        handleGroupDragCancel={handleGroupDragCancel}
        handleGroupFrameMetrics={handleGroupFrameMetrics}
        groupDragPreview={groupDragPreview}
        handleGroupResize={handleGroupResize}
        boardType={boardType}
        entityCards={entityCards}
        handleEntityDragEnd={handleEntityDragEnd}
        handleEntityDragMove={handleEntityDragMove}
        handleEntityPress={handleEntityPress}
        entityNotesMap={entityNotesMap}
        handlePlanDragEnd={handlePlanDragEnd}
        handlePlanDragMove={handlePlanDragMove}
        handlePlanPress={handlePlanPress}
        panoramaActionsMap={panoramaActionsMap}
      />

      <WhiteboardLocateButton
        ac={ac}
        styles={styles}
        boardType={boardType}
        totalCards={totalCards}
        zoomPercent={zoomPercent}
        panoramaStats={panoramaStats}
        cardPosMap={cardPosMap}
        cardHeightMap={cardHeightMap}
        groups={groups}
        jumpTo={jumpTo}
      />

      {radialMenu.visible && (
        <RadialMenu
          x={radialMenu.x}
          y={radialMenu.y}
          anim={radialAnim}
          items={radialItems}
          activeKey={radialMenu.activeKey}
          onSelect={handleRadialSelect}
          onDismiss={closeRadialMenu}
        />
      )}

      <ImportCardModal
        visible={importVisible}
        onClose={() => setImportVisible(false)}
        boardId={board?.id}
        initialTab={importInitialTab}
        existingCardIds={[
          ...cards.map((card) => card.id),
          ...entityCards.map((entity) => `entity_${entity.id}`),
          ...planCards.map((planCard) => `plan_${planCard.id}`),
        ]}
        onImported={loadAll}
      />
    </View>
  );
}
