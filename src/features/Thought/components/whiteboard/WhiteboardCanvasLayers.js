import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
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
import { WHITEBOARD_CANVAS_CENTER } from "@engines/whiteboard/whiteboardCanvasConfig";
import BoardGroupFrame from "../BoardGroupFrame";
import StickyNote from "../StickyNote";

const EMPTY_ACTIONS = [];

export const WhiteboardGridLayer = React.memo(function WhiteboardGridLayer({
  viewportBounds,
}) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <GridLines viewportBounds={viewportBounds} />
    </View>
  );
});

export const WhiteboardLinkLayer = React.memo(function WhiteboardLinkLayer({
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

  return (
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
    </View>
  );
});

const makePreviewSets = (groupDragPreview) => ({
  thoughtIds: new Set(groupDragPreview?.thoughtIds || []),
  entityIds: new Set(groupDragPreview?.entityIds || []),
  planIds: new Set(groupDragPreview?.planIds || []),
});

const withGroupDragPreview = (node, key, active, groupDragPreview) => {
  if (!active || !groupDragPreview) {
    return node;
  }

  return (
    <View
      key={`group-preview-${key}`}
      style={[
        StyleSheet.absoluteFill,
        {
          transform: [
            { translateX: groupDragPreview.dx },
            { translateY: groupDragPreview.dy },
          ],
        },
      ]}
      pointerEvents="box-none"
    >
      {node}
    </View>
  );
};

export const WhiteboardCardLayer = React.memo(function WhiteboardCardLayer({
  boardType,
  cards,
  entityCards,
  planCards,
  notes,
  groups,
  selectedCards,
  editMode,
  scale,
  zoomScaleValue,
  entityNotesMap,
  panoramaActionsMap,
  groupDragPreview,
  setScrollEnabled,
  handleDragEnd,
  handleDragMove,
  handleCardPress,
  handleSelect,
  handlePortDragStart,
  handlePortDragMove,
  handlePortDragEnd,
  handleCardHeight,
  handleNoteDragEnd,
  handleNoteEdit,
  handleDeleteGroup,
  handleGroupRename,
  handleGroupDragEnd,
  handleGroupDragMove,
  handleGroupDragCancel,
  handleGroupFrameMetrics,
  handleGroupResize,
  handleEntityDragEnd,
  handleEntityDragMove,
  handleEntityPress,
  handlePlanDragEnd,
  handlePlanDragMove,
  handlePlanPress,
}) {
  const previewSets = useMemo(
    () => makePreviewSets(groupDragPreview),
    [groupDragPreview],
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {boardType !== "panorama" &&
        cards.map((card) =>
          withGroupDragPreview(
            <WhiteboardCard
              key={card.id}
              item={card}
              initialX={card.board_x ?? WHITEBOARD_CANVAS_CENTER}
              initialY={card.board_y ?? WHITEBOARD_CANVAS_CENTER}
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
              zoomScaleValue={zoomScaleValue}
            />,
            card.id,
            previewSets.thoughtIds.has(String(card.id)),
            groupDragPreview,
          ),
        )}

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
          onDragCancel={handleGroupDragCancel}
          onFrameMetricsChange={handleGroupFrameMetrics}
          onResize={handleGroupResize}
          titleEditable={boardType !== "panorama"}
          canDelete={boardType !== "panorama"}
          editMode={editMode}
          onPortDragStart={handlePortDragStart}
          onPortDragMove={handlePortDragMove}
          onPortDragEnd={handlePortDragEnd}
          setScrollEnabled={setScrollEnabled}
          zoomScaleRef={scale}
        />
      ))}

      {boardType === "warehouse" &&
        entityCards.map((entity) =>
          withGroupDragPreview(
            <EntityWhiteboardCard
              key={`entity_${entity.id}`}
              item={entity}
              initialX={entity.board_x ?? WHITEBOARD_CANVAS_CENTER}
              initialY={entity.board_y ?? WHITEBOARD_CANVAS_CENTER}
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
              zoomScaleValue={zoomScaleValue}
              latestNote={entityNotesMap[String(entity.id)] || null}
            />,
            `entity_${entity.id}`,
            previewSets.entityIds.has(String(entity.id)),
            groupDragPreview,
          ),
        )}

      {planCards.map((planCard) => {
        const planType =
          planCard.type === "goal"
            ? "goal"
            : planCard.type === "project"
              ? "project"
              : "habit";

        return withGroupDragPreview(
          <PlanWhiteboardCard
            key={`plan_${planCard.id}`}
            item={planCard}
            planType={planType}
            visualMode={boardType === "panorama" ? "panorama" : "default"}
            initialX={planCard.board_x ?? WHITEBOARD_CANVAS_CENTER}
            initialY={planCard.board_y ?? WHITEBOARD_CANVAS_CENTER}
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
            zoomScaleValue={zoomScaleValue}
            compactMode={boardType === "panorama"}
            actions={
              boardType === "panorama"
                ? panoramaActionsMap[planCard.id] || EMPTY_ACTIONS
                : EMPTY_ACTIONS
            }
          />,
          `plan_${planCard.id}`,
          previewSets.planIds.has(String(planCard.id)),
          groupDragPreview,
        );
      })}
    </View>
  );
});
