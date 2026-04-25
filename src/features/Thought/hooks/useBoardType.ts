import { useEffect, useState } from "react";
import { getCategoryIdByBoardId, getGoalIdByBoardId } from "@shared/database";
import type {
  WhiteboardBoardLike,
  WhiteboardBoardType,
} from "./whiteboard.types";

export default function useBoardType(
  board: WhiteboardBoardLike | null | undefined,
  paramCategoryId?: string | null,
  paramGoalId?: string | null,
  paramBoardType?: string | null,
) {
  const needsDetection =
    !paramBoardType && !paramGoalId && !paramCategoryId && !!board?.id;

  const [boardType, setBoardType] = useState<WhiteboardBoardType>(() => {
    if (paramBoardType === "panorama") return "panorama";
    if (paramGoalId) return "legacy_goal";
    if (paramCategoryId) return "warehouse";
    return "thought";
  });
  const [categoryId, setCategoryId] = useState<string | null>(paramCategoryId || null);
  const [boardTypeReady, setBoardTypeReady] = useState(!needsDetection);

  useEffect(() => {
    if (!needsDetection) {
      setBoardTypeReady(true);
      return;
    }

    setBoardTypeReady(false);
    let cancelled = false;

    (async () => {
      try {
        if (!board?.id) {
          if (!cancelled) {
            setBoardType("thought");
            setBoardTypeReady(true);
          }
          return;
        }
        const goalId = await getGoalIdByBoardId(board.id);
        if (cancelled) return;
        if (goalId) {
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
      setBoardTypeReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [board?.id, needsDetection]);

  return { boardType, categoryId, boardTypeReady };
}
