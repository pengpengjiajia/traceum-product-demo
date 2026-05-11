/**
 * useWhiteboardDragHandlers — 白板拖拽、点击、分组、端口操作
 *
 * 【职责】
 *   - Thought / Entity / Plan 卡片的 drag + press 回调
 *   - Edit mode 选中切换
 *   - Port drag → 创建连线
 *   - 分组框 CRUD + 分组拖拽（成员卡片同步移动）
 *   - 便签 drag + edit
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import { useCallback, useRef, useState, type MutableRefObject } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import {
  updateBoardPosition,
  updateThought,
  syncMentionLinks,
  deleteThought,
  updateThoughtBoardProjection,
  removeThoughtFromBoard,
  updateThoughtProjectionGroup,
  updateItemBoardPosition,
  updateItemBoardProjection,
  removeItemFromBoard,
  removeItemProjectionFromBoard,
  updatePlanBoardPosition,
  removePlanFromBoard,
  updatePlanDetails,
  updatePlanningCardPosition,
  createBoardGroup,
  deleteBoardGroup,
  assignCardsToGroup,
  unassignCardFromGroup,
  updateBoardGroupPosition,
  updateBoardGroupSize,
  updateBoardGroupTitle,
  updateBoardNote,
  deleteBoardNote,
  createWhiteboardLink,
} from "@shared/database";
import { CARD_W } from "@engines/whiteboard/cards/WhiteboardCard";
import { useLanguage } from "@shared/i18n";
import {
  findWhiteboardCardAtPoint,
  getWhiteboardCardFrame,
  getWhiteboardCardHeight,
  getWhiteboardGroupNodeId,
  isWhiteboardGroupNodeId,
} from "@engines/whiteboard/whiteboardGeometry";
import { prompt } from "@shared/services/platformDialogs";

import type {
  WhiteboardBestPortsResult, WhiteboardBoardLike, WhiteboardBoardType,
  WhiteboardCardHeightMap, WhiteboardCardId, WhiteboardCardPosMap,
  WhiteboardDragSnapshotMap, WhiteboardEntityCard, WhiteboardGroup,
  WhiteboardGroupFrameMetrics,
  WhiteboardGroupDragPreview,
  WhiteboardLinkTargetType, WhiteboardNavigationLike,
  WhiteboardNote, WhiteboardPlanCard, WhiteboardPort,
  WhiteboardSavedBioItem, WhiteboardStateSetter, WhiteboardTempLine,
  WhiteboardThoughtCard,
} from "./whiteboard.types";

type BioDetailPlanType = "thought" | "goal" | "project" | "habit" | "plan";

interface UseWhiteboardDragHandlersParams {
  board?: WhiteboardBoardLike | null;
  boardType: WhiteboardBoardType;
  navigation: WhiteboardNavigationLike;
  cards: WhiteboardThoughtCard[];
  setCards: WhiteboardStateSetter<WhiteboardThoughtCard[]>;
  entityCards: WhiteboardEntityCard[];
  setEntityCards: WhiteboardStateSetter<WhiteboardEntityCard[]>;
  planCards: WhiteboardPlanCard[];
  setPlanCards: WhiteboardStateSetter<WhiteboardPlanCard[]>;
  groups: WhiteboardGroup[];
  cardPosMap: WhiteboardCardPosMap;
  cardHeightMap: WhiteboardCardHeightMap;
  setLinksVersion: WhiteboardStateSetter<number>;
  scheduleLinksVersionUpdate: () => void;
  setSelectedCards: WhiteboardStateSetter<Set<WhiteboardCardId>>;
  selectedCards: Set<WhiteboardCardId>;
  setTempLine: WhiteboardStateSetter<WhiteboardTempLine | null>;
  tempLineRef: MutableRefObject<WhiteboardTempLine | null>;
  loadAll: () => Promise<void>;
  loadLinks: () => Promise<void>;
  loadNotes: () => Promise<void>;
  loadGroups: () => Promise<void>;
  bestPorts: (
    id1: string,
    id2: string,
    cardPosMap: WhiteboardCardPosMap,
    cardHeightMap: WhiteboardCardHeightMap,
  ) => WhiteboardBestPortsResult;
}

const getWhiteboardLinkTargetType = (id: string): WhiteboardLinkTargetType => {
  if (isWhiteboardGroupNodeId(id)) return "group";
  if (id.startsWith("entity_")) return "item";
  if (id.startsWith("plan_")) return "plan";
  return "thought";
};

const isImportedBoardThoughtCard = (card?: WhiteboardThoughtCard | null) =>
  card?.board_item_origin === "imported" ||
  card?.is_board_projection === 1 ||
  card?.is_board_projection === true;

const isImportedBoardEntityCard = (card?: WhiteboardEntityCard | null) =>
  card?.board_item_origin === "imported";

const isFrameFullyInsideGroup = (
  frame: { x: number; y: number; width: number; height: number } | null,
  group?: WhiteboardGroup | null,
) => {
  if (!frame || !group) {
    return false;
  }

  return (
    frame.x >= group.x &&
    frame.y >= group.y &&
    frame.x + frame.width <= group.x + group.width &&
    frame.y + frame.height <= group.y + group.height
  );
};

export default function useWhiteboardDragHandlers({
  board,
  boardType,
  navigation,
  cards,
  setCards,
  entityCards,
  setEntityCards,
  planCards,
  setPlanCards,
  groups,
  cardPosMap,
  cardHeightMap,
  setLinksVersion,
  setSelectedCards,
  selectedCards,
  setTempLine,
  tempLineRef,
  loadAll,
  loadLinks,
  loadNotes,
  loadGroups,
  bestPorts,
  scheduleLinksVersionUpdate,
}: UseWhiteboardDragHandlersParams) {
  const { t } = useLanguage();
  const languageRef = useRef(t);
  languageRef.current = t;

  const updateLinksVersion = useCallback(
    () => setLinksVersion((value) => value + 1),
    [setLinksVersion],
  );

  // ═══ Thought Card Handlers ═══
  const handleDragEnd = useCallback(
    async (id: WhiteboardCardId, x: number, y: number) => {
      const card = cards.find((currentCard) => String(currentCard.id) === String(id));
      if (isImportedBoardThoughtCard(card)) {
        await updateThoughtBoardProjection(board?.id, id, x, y);
      } else {
        await updateBoardPosition(id, x, y);
      }
      cardPosMap.current[id] = { x, y };

      if (card?.board_group_id) {
        const group = groups.find(
          (currentGroup) => String(currentGroup.id) === String(card.board_group_id),
        );
        if (group) {
          const cx = x + CARD_W / 2;
          const cy = y + getWhiteboardCardHeight(id, cardHeightMap) / 2;
          if (
            cx < group.x ||
            cx > group.x + group.width ||
            cy < group.y ||
            cy > group.y + group.height
          ) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            if (isImportedBoardThoughtCard(card)) {
              await updateThoughtProjectionGroup(board?.id, id, null);
            } else {
              await unassignCardFromGroup(id);
            }
            setCards((previousCards) =>
              previousCards.map((currentCard) =>
                String(currentCard.id) === String(id)
                  ? { ...currentCard, board_x: x, board_y: y, board_group_id: null }
                  : currentCard,
              ),
            );
            return;
          }
        }
      }

      setCards((previousCards) =>
        previousCards.map((currentCard) =>
          currentCard.id === id
            ? { ...currentCard, board_x: x, board_y: y }
            : currentCard,
        ),
      );
      updateLinksVersion();
    },
    [board?.id, cardHeightMap, cardPosMap, cards, groups, setCards, updateLinksVersion],
  );

  const handleDragMove = useCallback(
    (id: WhiteboardCardId, x: number, y: number) => {
      cardPosMap.current[id] = { x, y };
      scheduleLinksVersionUpdate();
    },
    [cardPosMap, scheduleLinksVersionUpdate],
  );

  const handleCardPress = useCallback(
    (item: WhiteboardThoughtCard) => {
      navigation.navigate("BioDetail", {
        bioItem: item,
        onSave: async (savedItem: WhiteboardSavedBioItem) => {
          await updateThought(
            savedItem.id,
            savedItem.title,
            savedItem.content,
            savedItem.date,
            savedItem.images,
            undefined,
            savedItem.color || null,
            savedItem.tag_label ?? savedItem.tagLabel ?? null,
          );
          await syncMentionLinks(savedItem.id, "thought", savedItem.content || "");
          await loadAll();
          return savedItem.id;
        },
        onDelete: () => loadAll(),
      });
    },
    [navigation, loadAll],
  );

  // ═══ Entity Card Handlers (warehouse) ═══
  const handleEntityPress = useCallback(
    (item: WhiteboardEntityCard) => navigation.navigate("AddItem", { item, onSave: () => loadAll() }),
    [navigation, loadAll],
  );

  const handleEntityDragEnd = useCallback(
    async (cardId: WhiteboardCardId, x: number, y: number) => {
      const realId = String(cardId).replace("entity_", "");
      const entityCard = entityCards.find((card) => String(card.id) === realId);
      if (isImportedBoardEntityCard(entityCard)) {
        await updateItemBoardProjection(board?.id, realId, x, y);
      } else {
        await updateItemBoardPosition(realId, x, y);
      }
      cardPosMap.current[cardId] = { x, y };
      setEntityCards((previousCards) =>
        previousCards.map((card) =>
          card.id === realId ? { ...card, board_x: x, board_y: y } : card,
        ),
      );
      updateLinksVersion();
    },
    [board?.id, cardPosMap, entityCards, setEntityCards, updateLinksVersion],
  );

  const handleEntityDragMove = useCallback(
    (cardId: WhiteboardCardId, x: number, y: number) => {
      cardPosMap.current[cardId] = { x, y };
      scheduleLinksVersionUpdate();
    },
    [cardPosMap, scheduleLinksVersionUpdate],
  );

  // ═══ Plan Card Handlers ═══
  const handlePlanDragEnd = useCallback(
    async (cardId: WhiteboardCardId, x: number, y: number) => {
      const realId = String(cardId).replace("plan_", "");
      if (boardType === "panorama") {
        await updatePlanningCardPosition(board?.id, realId, x, y);
      } else {
        await updatePlanBoardPosition(realId, x, y);
      }
      cardPosMap.current[cardId] = { x, y };
      setPlanCards((previousCards) =>
        previousCards.map((card) =>
          card.id === realId ? { ...card, board_x: x, board_y: y } : card,
        ),
      );
      updateLinksVersion();
    },
    [board?.id, boardType, cardPosMap, setPlanCards, updateLinksVersion],
  );

  const handlePlanDragMove = useCallback(
    (cardId: WhiteboardCardId, x: number, y: number) => {
      cardPosMap.current[cardId] = { x, y };
      scheduleLinksVersionUpdate();
    },
    [cardPosMap, scheduleLinksVersionUpdate],
  );

  const handlePlanPress = useCallback(
    (item: WhiteboardPlanCard, planType: BioDetailPlanType) => {
      navigation.navigate("BioDetail", {
        bioItem: {
          id: item.id,
          title: item.title,
          content: item.content || "",
          date: item.start_date || item.created_at,
          type: planType,
        },
        onSave: async (savedItem: WhiteboardSavedBioItem) => {
          await updatePlanDetails(
            savedItem.id,
            savedItem.title,
            savedItem.content,
            savedItem.date || item.start_date,
            item.end_date || null,
          );
          await syncMentionLinks(savedItem.id, planType, savedItem.content || "");
          await loadAll();
          return savedItem.id;
        },
        onDelete: () => loadAll(),
      });
    },
    [navigation, loadAll],
  );

  // ═══ Edit Mode ═══
  const handleSelect = useCallback(
    (cardId: WhiteboardCardId) => {
      setSelectedCards((previousCards) => {
        const nextCards = new Set(previousCards);
        if (nextCards.has(cardId)) nextCards.delete(cardId);
        else nextCards.add(cardId);
        return nextCards;
      });
    },
    [setSelectedCards],
  );

  // ═══ Port / Link Operations ═══
  const handlePortDragStart = useCallback(
    (cardId: WhiteboardCardId, side: WhiteboardPort, x: number, y: number) => {
      const data: WhiteboardTempLine = { fromX: x, fromY: y, toX: x, toY: y, fromCardId: cardId, fromSide: side };
      tempLineRef.current = data;
      setTempLine(data);
    },
    [setTempLine, tempLineRef],
  );

  const handlePortDragMove = useCallback(
    (x: number, y: number) => {
      if (!tempLineRef.current) return;
      tempLineRef.current = { ...tempLineRef.current, toX: x, toY: y };
      setTempLine({ ...tempLineRef.current });
    },
    [setTempLine, tempLineRef],
  );

  const handlePortDragEnd = useCallback(
    async (x: number, y: number) => {
      const tempLine = tempLineRef.current;
      if (!tempLine) return;

      const fromId = String(tempLine.fromCardId);
      const fromSide = tempLine.fromSide;
      let targetId: string | null = null;
      targetId = findWhiteboardCardAtPoint({
        x,
        y,
        cardPosMap,
        cardHeightMap,
        excludeId: fromId,
      });

      if (targetId && fromSide) {
        const { tp } = bestPorts(fromId, targetId, cardPosMap, cardHeightMap);
        await createWhiteboardLink(
          fromId,
          getWhiteboardLinkTargetType(fromId),
          targetId,
          getWhiteboardLinkTargetType(targetId),
          fromSide,
          tp,
        );
        await loadLinks();
      }

      tempLineRef.current = null;
      setTempLine(null);
    },
    [bestPorts, cardHeightMap, cardPosMap, loadLinks, setTempLine, tempLineRef],
  );

  // ═══ Group Operations ═══
  const handleCreateGroup = useCallback(() => {
    const translate = languageRef.current;
    if (boardType === "panorama") {
      Alert.alert(
        translate("whiteboard.alerts.planningNoGroupsTitle", "规划空间不使用分组框"),
        translate(
          "whiteboard.alerts.planningNoGroupsMessage",
          "阶段只作为项目归属和布局线索，白板不会手动新建普通分组。",
        ),
      );
      return;
    }

    if (selectedCards.size < 2) {
      Alert.alert(
        translate("whiteboard.alerts.groupNeedsSelection", "至少选中2张卡片才能分组"),
      );
      return;
    }

    prompt(
      translate("whiteboard.prompts.createGroup", "创建分组"),
      translate("whiteboard.prompts.inputGroupTitle", "输入分组标题"),
      [
        { text: translate("common.cancel", "取消"), style: "cancel" },
        {
          text: translate("common.create", "创建"),
          onPress: async (title?: string) => {
            if (!title?.trim() || !board?.id) return;
            const ids = Array.from(selectedCards);
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;

            for (const id of ids) {
              const frame = getWhiteboardCardFrame(id, cardPosMap, cardHeightMap);
              if (!frame) continue;
              if (frame.x < minX) minX = frame.x;
              if (frame.y < minY) minY = frame.y;
              if (frame.x + frame.width > maxX) maxX = frame.x + frame.width;
              if (frame.y + frame.height > maxY) maxY = frame.y + frame.height;
            }

            const padding = 20;
            const groupId = await createBoardGroup(
              board.id,
              title.trim(),
              minX - padding,
              minY - padding,
              maxX - minX + padding * 2,
              maxY - minY + padding * 2,
            );
            if (groupId) {
              await assignCardsToGroup(ids, groupId);
              await loadAll();
            }
            setSelectedCards(new Set());
          },
        },
      ],
      "plain-text",
    );
  }, [board?.id, boardType, cardHeightMap, cardPosMap, loadAll, selectedCards, setSelectedCards]);

  const handleDeleteGroup = useCallback(
    async (groupId: string) => {
      const translate = languageRef.current;
      if (boardType === "panorama") {
        Alert.alert(
          translate("whiteboard.alerts.planningNoGroupsTitle", "规划空间不使用分组框"),
          translate(
            "whiteboard.alerts.planningNoGroupAdjustMessage",
            "当前规划投影不包含阶段分组框，分组调整请回到普通白板。",
          ),
        );
        return;
      }

      delete cardPosMap.current[getWhiteboardGroupNodeId(groupId)];
      await deleteBoardGroup(groupId);
      await loadAll();
      updateLinksVersion();
    },
    [boardType, cardPosMap, loadAll, updateLinksVersion],
  );

  const handleGroupRename = useCallback(
    async (groupId: string, newTitle: string) => {
      const translate = languageRef.current;
      if (boardType === "panorama") {
        Alert.alert(
          translate("whiteboard.alerts.planningNoGroupsTitle", "规划空间不使用分组框"),
          translate(
            "whiteboard.alerts.planningNoGroupRenameMessage",
            "阶段名称请在规划列表或目标详情中调整，白板只显示目标和项目卡片。",
          ),
        );
        return;
      }

      await updateBoardGroupTitle(groupId, newTitle);
      await loadGroups();
    },
    [boardType, loadGroups],
  );

  const handleGroupFrameMetrics = useCallback(
    (
      groupId: string,
      frame: WhiteboardGroupFrameMetrics,
      options: { refreshLinks?: boolean } = {},
    ) => {
      cardPosMap.current[getWhiteboardGroupNodeId(groupId)] = {
        x: frame.x,
        y: frame.y,
        width: frame.width,
        height: frame.height,
      };

      if (options.refreshLinks) {
        updateLinksVersion();
      }
    },
    [cardPosMap, updateLinksVersion],
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedCards.size === 0) return;
    const translate = languageRef.current;

    const selectedIds = Array.from(selectedCards);
    const protectedPlanIds =
      boardType === "panorama"
        ? selectedIds.filter((cardId) => String(cardId).startsWith("plan_"))
        : [];
    const deletableIds =
      protectedPlanIds.length > 0
        ? selectedIds.filter((cardId) => !String(cardId).startsWith("plan_"))
        : selectedIds;

    if (protectedPlanIds.length > 0 && deletableIds.length === 0) {
      Alert.alert(
        translate("whiteboard.alerts.planningNodesTitle", "规划节点来自规划列表"),
        translate(
          "whiteboard.alerts.planningNodesMessage",
          "目标和项目不能在白板里隐藏或删除；请回到规划列表删除、归档或调整它们。",
        ),
      );
      return;
    }

    Alert.alert(
      translate("whiteboard.alerts.deleteCardsTitle", "删除 {{count}} 张卡片").replace(
        "{{count}}",
        String(deletableIds.length),
      ),
      protectedPlanIds.length > 0
        ? translate(
            "whiteboard.alerts.deleteCardsProtectedMessage",
            "规划节点会保留，只删除选中的白板本地卡片或导入映射。",
          )
        : translate("whiteboard.alerts.deleteCardsMessage", "此操作不可恢复，确定删除？"),
      [
        { text: translate("common.cancel", "取消"), style: "cancel" },
        {
          text: translate("common.delete", "删除"),
          style: "destructive",
          onPress: async () => {
            const deleteSelectedCard = async (cardId: WhiteboardCardId) => {
              const cardKey = String(cardId);
              if (cardKey.startsWith("entity_")) {
                const itemId = cardKey.replace("entity_", "");
                const entityCard = entityCards.find(
                  (card) => String(card.id) === String(itemId),
                );
                return isImportedBoardEntityCard(entityCard)
                  ? removeItemProjectionFromBoard(board?.id, itemId)
                  : removeItemFromBoard(itemId);
              }
              if (cardKey.startsWith("plan_")) {
                const planId = cardKey.replace("plan_", "");
                return removePlanFromBoard(planId);
              }
              const thoughtCard = cards.find(
                (card) => String(card.id) === String(cardId),
              );
              if (isImportedBoardThoughtCard(thoughtCard)) {
                return removeThoughtFromBoard(board?.id, cardId);
              }
              return deleteThought(cardId);
            };

            for (const cardId of deletableIds) {
              await deleteSelectedCard(cardId);
            }
            setSelectedCards(new Set());
            await loadAll();
          },
        },
      ],
    );
  }, [
    board?.id,
    boardType,
    cards,
    entityCards,
    loadAll,
    selectedCards,
    setSelectedCards,
  ]);

  const handleGroupResize = useCallback(
    async (groupId: string, width: number, height: number) => {
      const groupNodeId = getWhiteboardGroupNodeId(groupId);
      const currentFrame = cardPosMap.current[groupNodeId];
      if (currentFrame) {
        cardPosMap.current[groupNodeId] = {
          ...currentFrame,
          width,
          height,
        };
      }
      await updateBoardGroupSize(groupId, width, height);
      await loadAll();
      updateLinksVersion();
    },
    [cardPosMap, loadAll, updateLinksVersion],
  );

  // ═══ Group Drag with Member Card Sync ═══
  const groupDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);
  const entityDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);
  const planDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);
  const [groupDragPreview, setGroupDragPreview] =
    useState<WhiteboardGroupDragPreview | null>(null);

  const resetGroupDragState = useCallback(() => {
    groupDragSnapshot.current = null;
    entityDragSnapshot.current = null;
    planDragSnapshot.current = null;
    setGroupDragPreview(null);
  }, []);

  const commitGroupDragPreviewPositions = useCallback(
    (
      thoughtSnapshot: WhiteboardDragSnapshotMap,
      entitySnapshot: WhiteboardDragSnapshotMap,
      planSnapshot: WhiteboardDragSnapshotMap,
      dx: number,
      dy: number,
    ) => {
      setCards((previousCards) =>
        previousCards.map((card) => {
          const snapshot = thoughtSnapshot[String(card.id)];
          if (!snapshot) {
            return card;
          }
          return {
            ...card,
            board_x: snapshot.x + dx,
            board_y: snapshot.y + dy,
          };
        }),
      );
      setEntityCards((previousCards) =>
        previousCards.map((card) => {
          const snapshot = entitySnapshot[String(card.id)];
          if (!snapshot) {
            return card;
          }
          return {
            ...card,
            board_x: snapshot.x + dx,
            board_y: snapshot.y + dy,
          };
        }),
      );
      setPlanCards((previousCards) =>
        previousCards.map((card) => {
          const snapshot = planSnapshot[String(card.id)];
          if (!snapshot) {
            return card;
          }
          return {
            ...card,
            board_x: snapshot.x + dx,
            board_y: snapshot.y + dy,
          };
        }),
      );
      setGroupDragPreview(null);
    },
    [setCards, setEntityCards, setPlanCards],
  );

  const ensureGroupDragSnapshots = useCallback(
    (groupId: string) => {
      if (groupDragSnapshot.current) {
        return;
      }

      groupDragSnapshot.current = {};
      entityDragSnapshot.current = {};
      planDragSnapshot.current = {};
      const group = groups.find(
        (currentGroup) => String(currentGroup.id) === String(groupId),
      );

      cards.forEach((card) => {
        const frame = getWhiteboardCardFrame(card.id, cardPosMap, cardHeightMap);
        if (
          String(card.board_group_id) === String(groupId) ||
          isFrameFullyInsideGroup(frame, group)
        ) {
          groupDragSnapshot.current![card.id] = {
            x: frame?.x ?? card.board_x ?? 0,
            y: frame?.y ?? card.board_y ?? 0,
          };
        }
      });

      entityCards.forEach((entityCard) => {
        const cardId = `entity_${entityCard.id}`;
        const frame = getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap);
        if (isFrameFullyInsideGroup(frame, group)) {
          entityDragSnapshot.current![entityCard.id] = {
            x: frame?.x ?? entityCard.board_x ?? 0,
            y: frame?.y ?? entityCard.board_y ?? 0,
          };
        }
      });

      planCards.forEach((planCard) => {
        const cardId = `plan_${planCard.id}`;
        const frame = getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap);
        if (isFrameFullyInsideGroup(frame, group)) {
          planDragSnapshot.current![planCard.id] = {
            x: frame?.x ?? planCard.board_x ?? 0,
            y: frame?.y ?? planCard.board_y ?? 0,
          };
        }
      });
    },
    [cardHeightMap, cardPosMap, cards, entityCards, groups, planCards],
  );

  const handleGroupDragEnd = useCallback(
    async (
      groupId: string,
      newX: number,
      newY: number,
      dx: number,
      dy: number,
    ) => {
      const operations: Promise<unknown>[] = [updateBoardGroupPosition(groupId, newX, newY)];
      const groupNodeId = getWhiteboardGroupNodeId(groupId);
      const currentGroup = groups.find(
        (group) => String(group.id) === String(groupId),
      );
      const currentFrame = cardPosMap.current[groupNodeId];
      cardPosMap.current[groupNodeId] = {
        x: newX,
        y: newY,
        width: currentFrame?.width ?? currentGroup?.width,
        height: currentFrame?.height ?? currentGroup?.height,
      };

      const thoughtSnapshot = groupDragSnapshot.current || {};
      for (const cardId of Object.keys(thoughtSnapshot)) {
        const nextX = thoughtSnapshot[cardId].x + dx;
        const nextY = thoughtSnapshot[cardId].y + dy;
        const card = cards.find(
          (currentCard) => String(currentCard.id) === String(cardId),
        );
        operations.push(
          isImportedBoardThoughtCard(card)
            ? updateThoughtBoardProjection(board?.id, cardId, nextX, nextY)
            : updateBoardPosition(cardId, nextX, nextY),
        );
        cardPosMap.current[cardId] = { x: nextX, y: nextY };
      }

      const entitySnapshot = entityDragSnapshot.current || {};
      for (const entityId of Object.keys(entitySnapshot)) {
        const nextX = entitySnapshot[entityId].x + dx;
        const nextY = entitySnapshot[entityId].y + dy;
        const entityCard = entityCards.find(
          (card) => String(card.id) === String(entityId),
        );
        operations.push(
          isImportedBoardEntityCard(entityCard)
            ? updateItemBoardProjection(board?.id, entityId, nextX, nextY)
            : updateItemBoardPosition(entityId, nextX, nextY),
        );
        cardPosMap.current[`entity_${entityId}`] = { x: nextX, y: nextY };
      }

      const planSnapshot = planDragSnapshot.current || {};
      for (const planId of Object.keys(planSnapshot)) {
        const nextX = planSnapshot[planId].x + dx;
        const nextY = planSnapshot[planId].y + dy;
        if (boardType === "panorama") {
          operations.push(
            updatePlanningCardPosition(board?.id, planId, nextX, nextY),
          );
        } else {
          operations.push(updatePlanBoardPosition(planId, nextX, nextY));
        }
        cardPosMap.current[`plan_${planId}`] = { x: nextX, y: nextY };
      }

      try {
        await Promise.all(operations);
        commitGroupDragPreviewPositions(
          thoughtSnapshot,
          entitySnapshot,
          planSnapshot,
          dx,
          dy,
        );
        await loadAll();
        updateLinksVersion();
      } finally {
        resetGroupDragState();
      }
    },
    [
      board?.id,
      boardType,
      cardPosMap,
      cards,
      entityCards,
      groups,
      loadAll,
      commitGroupDragPreviewPositions,
      resetGroupDragState,
      updateLinksVersion,
    ],
  );

  const handleGroupDragMove = useCallback(
    (groupId: string, dx: number, dy: number) => {
      ensureGroupDragSnapshots(groupId);
      const nextPreview: WhiteboardGroupDragPreview = {
        groupId,
        dx,
        dy,
        thoughtIds: Object.keys(groupDragSnapshot.current || {}),
        entityIds: Object.keys(entityDragSnapshot.current || {}),
        planIds: Object.keys(planDragSnapshot.current || {}),
      };

      // ── 实时同步 cardPosMap，使连线跟手 ──
      const groupNodeId = getWhiteboardGroupNodeId(groupId);
      const groupEntry = cardPosMap.current[groupNodeId];
      if (groupEntry) {
        const group = groups.find(g => String(g.id) === String(groupId));
        cardPosMap.current[groupNodeId] = {
          x: (group?.x ?? groupEntry.x) + dx,
          y: (group?.y ?? groupEntry.y) + dy,
          width: groupEntry.width,
          height: groupEntry.height,
        };
      }

      const thoughtSnap = groupDragSnapshot.current || {};
      for (const cardId of Object.keys(thoughtSnap)) {
        cardPosMap.current[cardId] = {
          x: thoughtSnap[cardId].x + dx,
          y: thoughtSnap[cardId].y + dy,
        };
      }
      const entitySnap = entityDragSnapshot.current || {};
      for (const entityId of Object.keys(entitySnap)) {
        cardPosMap.current[`entity_${entityId}`] = {
          x: entitySnap[entityId].x + dx,
          y: entitySnap[entityId].y + dy,
        };
      }
      const planSnap = planDragSnapshot.current || {};
      for (const planId of Object.keys(planSnap)) {
        cardPosMap.current[`plan_${planId}`] = {
          x: planSnap[planId].x + dx,
          y: planSnap[planId].y + dy,
        };
      }

      scheduleLinksVersionUpdate();

      setGroupDragPreview((previousPreview) => {
        if (
          previousPreview?.groupId === nextPreview.groupId &&
          previousPreview.dx === nextPreview.dx &&
          previousPreview.dy === nextPreview.dy
        ) {
          return previousPreview;
        }
        return nextPreview;
      });
    },
    [cardPosMap, ensureGroupDragSnapshots, groups, scheduleLinksVersionUpdate],
  );

  const handleGroupDragCancel = useCallback(() => {
    resetGroupDragState();
  }, [resetGroupDragState]);

  // ═══ Note Handlers ═══
  const handleNoteDragEnd = useCallback(
    async (noteId: string, x: number, y: number) => { await updateBoardNote(noteId, null, x, y); },
    [],
  );

  const handleNoteEdit = useCallback(
    (note: WhiteboardNote) => {
      const translate = languageRef.current;
      prompt(translate("whiteboard.prompts.editNote", "编辑便签"), "", [
        { text: translate("common.cancel", "取消"), style: "cancel" },
        {
          text: translate("common.delete", "删除"),
          style: "destructive",
          onPress: async () => { await deleteBoardNote(note.id); await loadNotes(); },
        },
        {
          text: translate("common.save", "保存"),
          onPress: async (text?: string) => {
            await updateBoardNote(note.id, text?.trim() || "", note.x, note.y);
            await loadNotes();
          },
        },
      ], "plain-text", note.text);
    },
    [loadNotes],
  );

  return {
    handleDragEnd, handleDragMove, handleCardPress,
    handleEntityPress, handleEntityDragEnd, handleEntityDragMove,
    handlePlanDragEnd, handlePlanDragMove, handlePlanPress,
    handleSelect, handlePortDragStart, handlePortDragMove, handlePortDragEnd,
    handleCreateGroup, handleDeleteGroup, handleGroupRename, handleDeleteSelected,
    handleGroupFrameMetrics, handleGroupResize,
    handleGroupDragEnd, handleGroupDragMove, handleGroupDragCancel,
    groupDragPreview, handleNoteDragEnd, handleNoteEdit,
  };
}
