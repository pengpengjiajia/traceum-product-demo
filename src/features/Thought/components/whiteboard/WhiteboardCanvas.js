import React, { useMemo } from "react";
import { View, ActivityIndicator, Animated, ScrollView, StyleSheet } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { getSoulAttribute } from "@shared/theme/constants";
import {
  GridLines,
  LinkEndpoint,
  LinkCurve,
  TempLinkCurve,
} from "@engines/whiteboard/WhiteboardSubComponents";
import WhiteboardCard from "@engines/whiteboard/cards/WhiteboardCard";
import EntityWhiteboardCard from "@engines/whiteboard/cards/EntityWhiteboardCard";
import PlanWhiteboardCard from "@engines/whiteboard/cards/PlanWhiteboardCard";
import BoardGroupFrame from "../BoardGroupFrame";
import StickyNote from "../StickyNote";

export default function WhiteboardCanvas({
  styles,
  canvasReady,
  isLegacyGoalBoard,
  nativeScrollView,
  scrollRef,
  scrollEnabled,
  handleScroll,
  viewportPanHandlers,
  backgroundPanHandlers,
  canvasTransformStyle,
  handleCanvasLayout,
  computedLinks,
  planCards,
  tempLine,
  editMode,
  cardPosMap,
  cardHeightMap,
  setScrollEnabled,
  setTempLine,
  tempLineRef,
  handleLinkReconnect,
  handleLinkDelete,
  handleEditLabel,
  scale,
  cards,
  selectedCards,
  handleDragEnd,
  handleDragMove,
  handleCardPress,
  handleSelect,
  handlePortDragStart,
  handlePortDragMove,
  handlePortDragEnd,
  handleCardHeight,
  notes,
  handleNoteDragEnd,
  handleNoteEdit,
  groups,
  handleDeleteGroup,
  handleGroupRename,
  handleGroupDragEnd,
  handleGroupDragMove,
  handleGroupResize,
  boardType,
  entityCards,
  handleEntityDragEnd,
  handleEntityDragMove,
  handleEntityPress,
  entityNotesMap,
  handlePlanDragEnd,
  handlePlanDragMove,
  handlePlanPress,
  panoramaActionsMap,
}) {
  const planColorMap = useMemo(
    () =>
      new Map(
        planCards.map((card) => [
          `plan_${card.id}`,
          getSoulAttribute(card.color_type)?.color || "#8E9AAF",
        ]),
      ),
    [planCards],
  );

  if (!canvasReady || isLegacyGoalBoard) {
    return (
      <View style={styles.flex1}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="rgba(99,102,241,0.4)" />
        </View>
      </View>
    );
  }

  const canvasContent = (
    <>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <GridLines />
      </View>

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {computedLinks.map((cl) => (
              <LinkCurve
                key={`lc-${cl.source_id}-${cl.target_id}`}
                cl={{
                  ...cl,
                  lineColor: planColorMap.get(cl.source_id) || "#8E9AAF",
                }}
              />
            ))}

            {tempLine && (
              <TempLinkCurve
                fromX={tempLine.fromX}
                fromY={tempLine.fromY}
                toX={tempLine.toX}
                toY={tempLine.toY}
              />
            )}

            {editMode &&
              computedLinks.map((cl) => (
                <React.Fragment key={`ep-${cl.source_id}-${cl.target_id}`}>
                  <Bounceable
                    onPress={() => handleEditLabel(cl)}
                    style={{
                      position: "absolute",
                      left: (cl.pts.x1 + cl.pts.x2) / 2 - 16,
                      top: (cl.pts.y1 + cl.pts.y2) / 2 - 16,
                      width: 32,
                      height: 32,
                      borderRadius: 20,
                      backgroundColor: "rgba(0,122,255,0.08)",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 999,
                    }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: "rgba(99,102,241,0.5)",
                      }}
                    />
                  </Bounceable>
                  <LinkEndpoint
                    x={cl.pts.x1}
                    y={cl.pts.y1}
                    link={cl}
                    end="source"
                    cardPosMap={cardPosMap}
                    cardHeightMap={cardHeightMap}
                    setScrollEnabled={setScrollEnabled}
                    setTempLine={setTempLine}
                    tempLineRef={tempLineRef}
                    onReconnect={handleLinkReconnect}
                    onDelete={handleLinkDelete}
                    zoomScaleRef={scale}
                  />
                  <LinkEndpoint
                    x={cl.pts.x2}
                    y={cl.pts.y2}
                    link={cl}
                    end="target"
                    cardPosMap={cardPosMap}
                    cardHeightMap={cardHeightMap}
                    setScrollEnabled={setScrollEnabled}
                    setTempLine={setTempLine}
                    tempLineRef={tempLineRef}
                    onReconnect={handleLinkReconnect}
                    onDelete={handleLinkDelete}
                    zoomScaleRef={scale}
                  />
                </React.Fragment>
              ))}

            {boardType !== "panorama" &&
              boardType !== "legacy_goal" &&
              cards.map((card) => (
                <WhiteboardCard
                  key={card.id}
                  item={card}
                  initialX={card.board_x ?? 1500}
                  initialY={card.board_y ?? 1500}
                  editMode={editMode}
                  selected={selectedCards.has(card.id)}
                  onDragEnd={handleDragEnd}
                  onDragMove={handleDragMove}
                  onPress={handleCardPress}
                  onSelect={handleSelect}
                  setScrollEnabled={setScrollEnabled}
                  onPortDragStart={handlePortDragStart}
                  onPortDragMove={handlePortDragMove}
                  onPortDragEnd={handlePortDragEnd}
                  onHeightChange={handleCardHeight}
                  zoomScaleRef={scale}
                />
              ))}

            {notes.map((note) => (
              <StickyNote
                key={note.id}
                note={note}
                onDragEnd={handleNoteDragEnd}
                onEdit={handleNoteEdit}
                setScrollEnabled={setScrollEnabled}
                zoomScaleRef={scale}
              />
            ))}

            {groups.map((group) => (
              <BoardGroupFrame
                key={group.id}
                group={group}
                onDelete={handleDeleteGroup}
                onRename={handleGroupRename}
                onDragEnd={handleGroupDragEnd}
                onDragMove={handleGroupDragMove}
                onResize={handleGroupResize}
                setScrollEnabled={setScrollEnabled}
                zoomScaleRef={scale}
              />
            ))}

            {boardType === "warehouse" &&
              entityCards.map((entity) => (
                <EntityWhiteboardCard
                  key={`entity_${entity.id}`}
                  item={entity}
                  initialX={entity.board_x ?? 1500}
                  initialY={entity.board_y ?? 1500}
                  editMode={editMode}
                  selected={selectedCards.has(`entity_${entity.id}`)}
                  onDragEnd={handleEntityDragEnd}
                  onDragMove={handleEntityDragMove}
                  onPress={handleEntityPress}
                  onSelect={handleSelect}
                  setScrollEnabled={setScrollEnabled}
                  onPortDragStart={handlePortDragStart}
                  onPortDragMove={handlePortDragMove}
                  onPortDragEnd={handlePortDragEnd}
                  onHeightChange={handleCardHeight}
                  zoomScaleRef={scale}
                  latestNote={entityNotesMap[String(entity.id)] || null}
                />
              ))}

            {planCards.map((planCard) => {
              const planType =
                planCard.type === "goal"
                  ? "goal"
                  : planCard.type === "project"
                    ? "project"
                    : "habit";

              return (
                <PlanWhiteboardCard
                  key={`plan_${planCard.id}`}
                  item={planCard}
                  planType={planType}
                  visualMode={boardType === "panorama" ? "panorama" : "default"}
                  initialX={planCard.board_x ?? 1500}
                  initialY={planCard.board_y ?? 1500}
                  editMode={editMode}
                  selected={selectedCards.has(`plan_${planCard.id}`)}
                  onDragEnd={handlePlanDragEnd}
                  onDragMove={handlePlanDragMove}
                  onPress={handlePlanPress}
                  onSelect={handleSelect}
                  setScrollEnabled={setScrollEnabled}
                  onPortDragStart={handlePortDragStart}
                  onPortDragMove={handlePortDragMove}
                  onPortDragEnd={handlePortDragEnd}
                  onHeightChange={handleCardHeight}
                  zoomScaleRef={scale}
                  compactMode={boardType === "panorama"}
                  actions={
                    boardType === "panorama"
                      ? panoramaActionsMap[planCard.id] || []
                      : []
                  }
                />
                );
              })}
      </View>
    </>
  );

  if (nativeScrollView) {
    return (
      <View style={styles.flex1}>
        <ScrollView
          ref={scrollRef}
          scrollEnabled={scrollEnabled}
          pinchGestureEnabled
          maximumZoomScale={4}
          minimumZoomScale={0.35}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          bounces={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.canvas}
        >
          <View
            style={styles.canvas}
            onLayout={handleCanvasLayout}
            {...backgroundPanHandlers}
          >
            {canvasContent}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.flex1}>
      <View
        style={styles.canvasViewport}
        onLayout={handleCanvasLayout}
        collapsable={false}
        {...viewportPanHandlers}
      >
        <Animated.View
          style={[styles.canvasTransform, canvasTransformStyle]}
          collapsable={false}
        >
          <View style={styles.canvas} collapsable={false} {...backgroundPanHandlers}>
            {canvasContent}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
