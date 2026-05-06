/**
 * useWhiteboardLifecycle — 白板生命周期管理
 *
 * 【职责】
 *   - Board 切换时 reset state
 *   - 主初始化 effect（per-type 布局准备、loadAll、scroll 定位）
 *   - Focus re-entry（返回白板时刷新数据 + 恢复 scrollEnabled）
 *   - Canvas layout 回调
 *
 * 进入/返回白板时异步刷新必须带当前 board/type/category 过期保护。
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
  const lifecycleRunSeqRef = useRef(0);
  const activeBoardKeyRef = useRef<string | null>(null);
  const currentBoardIdentity =
    board?.id && boardTypeReady
      ? `${board.id}:${boardType}:${categoryId || ""}`
      : null;

  // ═══ Board change reset (handles navigation reuse) ═══
  const prevBoardIdentity = useRef<string | null>(currentBoardIdentity);
  useEffect(() => {
    if (
      prevBoardIdentity.current &&
      currentBoardIdentity &&
      prevBoardIdentity.current !== currentBoardIdentity
    ) {
      setCanvasReady(false);
      resetAllState();
    }
    if (currentBoardIdentity) {
      prevBoardIdentity.current = currentBoardIdentity;
    }
  }, [currentBoardIdentity, resetAllState]);

  // ═══ Main initialization effect ═══
  useEffect(() => {
    if (!board?.id || !boardTypeReady || !currentBoardIdentity) return;

    const runSeq = lifecycleRunSeqRef.current + 1;
    lifecycleRunSeqRef.current = runSeq;
    activeBoardKeyRef.current = currentBoardIdentity;
    setCanvasReady(false);
    cardPosMap.current = {};

    let cancelled = false;
    const isCurrentRun = () =>
      !cancelled && lifecycleRunSeqRef.current === runSeq;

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

      if (!isCurrentRun()) return;

      await loadAllRef.current();
      if (!isCurrentRun()) return;

      const positions = await readViewportPositions(board.id, cardPosMap, cardHeightMap);
      const bounds = getWhiteboardBounds(positions);
      const { x, y } = getWhiteboardViewportAnchor(bounds, getViewportOptions(boardType).mode);

      if (!isCurrentRun()) return;
      setCanvasReady(true);
      jumpTo?.(x, y);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    board?.id,
    boardType,
    categoryId,
    boardTypeReady,
    cardHeightMap,
    cardPosMap,
    currentBoardIdentity,
    jumpTo,
  ]);

  // ═══ Focus re-entry ═══
  useEffect(() => {
    const focusBoardKey = currentBoardIdentity;
    const unsubscribe = navigation.addListener("focus", async () => {
      if (!board?.id || !boardTypeReady || !focusBoardKey) return;
      if (activeBoardKeyRef.current !== focusBoardKey) return;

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

      if (activeBoardKeyRef.current !== focusBoardKey) return;
      await loadAllRef.current();
    });

    return unsubscribe;
  }, [
    navigation,
    boardType,
    board?.id,
    categoryId,
    boardTypeReady,
    cardPosMap,
    currentBoardIdentity,
  ]);

  // ═══ Canvas layout handler（已废弃，保留接口兼容性）═══
  const handleCanvasLayout = useCallback(() => {}, []);

  return { canvasReady, handleCanvasLayout };
}
