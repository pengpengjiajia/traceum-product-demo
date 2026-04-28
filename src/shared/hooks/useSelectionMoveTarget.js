import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const defaultNormalizeSourceId = (value) => {
  if (value == null || value === "") {
    return null;
  }
  return String(value);
};

const defaultGetSourceId = (item) => item?.parent_id ?? item?.category_id ?? null;
const defaultIsExcludedItem = () => false;

export default function useSelectionMoveTarget({
  selectedIds,
  selectedItems,
  currentLeafId,
  isMoveMode,
  moveTargetId,
  setMoveTargetId,
  getSourceId = defaultGetSourceId,
  normalizeSourceId = defaultNormalizeSourceId,
  isExcludedItem = defaultIsExcludedItem,
}) {
  const [moveSourceIds, setMoveSourceIds] = useState([]);
  const selectedItemsCacheRef = useRef(new Map());

  const selectedIdList = useMemo(
    () => Array.from(selectedIds || []).map((id) => String(id)),
    [selectedIds],
  );

  useEffect(() => {
    if (selectedIdList.length === 0) {
      selectedItemsCacheRef.current.clear();
      setMoveSourceIds([]);
      setMoveTargetId(null);
      return;
    }

    (selectedItems || []).forEach((item) => {
      if (item?.id == null) return;
      selectedItemsCacheRef.current.set(String(item.id), item);
    });
  }, [selectedIdList.length, selectedItems, setMoveTargetId]);

  const normalize = useCallback(
    (value) => {
      const normalized = normalizeSourceId(value);
      if (normalized == null || normalized === "") {
        return null;
      }
      return String(normalized);
    },
    [normalizeSourceId],
  );

  const getCachedSelectedItem = useCallback(
    (itemId) =>
      (selectedItems || []).find((item) => String(item.id) === String(itemId)) ||
      selectedItemsCacheRef.current.get(String(itemId)),
    [selectedItems],
  );

  const getNormalizedItemSourceId = useCallback(
    (item) => {
      if (!item) return null;
      return normalize(getSourceId(item));
    },
    [getSourceId, normalize],
  );

  const collectMoveSourceIds = useCallback(
    (fallbackSourceId = null) => {
      const fallbackId = normalize(fallbackSourceId);
      const sourceIds = new Set();

      selectedIdList.forEach((id) => {
        const sourceId = getNormalizedItemSourceId(getCachedSelectedItem(id));
        if (sourceId) {
          sourceIds.add(sourceId);
        } else if (fallbackId) {
          sourceIds.add(fallbackId);
        }
      });

      return Array.from(sourceIds);
    },
    [getCachedSelectedItem, getNormalizedItemSourceId, normalize, selectedIdList],
  );

  const activeMoveSourceIdSet = useMemo(() => {
    if (isMoveMode && moveSourceIds.length > 0) {
      return new Set(moveSourceIds);
    }
    return new Set(collectMoveSourceIds(null));
  }, [collectMoveSourceIds, isMoveMode, moveSourceIds]);

  const isDifferentMoveTarget = useCallback(
    (targetId, sourceIdSet = activeMoveSourceIdSet) => {
      const normalizedTargetId = normalize(targetId);
      if (!normalizedTargetId) {
        return false;
      }
      if (sourceIdSet.size === 0) {
        return true;
      }
      return Array.from(sourceIdSet).some(
        (sourceId) => String(sourceId) !== normalizedTargetId,
      );
    },
    [activeMoveSourceIdSet, normalize],
  );

  const resolveMoveTargetId = useCallback(
    (targetId, sourceIdSet = activeMoveSourceIdSet) => {
      const normalizedTargetId = normalize(targetId);
      if (!normalizedTargetId) {
        return null;
      }
      return isDifferentMoveTarget(normalizedTargetId, sourceIdSet)
        ? normalizedTargetId
        : null;
    },
    [activeMoveSourceIdSet, isDifferentMoveTarget, normalize],
  );

  useEffect(() => {
    if (!isMoveMode || !moveTargetId) {
      return;
    }

    const resolvedTargetId = resolveMoveTargetId(moveTargetId);
    if (resolvedTargetId !== String(moveTargetId)) {
      setMoveTargetId(resolvedTargetId);
    }
  }, [isMoveMode, moveTargetId, resolveMoveTargetId, setMoveTargetId]);

  const beginMoveMode = useCallback(() => {
    const sourceIds = collectMoveSourceIds(currentLeafId);
    const sourceIdSet = new Set(sourceIds);
    setMoveSourceIds(sourceIds);
    setMoveTargetId(resolveMoveTargetId(currentLeafId, sourceIdSet));
  }, [collectMoveSourceIds, currentLeafId, resolveMoveTargetId, setMoveTargetId]);

  const setValidatedMoveTargetId = useCallback(
    (targetId) => {
      setMoveTargetId(resolveMoveTargetId(targetId));
    },
    [resolveMoveTargetId, setMoveTargetId],
  );

  const getMovableSelectedIds = useCallback(() => {
    const idsToMove = [];
    const excludedIds = [];

    selectedIdList.forEach((id) => {
      const item = getCachedSelectedItem(id);
      if (isExcludedItem(item, id)) {
        excludedIds.push(id);
        return;
      }

      const sourceId =
        getNormalizedItemSourceId(item) ||
        (moveSourceIds.length === 1 ? String(moveSourceIds[0]) : null);
      if (!sourceId || String(sourceId) !== String(moveTargetId)) {
        idsToMove.push(id);
      }
    });

    return { idsToMove, excludedIds };
  }, [
    getCachedSelectedItem,
    getNormalizedItemSourceId,
    isExcludedItem,
    moveSourceIds,
    moveTargetId,
    selectedIdList,
  ]);

  const resetMoveTarget = useCallback(() => {
    setMoveSourceIds([]);
    setMoveTargetId(null);
  }, [setMoveTargetId]);

  return {
    isMoveReady: isMoveMode && !!moveTargetId,
    moveSourceIds,
    beginMoveMode,
    setValidatedMoveTargetId,
    getCachedSelectedItem,
    getMovableSelectedIds,
    resetMoveTarget,
  };
}
