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

import { useCallback, useRef, type MutableRefObject } from "react";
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
  removeItemFromBoard,
  updatePlanBoardPosition,
  removePlanFromBoard,
  updatePlanDetails,
  updatePlanningCardPosition,
  clearPlanningCardProjection,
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
import {
  findWhiteboardCardAtPoint,
  getWhiteboardCardFrame,
  getWhiteboardCardHeight,
} from "@engines/whiteboard/whiteboardGeometry";
import { prompt } from "@shared/services/platformDialogs";

import type {
  WhiteboardBestPortsResult, WhiteboardBoardLike, WhiteboardBoardType,
  WhiteboardCardHeightMap, WhiteboardCardId, WhiteboardCardPosMap,
  WhiteboardDragSnapshotMap, WhiteboardEntityCard, WhiteboardGroup,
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
  if (id.startsWith("entity_")) return "item";
  if (id.startsWith("plan_")) return "plan";
  return "thought";
};

const isImportedBoardThoughtCard = (card?: WhiteboardThoughtCard | null) =>
  card?.board_item_origin === "imported" ||
  card?.is_board_projection === 1 ||
  card?.is_board_projection === true;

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
}: UseWhiteboardDragHandlersParams) {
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
    (id: WhiteboardCardId, x: number, y: number) => { cardPosMap.current[id] = { x, y }; },
    [cardPosMap],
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
      await updateItemBoardPosition(realId, x, y);
      cardPosMap.current[cardId] = { x, y };
      setEntityCards((previousCards) =>
        previousCards.map((card) =>
          card.id === realId ? { ...card, board_x: x, board_y: y } : card,
        ),
      );
      updateLinksVersion();
    },
    [cardPosMap, setEntityCards, updateLinksVersion],
  );

  const handleEntityDragMove = useCallback(
    (cardId: WhiteboardCardId, x: number, y: number) => { cardPosMap.current[cardId] = { x, y }; },
    [cardPosMap],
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
    (cardId: WhiteboardCardId, x: number, y: number) => { cardPosMap.current[cardId] = { x, y }; },
    [cardPosMap],
  );

  const handlePlanPress = useCallback(
    (item: WhiteboardPlanCard, planType: BioDetailPlanType) => {
      navigation.navigate("BioDetail", {
        bioItem: {
          id: item.id,
          title: item.title,
          content: item.content || "",
          date: item.start_date || item.created_at,
          type: "bio",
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
    if (selectedCards.size < 2) {
      Alert.alert("至少选中2张卡片才能分组");
      return;
    }

    prompt("创建分组", "输入分组标题", [
      { text: "取消", style: "cancel" },
      {
        text: "创建",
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
    ], "plain-text");
  }, [board?.id, cardHeightMap, cardPosMap, loadAll, selectedCards, setSelectedCards]);

  const handleDeleteGroup = useCallback(
    async (groupId: string) => { await deleteBoardGroup(groupId); await loadAll(); },
    [loadAll],
  );

  const handleGroupRename = useCallback(
    async (groupId: string, newTitle: string) => { await updateBoardGroupTitle(groupId, newTitle); await loadGroups(); },
    [loadGroups],
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedCards.size === 0) return;

    Alert.alert(
      `删除 ${selectedCards.size} 张卡片`,
      "此操作不可恢复，确定删除？",
      [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => {
            const deleteOps = Array.from(selectedCards).map((cardId) => {
              if (String(cardId).startsWith("entity_")) {
                return removeItemFromBoard(cardId.replace("entity_", ""));
              }
              if (String(cardId).startsWith("plan_")) {
                const planId = cardId.replace("plan_", "");
                if (boardType === "panorama") {
                  return clearPlanningCardProjection(board?.id, planId);
                }
                return removePlanFromBoard(planId);
              }
              const thoughtCard = cards.find(
                (card) => String(card.id) === String(cardId),
              );
              if (isImportedBoardThoughtCard(thoughtCard)) {
                return removeThoughtFromBoard(board?.id, cardId);
              }
              return deleteThought(cardId);
            });
            await Promise.all(deleteOps);
            setSelectedCards(new Set());
            await loadAll();
          },
        },
      ],
    );
  }, [board?.id, boardType, cards, loadAll, selectedCards, setSelectedCards]);

  const handleGroupResize = useCallback(
    async (groupId: string, width: number, height: number) => {
      await updateBoardGroupSize(groupId, width, height);
      await loadAll();
    },
    [loadAll],
  );

  // ═══ Group Drag with Member Card Sync ═══
  const groupDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);
  const entityDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);
  const planDragSnapshot = useRef<WhiteboardDragSnapshotMap | null>(null);

  const handleGroupDragEnd = useCallback(
    async (
      groupId: string,
      newX: number,
      newY: number,
      dx: number,
      dy: number,
    ) => {
      const operations: Promise<unknown>[] = [updateBoardGroupPosition(groupId, newX, newY)];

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
        operations.push(updateItemBoardPosition(entityId, nextX, nextY));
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

      await Promise.all(operations);
      groupDragSnapshot.current = null;
      entityDragSnapshot.current = null;
      planDragSnapshot.current = null;
      await loadAll();
    },
    [board?.id, boardType, cardPosMap, cards, loadAll],
  );

  const handleGroupDragMove = useCallback(
    (groupId: string, dx: number, dy: number) => {
      if (!groupDragSnapshot.current) {
        groupDragSnapshot.current = {};
        entityDragSnapshot.current = {};
        planDragSnapshot.current = {};
        const group = groups.find(
          (currentGroup) => String(currentGroup.id) === String(groupId),
        );

        cards.forEach((card) => {
          if (String(card.board_group_id) === String(groupId)) {
            groupDragSnapshot.current![card.id] = { x: card.board_x ?? 0, y: card.board_y ?? 0 };
          }
        });

        if (group?.category_id) {
          entityCards.forEach((entityCard) => {
            if (String(entityCard.category_id) === String(group.category_id)) {
              entityDragSnapshot.current![entityCard.id] = { x: entityCard.board_x ?? 0, y: entityCard.board_y ?? 0 };
            }
          });
        }

        if (boardType === "panorama" && group?.stage_id) {
          planCards.forEach((planCard) => {
            if (String(planCard.stage_id) === String(group.stage_id)) {
              planDragSnapshot.current![planCard.id] = { x: planCard.board_x ?? 0, y: planCard.board_y ?? 0 };
            }
          });
        }
      }

      const thoughtSnapshot = groupDragSnapshot.current;
      if (thoughtSnapshot && Object.keys(thoughtSnapshot).length > 0) {
        setCards((previousCards) =>
          previousCards.map((card) => {
            if (!thoughtSnapshot[card.id]) return card;
            const nextX = thoughtSnapshot[card.id].x + dx;
            const nextY = thoughtSnapshot[card.id].y + dy;
            cardPosMap.current[card.id] = { x: nextX, y: nextY };
            return { ...card, board_x: nextX, board_y: nextY };
          }),
        );
      }

      const entitySnapshot = entityDragSnapshot.current;
      if (entitySnapshot && Object.keys(entitySnapshot).length > 0) {
        setEntityCards((previousCards) =>
          previousCards.map((entityCard) => {
            if (!entitySnapshot[entityCard.id]) return entityCard;
            const nextX = entitySnapshot[entityCard.id].x + dx;
            const nextY = entitySnapshot[entityCard.id].y + dy;
            cardPosMap.current[`entity_${entityCard.id}`] = { x: nextX, y: nextY };
            return { ...entityCard, board_x: nextX, board_y: nextY };
          }),
        );
      }

      const planSnapshot = planDragSnapshot.current;
      if (planSnapshot && Object.keys(planSnapshot).length > 0) {
        setPlanCards((previousCards) =>
          previousCards.map((planCard) => {
            if (!planSnapshot[planCard.id]) return planCard;
            const nextX = planSnapshot[planCard.id].x + dx;
            const nextY = planSnapshot[planCard.id].y + dy;
            cardPosMap.current[`plan_${planCard.id}`] = { x: nextX, y: nextY };
            return { ...planCard, board_x: nextX, board_y: nextY };
          }),
        );
      }
    },
    [boardType, cardPosMap, cards, entityCards, groups, planCards, setCards, setEntityCards, setPlanCards],
  );

  // ═══ Note Handlers ═══
  const handleNoteDragEnd = useCallback(
    async (noteId: string, x: number, y: number) => { await updateBoardNote(noteId, null, x, y); },
    [],
  );

  const handleNoteEdit = useCallback(
    (note: WhiteboardNote) => {
      prompt("编辑便签", "", [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => { await deleteBoardNote(note.id); await loadNotes(); },
        },
        {
          text: "保存",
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
    handleGroupResize, handleGroupDragEnd, handleGroupDragMove, handleNoteDragEnd, handleNoteEdit,
  };
}
