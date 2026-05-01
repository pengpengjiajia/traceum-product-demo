import React, { useMemo } from "react";
import { View, ActivityIndicator, Animated, ScrollView } from "react-native";
import {
  WHITEBOARD_MAX_SCALE,
  WHITEBOARD_MIN_SCALE,
} from "@engines/whiteboard/whiteboardCanvasConfig";
import {
  WhiteboardCardLayer,
  WhiteboardGridLayer,
  WhiteboardLinkLayer,
} from "./WhiteboardCanvasLayers";

export default function WhiteboardCanvas({
  styles,
  canvasReady,
  isLegacyGoalBoard,
  nativeScrollView,
  scrollRef,
  scrollEnabled,
  handleScroll,
  handleScrollBeginDrag,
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
  zoomPercent,
  viewportBounds,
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
  handleGroupDragCancel,
  handleGroupFrameMetrics,
  groupDragPreview,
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
  const zoomScaleValue = useMemo(
    () =>
      Math.min(
        WHITEBOARD_MAX_SCALE,
        Math.max(WHITEBOARD_MIN_SCALE, (zoomPercent || 100) / 100),
      ),
    [zoomPercent],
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
      <WhiteboardGridLayer viewportBounds={viewportBounds} />
      <WhiteboardLinkLayer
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
      />
      <WhiteboardCardLayer
        boardType={boardType}
        cards={cards}
        entityCards={entityCards}
        planCards={planCards}
        notes={notes}
        groups={groups}
        selectedCards={selectedCards}
        editMode={editMode}
        scale={scale}
        zoomScaleValue={zoomScaleValue}
        entityNotesMap={entityNotesMap}
        panoramaActionsMap={panoramaActionsMap}
        groupDragPreview={groupDragPreview}
        setScrollEnabled={setScrollEnabled}
        handleDragEnd={handleDragEnd}
        handleDragMove={handleDragMove}
        handleCardPress={handleCardPress}
        handleSelect={handleSelect}
        handlePortDragStart={handlePortDragStart}
        handlePortDragMove={handlePortDragMove}
        handlePortDragEnd={handlePortDragEnd}
        handleCardHeight={handleCardHeight}
        handleNoteDragEnd={handleNoteDragEnd}
        handleNoteEdit={handleNoteEdit}
        handleDeleteGroup={handleDeleteGroup}
        handleGroupRename={handleGroupRename}
        handleGroupDragEnd={handleGroupDragEnd}
        handleGroupDragMove={handleGroupDragMove}
        handleGroupDragCancel={handleGroupDragCancel}
        handleGroupFrameMetrics={handleGroupFrameMetrics}
        handleGroupResize={handleGroupResize}
        handleEntityDragEnd={handleEntityDragEnd}
        handleEntityDragMove={handleEntityDragMove}
        handleEntityPress={handleEntityPress}
        handlePlanDragEnd={handlePlanDragEnd}
        handlePlanDragMove={handlePlanDragMove}
        handlePlanPress={handlePlanPress}
      />
    </>
  );

  if (nativeScrollView) {
    return (
      <View style={styles.flex1}>
        <ScrollView
          ref={scrollRef}
          scrollEnabled={scrollEnabled}
          pinchGestureEnabled
          maximumZoomScale={WHITEBOARD_MAX_SCALE}
          minimumZoomScale={WHITEBOARD_MIN_SCALE}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          bounces={false}
          onScroll={handleScroll}
          onScrollBeginDrag={handleScrollBeginDrag}
          scrollEventThrottle={16}
          contentContainerStyle={styles.canvas}
        >
          <View style={styles.canvas} onLayout={handleCanvasLayout}>
            <View
              style={styles.canvasTouchLayer}
              pointerEvents="auto"
              collapsable={false}
              {...backgroundPanHandlers}
            />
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
