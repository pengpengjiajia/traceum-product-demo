import { useEffect, useState } from "react";
import { getCategoryIdByBoardId, getGoalIdByBoardId } from "@shared/database";
import type {
  WhiteboardBoardLike,
  WhiteboardBoardType,
} from "./whiteboard.types";

const resolveExplicitBoardType = (
  paramCategoryId?: string | null,
  paramGoalId?: string | null,
  paramBoardType?: string | null,
): WhiteboardBoardType => {
  if (paramBoardType === "panorama") return "panorama";
  if (paramBoardType === "legacy_goal" || paramGoalId) return "legacy_goal";
  if (paramBoardType === "warehouse" || paramCategoryId) return "warehouse";
  return "thought";
};

export default function useBoardType(
  board: WhiteboardBoardLike | null | undefined,
  paramCategoryId?: string | null,
  paramGoalId?: string | null,
  paramBoardType?: string | null,
) {
  const needsDetection =
    !paramBoardType && !paramGoalId && !paramCategoryId && !!board?.id;

  const [boardType, setBoardType] = useState<WhiteboardBoardType>(() => {
    return resolveExplicitBoardType(paramCategoryId, paramGoalId, paramBoardType);
  });
  const [categoryId, setCategoryId] = useState<string | null>(paramCategoryId || null);
  const [boardTypeReady, setBoardTypeReady] = useState(!needsDetection);

  useEffect(() => {
    if (!needsDetection) {
      setBoardType(resolveExplicitBoardType(paramCategoryId, paramGoalId, paramBoardType));
      setCategoryId(paramCategoryId || null);
      setBoardTypeReady(true);
      return;
    }

    setBoardTypeReady(false);
    setCategoryId(null);
    let cancelled = false;

    (async () => {
      try {
        if (!board?.id) {
          if (!cancelled) {
            setBoardType("thought");
            setCategoryId(null);
            setBoardTypeReady(true);
          }
          return;
        }
        const goalId = await getGoalIdByBoardId(board.id);
        if (cancelled) return;
        if (goalId) {
          setCategoryId(null);
          setBoardType("legacy_goal");
          setBoardTypeReady(true);
          return;
        }

        const detectedCategoryId = await getCategoryIdByBoardId(board.id);
        if (cancelled) return;
        if (detectedCategoryId) {
          setCategoryId(detectedCategoryId);
          setBoardType("warehouse");
          setBoardTypeReady(true);
          return;
        }
      } catch (e) {
        console.error("[useBoardType] detection failed:", e);
      }

      if (cancelled) return;
      setBoardType("thought");
      setCategoryId(null);
      setBoardTypeReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [board?.id, needsDetection, paramBoardType, paramCategoryId, paramGoalId]);

  return { boardType, categoryId, boardTypeReady };
}
