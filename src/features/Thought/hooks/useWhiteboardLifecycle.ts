/**
 * useWhiteboardLifecycle — 白板生命周期管理
 *
 * 【职责】
 *   - Board 切换时 reset state
 *   - 主初始化 effect（per-type 布局准备、loadAll、scroll 定位）
 *   - Focus re-entry（返回白板时刷新数据 + 恢复 scrollEnabled）
 *   - Canvas layout 回调
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  ensureBoardPositions,
  ensureSubcategoryGroups,
  ensureItemBoardPositions,
  ensureUncategorizedItemPositions,
  getBoardGroups,
} from "@shared/database";
import { ensurePlanningBoardLayout, ensurePlanningGoalLinks } from "@shared/database";
import {
  buildWhiteboardViewportPositions,
  getWhiteboardBounds,
  getWhiteboardViewportAnchor,
} from "@engines/whiteboard/whiteboardGeometry";

import type { BoardGroupRecord } from "@shared/database/board/boardTypes";
import type {
  WhiteboardBoardLike,
  WhiteboardBoardType,
  WhiteboardCardHeightMap,
  WhiteboardCardPosMap,
} from "./whiteboard.types";

type ViewportAnchorMode = "edge" | "center" | "panorama";

interface ViewportAnchorOptions {
  mode?: ViewportAnchorMode;
  defaultWidth?: number;
  defaultHeight?: number;
}

interface WhiteboardNavigationLike {
  addListener: (
    event: "focus",
    callback: () => void | Promise<void>,
  ) => () => void;
}

interface UseWhiteboardLifecycleParams {
  board?: WhiteboardBoardLike | null;
  boardType: WhiteboardBoardType;
  categoryId?: string | null;
  boardTypeReady: boolean;
  loadAll: () => Promise<void>;
  cardPosMap: WhiteboardCardPosMap;
  cardHeightMap: WhiteboardCardHeightMap;
  resetAllState: () => void;
  jumpTo?: (x: number, y: number) => void;
  navigation: WhiteboardNavigationLike;
}

const readViewportPositions = async (
  boardId: string,
  cardPosMap: WhiteboardCardPosMap,
  cardHeightMap: WhiteboardCardHeightMap,
) => {
  const positions = buildWhiteboardViewportPositions(cardPosMap, cardHeightMap);

  try {
    const groupRows = (await getBoardGroups(boardId)) as BoardGroupRecord[];
    groupRows.forEach((group) => {
      if (group.x != null && group.y != null) {
        positions.push({
          x: group.x,
          y: group.y,
          width: group.width,
          height: group.height,
        });
      }
    });
  } catch {
    // Ignore group read failures and fall back to card bounds only.
  }

  return positions;
};

const getViewportOptions = (boardType: WhiteboardBoardType): ViewportAnchorOptions => ({
  mode: boardType === "panorama" ? "panorama" : "edge",
});

export default function useWhiteboardLifecycle({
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
}: UseWhiteboardLifecycleParams) {
  const loadAllRef = useRef(loadAll);
  useEffect(() => {
    loadAllRef.current = loadAll;
  }, [loadAll]);

  const [canvasReady, setCanvasReady] = useState(false);

  // ═══ Board change reset (handles navigation reuse) ═══
  const prevBoardId = useRef(board?.id);
  useEffect(() => {
    if (prevBoardId.current && prevBoardId.current !== board?.id) {
      setCanvasReady(false);
      resetAllState();
    }
    prevBoardId.current = board?.id;
  }, [board?.id, resetAllState]);

  // ═══ Main initialization effect ═══
  useEffect(() => {
    if (!board?.id || !boardTypeReady) return;

    setCanvasReady(false);
    cardPosMap.current = {};

    let cancelled = false;

    (async () => {
      try {
        if (boardType === "thought") {
          await ensureBoardPositions(board.id);
        } else if (boardType === "warehouse" && categoryId) {
          const isUncategorized = categoryId === "__uncategorized__";
          await ensureBoardPositions(board.id);
          if (!isUncategorized) {
            await ensureSubcategoryGroups(board.id, categoryId);
            await ensureItemBoardPositions(categoryId);
          } else {
            await ensureUncategorizedItemPositions();
          }
        } else if (boardType === "panorama") {
          await ensurePlanningBoardLayout(board.id);
          await ensurePlanningGoalLinks();
        } else if (boardType === "legacy_goal") {
          return;
        }
      } catch (error) {
        console.error("[useWhiteboardLifecycle] initialization failed:", error);
      }

      if (cancelled) return;

      await loadAllRef.current();
      if (cancelled) return;

      const positions = await readViewportPositions(board.id, cardPosMap, cardHeightMap);
      const bounds = getWhiteboardBounds(positions);
      const { x, y } = getWhiteboardViewportAnchor(bounds, getViewportOptions(boardType).mode);

      if (cancelled) return;
      setCanvasReady(true);
      jumpTo?.(x, y);
    })();

    return () => {
      cancelled = true;
    };
  }, [board?.id, boardType, categoryId, boardTypeReady, cardHeightMap, cardPosMap, jumpTo]);

  // ═══ Focus re-entry ═══
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", async () => {
      if (!board?.id || !boardTypeReady) return;

      cardPosMap.current = {};
      try {
        if (boardType === "panorama") {
          await ensurePlanningBoardLayout(board.id);
          await ensurePlanningGoalLinks();
        } else if (boardType === "legacy_goal") {
          return;
        }
      } catch (error) {
        console.error("[useWhiteboardLifecycle] focus refresh failed:", error);
      }

      await loadAllRef.current();
      const positions = await readViewportPositions(board.id, cardPosMap, cardHeightMap);
      const bounds = getWhiteboardBounds(positions);
      const { x, y } = getWhiteboardViewportAnchor(bounds, getViewportOptions(boardType).mode);
      jumpTo?.(x, y);
    });

    return unsubscribe;
  }, [navigation, boardType, board?.id, boardTypeReady, cardHeightMap, cardPosMap, jumpTo]);

  // ═══ Canvas layout handler（已废弃，保留接口兼容性）═══
  const handleCanvasLayout = useCallback(() => {}, []);

  return { canvasReady, handleCanvasLayout };
}
