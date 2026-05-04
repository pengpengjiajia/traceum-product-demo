/**
 * useWhiteboardData — 白板数据加载与状态管理
 *
 * 【职责】
 *   - 白板的全部数据 state（cards / entityCards / planCards / links / groups / notes）
 *   - 位置缓存 ref（cardPosMap / cardHeightMap）
 *   - 6 个数据加载器 + loadAll 统一刷新
 *   - resetAllState 供 lifecycle hook 在 board 切换时调用
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import { useState, useCallback, useRef } from "react";
import {
  getBoardChildren,
  getBoardLinks,
  getBoardGroups,
  getBoardNotes,
  getCategoryBoardItems,
  getUncategorizedBoardItems,
  getLatestItemNotes,
  getBoardPlans,
  getPlanningBoardCards,
  getPlanningActionMap,
  getPlanningBoardLinks,
} from "@shared/database";
import { WHITEBOARD_CANVAS_CENTER } from "@engines/whiteboard/whiteboardCanvasConfig";
import {
  getWhiteboardGroupNodeId,
  isWhiteboardGroupNodeId,
} from "@engines/whiteboard/whiteboardGeometry";
import type { PlanningBoardCard } from "@shared/database/planningProjection.types";

import type {
  LatestItemNotesMap,
  WhiteboardBoardLike,
  WhiteboardBoardType,
  WhiteboardEntityCard,
  WhiteboardGroup,
  WhiteboardLink,
  WhiteboardNote,
  WhiteboardPanoramaActionsMap,
  WhiteboardPlanCard,
  WhiteboardTempLine,
  WhiteboardThoughtCard,
  WhiteboardViewportPosition,
} from "./whiteboard.types";

interface UseWhiteboardDataParams {
  board?: WhiteboardBoardLike | null;
  boardType: WhiteboardBoardType;
  categoryId?: string | null;
}

const DEFAULT_CARD_POSITION = {
  x: WHITEBOARD_CANVAS_CENTER,
  y: WHITEBOARD_CANVAS_CENTER,
} as const;

const syncCardPositions = (
  cardPosMap: Record<string, WhiteboardViewportPosition>,
  keyPrefix: string,
  cards: { id: string; board_x?: number | null; board_y?: number | null }[],
) => {
  cards.forEach((card) => {
    if (card.board_x != null && card.board_y != null) {
      cardPosMap[`${keyPrefix}${card.id}`] = { x: card.board_x, y: card.board_y };
    }
  });
};

const syncGroupPositions = (
  cardPosMap: Record<string, WhiteboardViewportPosition>,
  groups: WhiteboardGroup[],
) => {
  Object.keys(cardPosMap).forEach((cardId) => {
    if (isWhiteboardGroupNodeId(cardId)) {
      delete cardPosMap[cardId];
    }
  });

  groups.forEach((group) => {
    cardPosMap[getWhiteboardGroupNodeId(group.id)] = {
      x: group.x,
      y: group.y,
      width: group.width,
      height: group.height,
    };
  });
};

export default function useWhiteboardData({
  board,
  boardType,
  categoryId,
}: UseWhiteboardDataParams) {
  // ═══ State ═══
  const [cards, setCards] = useState<WhiteboardThoughtCard[]>([]);
  const [entityCards, setEntityCards] = useState<WhiteboardEntityCard[]>([]);
  const [entityNotesMap, setEntityNotesMap] = useState<LatestItemNotesMap>({});
  const [planCards, setPlanCards] = useState<WhiteboardPlanCard[]>([]);
  const [panoramaActionsMap, setPanoramaActionsMap] =
    useState<WhiteboardPanoramaActionsMap>({});
  const [links, setLinks] = useState<WhiteboardLink[]>([]);
  const [groups, setGroups] = useState<WhiteboardGroup[]>([]);
  const [notes, setNotes] = useState<WhiteboardNote[]>([]);
  const [linksVersion, setLinksVersion] = useState(0);
  const [tempLine, setTempLine] = useState<WhiteboardTempLine | null>(null);

  // ═══ Refs ═══
  const cardPosMap = useRef<Record<string, WhiteboardViewportPosition>>({});
  const cardHeightMap = useRef<Record<string, number>>({});
  const tempLineRef = useRef<WhiteboardTempLine | null>(null);

  const runLoaderSafely = useCallback(
    async (label: string, loader: () => Promise<void>) => {
      try {
        await loader();
      } catch (error) {
        console.error(`[useWhiteboardData] ${label} failed:`, error);
      }
    },
    [],
  );

  // ═══ Data Loaders ═══
  const loadCards = useCallback(async () => {
    if (!board?.id || boardType === "panorama" || boardType === "legacy_goal") {
      setCards([]);
      return;
    }

    const data = (await getBoardChildren(board.id)) as WhiteboardThoughtCard[];
    setCards(data);
    data.forEach((card) => {
      cardPosMap.current[card.id] = {
        x: card.board_x ?? DEFAULT_CARD_POSITION.x,
        y: card.board_y ?? DEFAULT_CARD_POSITION.y,
      };
    });
  }, [board?.id, boardType]);

  const loadLinks = useCallback(async () => {
    if (!board?.id) return;

    if (boardType === "panorama") {
      const allLinks = (await getPlanningBoardLinks(board.id)) as WhiteboardLink[];
      setLinks(allLinks);
      return;
    }

    if (boardType === "legacy_goal") {
      setLinks([]);
      return;
    }

    setLinks((await getBoardLinks(board.id, categoryId)) as WhiteboardLink[]);
  }, [board?.id, boardType, categoryId]);

  const loadGroups = useCallback(async () => {
    if (!board?.id) return;
    const data = (await getBoardGroups(board.id)) as WhiteboardGroup[];
    syncGroupPositions(cardPosMap.current, data);
    setGroups(data);
    setLinksVersion((value) => value + 1);
  }, [board?.id]);

  const loadNotes = useCallback(async () => {
    if (!board?.id) return;
    setNotes((await getBoardNotes(board.id)) as WhiteboardNote[]);
  }, [board?.id]);

  const loadEntityCards = useCallback(async () => {
    if (!categoryId || boardType !== "warehouse") {
      setEntityCards([]);
      setEntityNotesMap({});
      return;
    }

    const items = (
      categoryId === "__uncategorized__"
        ? await getUncategorizedBoardItems()
        : await getCategoryBoardItems(categoryId)
    ) as WhiteboardEntityCard[];

    setEntityCards(items);
    items.forEach((item) => {
      // ★ 防御：(0,0) 是历史脏数据（旧版 bug 写入），跳过视为无效
      if (
        item.board_x != null &&
        item.board_y != null &&
        (item.board_x !== 0 || item.board_y !== 0)
      ) {
        cardPosMap.current[`entity_${item.id}`] = {
          x: item.board_x,
          y: item.board_y,
        };
      }
    });

    const ids = items.map((item) => String(item.id));
    const notesMap = (await getLatestItemNotes(ids)) as LatestItemNotesMap;
    setEntityNotesMap(notesMap);
  }, [categoryId, boardType]);

  const loadPlanCards = useCallback(async () => {
    if (!board?.id) {
      setPlanCards([]);
      setPanoramaActionsMap({});
      return;
    }

    if (boardType === "panorama") {
      const allPlans = (await getPlanningBoardCards(board.id)) as PlanningBoardCard[];
      setPlanCards(allPlans);
      syncCardPositions(cardPosMap.current, "plan_", allPlans);
      setPanoramaActionsMap(
        (await getPlanningActionMap(allPlans)) as WhiteboardPanoramaActionsMap,
      );
      return;
    }

    if (boardType === "legacy_goal") {
      setPlanCards([]);
      setPanoramaActionsMap({});
      return;
    }

    const plans = (await getBoardPlans(board.id)) as WhiteboardPlanCard[];
    setPlanCards(plans);
    syncCardPositions(cardPosMap.current, "plan_", plans);
  }, [board?.id, boardType]);

  const loadAll = useCallback(async () => {
    if (!board?.id) return;

    // 白板任一数据切片异常时只降级该切片，不能把整个画布打成空白。
    await Promise.allSettled([
      runLoaderSafely("loadCards", loadCards),
      runLoaderSafely("loadLinks", loadLinks),
      runLoaderSafely("loadGroups", loadGroups),
      runLoaderSafely("loadNotes", loadNotes),
      runLoaderSafely("loadEntityCards", loadEntityCards),
      runLoaderSafely("loadPlanCards", loadPlanCards),
    ]);
  }, [
    board?.id,
    loadCards,
    loadLinks,
    loadGroups,
    loadNotes,
    loadEntityCards,
    loadPlanCards,
    runLoaderSafely,
  ]);

  // ═══ Reset（lifecycle hook 在 board 切换时调用） ═══
  const resetAllState = useCallback(() => {
    setCards([]);
    setEntityCards([]);
    setEntityNotesMap({});
    setPlanCards([]);
    setPanoramaActionsMap({});
    setLinks([]);
    setGroups([]);
    setNotes([]);
    setTempLine(null);
    cardPosMap.current = {};
    cardHeightMap.current = {};
    tempLineRef.current = null;
  }, []);

  return {
    // State
    cards,
    setCards,
    entityCards,
    setEntityCards,
    entityNotesMap,
    planCards,
    setPlanCards,
    panoramaActionsMap,
    links,
    setLinks,
    groups,
    setGroups,
    notes,
    setNotes,
    linksVersion,
    setLinksVersion,
    tempLine,
    setTempLine,
    // Refs
    cardPosMap,
    cardHeightMap,
    tempLineRef,
    // Loaders
    loadAll,
    loadCards,
    loadLinks,
    loadGroups,
    loadNotes,
    // Reset
    resetAllState,
  };
}
