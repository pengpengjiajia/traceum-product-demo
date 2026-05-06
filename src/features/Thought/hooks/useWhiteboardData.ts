/**
 * useWhiteboardData — 白板数据加载与状态管理
 *
 * 【职责】
 *   - 白板的全部数据 state（cards / entityCards / planCards / links / groups / notes）
 *   - 位置缓存 ref（cardPosMap / cardHeightMap）
 *   - 6 个数据加载器 + loadAll 统一刷新
 *   - resetAllState 供 lifecycle hook 在 board 切换时调用
 *
 * 数据加载必须带当前 board/type/category 过期保护，旧请求不得覆盖新白板。
 */

import { useState, useCallback, useEffect, useRef } from "react";
import {
  getBoardChildren,
  getBoardLinks,
  getBoardGroups,
  getBoardNotes,
  getCategoryBoardItems,
  getBoardItemProjections,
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
  const dataKey = board?.id ? `${board.id}:${boardType}:${categoryId || ""}` : "";
  const dataKeyRef = useRef(dataKey);

  useEffect(() => {
    dataKeyRef.current = dataKey;
  }, [dataKey]);

  const isCurrentLoad = useCallback(
    (loadKey: string) => dataKeyRef.current === loadKey,
    [],
  );

  const applyIfCurrent = useCallback((loadKey: string, apply: () => void) => {
    if (!isCurrentLoad(loadKey)) {
      return false;
    }
    apply();
    return true;
  }, [isCurrentLoad]);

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
    const loadKey = dataKey;
    if (!board?.id || boardType === "legacy_goal") {
      applyIfCurrent(loadKey, () => setCards([]));
      return;
    }

    const data = (await getBoardChildren(board.id)) as WhiteboardThoughtCard[];
    applyIfCurrent(loadKey, () => {
      setCards(data);
      data.forEach((card) => {
        cardPosMap.current[card.id] = {
          x: card.board_x ?? DEFAULT_CARD_POSITION.x,
          y: card.board_y ?? DEFAULT_CARD_POSITION.y,
        };
      });
    });
  }, [applyIfCurrent, board?.id, boardType, dataKey]);

  const loadLinks = useCallback(async () => {
    const loadKey = dataKey;
    if (!board?.id) return;

    if (boardType === "panorama") {
      const allLinks = (await getPlanningBoardLinks(board.id)) as WhiteboardLink[];
      applyIfCurrent(loadKey, () => setLinks(allLinks));
      return;
    }

    if (boardType === "legacy_goal") {
      applyIfCurrent(loadKey, () => setLinks([]));
      return;
    }

    const allLinks = (await getBoardLinks(board.id, categoryId)) as WhiteboardLink[];
    applyIfCurrent(loadKey, () => setLinks(allLinks));
  }, [applyIfCurrent, board?.id, boardType, categoryId, dataKey]);

  const loadGroups = useCallback(async () => {
    const loadKey = dataKey;
    if (!board?.id) return;
    if (boardType === "panorama") {
      applyIfCurrent(loadKey, () => {
        syncGroupPositions(cardPosMap.current, []);
        setGroups([]);
        setLinksVersion((value) => value + 1);
      });
      return;
    }
    const data = (await getBoardGroups(board.id)) as WhiteboardGroup[];
    applyIfCurrent(loadKey, () => {
      syncGroupPositions(cardPosMap.current, data);
      setGroups(data);
      setLinksVersion((value) => value + 1);
    });
  }, [applyIfCurrent, board?.id, boardType, dataKey]);

  const loadNotes = useCallback(async () => {
    const loadKey = dataKey;
    if (!board?.id) return;
    const data = (await getBoardNotes(board.id)) as WhiteboardNote[];
    applyIfCurrent(loadKey, () => setNotes(data));
  }, [applyIfCurrent, board?.id, dataKey]);

  const loadEntityCards = useCallback(async () => {
    const loadKey = dataKey;
    if (boardType === "warehouse") {
      if (!categoryId) {
        applyIfCurrent(loadKey, () => {
          setEntityCards([]);
          setEntityNotesMap({});
        });
        return;
      }

      const categoryItems = (
        categoryId === "__uncategorized__"
          ? await getUncategorizedBoardItems()
          : await getCategoryBoardItems(categoryId)
      ) as WhiteboardEntityCard[];
      if (!isCurrentLoad(loadKey)) return;
      const projectedItems = board?.id
        ? ((await getBoardItemProjections(board.id)) as WhiteboardEntityCard[])
        : [];
      if (!isCurrentLoad(loadKey)) return;
      const projectedItemIds = new Set(
        projectedItems.map((item) => String(item.id)),
      );
      const items = [
        ...categoryItems.filter((item) => !projectedItemIds.has(String(item.id))),
        ...projectedItems,
      ];

      applyIfCurrent(loadKey, () => {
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
      });

      const ids = items.map((item) => String(item.id));
      if (!isCurrentLoad(loadKey)) return;
      const notesMap = (await getLatestItemNotes(ids)) as LatestItemNotesMap;
      applyIfCurrent(loadKey, () => setEntityNotesMap(notesMap));
      return;
    }

    if (!board?.id || boardType === "legacy_goal") {
      applyIfCurrent(loadKey, () => {
        setEntityCards([]);
        setEntityNotesMap({});
      });
      return;
    }

    const items = (await getBoardItemProjections(board.id)) as WhiteboardEntityCard[];
    applyIfCurrent(loadKey, () => {
      setEntityCards(items);
      items.forEach((item) => {
        if (item.board_x != null && item.board_y != null) {
          cardPosMap.current[`entity_${item.id}`] = {
            x: item.board_x,
            y: item.board_y,
          };
        }
      });
    });

    const ids = items.map((item) => String(item.id));
    if (!isCurrentLoad(loadKey)) return;
    const notesMap = (await getLatestItemNotes(ids)) as LatestItemNotesMap;
    applyIfCurrent(loadKey, () => setEntityNotesMap(notesMap));
  }, [
    applyIfCurrent,
    board?.id,
    categoryId,
    boardType,
    dataKey,
    isCurrentLoad,
  ]);

  const loadPlanCards = useCallback(async () => {
    const loadKey = dataKey;
    if (!board?.id) {
      applyIfCurrent(loadKey, () => {
        setPlanCards([]);
        setPanoramaActionsMap({});
      });
      return;
    }

    if (boardType === "panorama") {
      const allPlans = (await getPlanningBoardCards(board.id)) as PlanningBoardCard[];
      applyIfCurrent(loadKey, () => {
        setPlanCards(allPlans);
        syncCardPositions(cardPosMap.current, "plan_", allPlans);
      });
      if (!isCurrentLoad(loadKey)) return;
      const actionsMap = (await getPlanningActionMap(
        allPlans,
      )) as WhiteboardPanoramaActionsMap;
      applyIfCurrent(loadKey, () => setPanoramaActionsMap(actionsMap));
      return;
    }

    if (boardType === "legacy_goal") {
      applyIfCurrent(loadKey, () => {
        setPlanCards([]);
        setPanoramaActionsMap({});
      });
      return;
    }

    const plans = (await getBoardPlans(board.id)) as WhiteboardPlanCard[];
    applyIfCurrent(loadKey, () => {
      setPlanCards(plans);
      syncCardPositions(cardPosMap.current, "plan_", plans);
    });
  }, [applyIfCurrent, board?.id, boardType, dataKey, isCurrentLoad]);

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
