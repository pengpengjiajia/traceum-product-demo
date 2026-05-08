import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import {
  moveItem,
  createStack,
  toggleItemsPin,
  WAREHOUSE_UNCATEGORIZED_ID,
} from "@shared/database";
import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { prompt } from "@shared/services/platformDialogs";

export default function useWarehouseBulkActions({
  homeData,
  ops,
  searchVisible,
}) {
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState(new Set());
  const [isMoveMode, setIsMoveMode] = useState(false);
  const [moveTargetCatId, setMoveTargetCatId] = useState(null);

  const handleToggleEdit = useCallback(() => {
    setIsEditing((editing) => {
      if (editing) {
        setSelectedItemIds(new Set());
        setIsMoveMode(false);
        setMoveTargetCatId(null);
      }
      return !editing;
    });
  }, []);

  const handleToggleSelectItem = useCallback((itemId) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      selectedIdsRef.current = next;
      return next;
    });
  }, []);

  const selectedIdsRef = useRef(selectedItemIds);
  const onToggleSelectRef = useRef(handleToggleSelectItem);

  useEffect(() => {
    selectedIdsRef.current = selectedItemIds;
  }, [selectedItemIds]);

  useEffect(() => {
    onToggleSelectRef.current = handleToggleSelectItem;
  }, [handleToggleSelectItem]);

  const handleCardLongPress = useCallback(
    (item) => {
      if (isEditing || searchVisible) {
        return;
      }

      setIsEditing(true);
      setSelectedItemIds(new Set([item.id]));
      selectedIdsRef.current = new Set([item.id]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    [isEditing, searchVisible],
  );

  const selectedIds = useMemo(() => Array.from(selectedItemIds), [selectedItemIds]);

  const selectedItems = useMemo(
    () => homeData.getFlatItems.filter((item) => selectedIds.includes(String(item.id))),
    [homeData.getFlatItems, selectedIds],
  );

  const currentLeafCategoryId = useMemo(() => {
    const selectedCategory = homeData.selectedCategory;
    if (!selectedCategory || selectedCategory.children?.length > 0) {
      return null;
    }
    return String(selectedCategory.id);
  }, [homeData.selectedCategory]);

  const getItemCategoryId = useCallback(
    (item) => item?.category_id || item?.categoryId || item?.parentCategoryId,
    [],
  );

  const {
    isMoveReady,
    beginMoveMode,
    setValidatedMoveTargetId,
    getMovableSelectedIds,
    resetMoveTarget,
  } = useSelectionMoveTarget({
    selectedIds,
    selectedItems,
    currentLeafId: currentLeafCategoryId,
    isMoveMode,
    moveTargetId: moveTargetCatId,
    setMoveTargetId: setMoveTargetCatId,
    getSourceId: getItemCategoryId,
  });

  const allSelectedPinned = useMemo(
    () => selectedItems.length > 0 && selectedItems.every((item) => item.isPinned),
    [selectedItems],
  );

  const nonStackSelectedItems = useMemo(
    () => selectedItems.filter((item) => !item.isStack),
    [selectedItems],
  );

  const handleTogglePinnedSelected = useCallback(async () => {
    if (selectedIds.length === 0 || isMoveMode) {
      return;
    }
    await toggleItemsPin(selectedIds, !allSelectedPinned);
    setSelectedItemIds(new Set());
    homeData.loadData();
  }, [allSelectedPinned, homeData, isMoveMode, selectedIds]);

  const handleMoveSelected = useCallback(async () => {
    if (selectedIds.length === 0) {
      return;
    }

    if (!isMoveMode) {
      beginMoveMode();
      setIsMoveMode(true);
      return;
    }

    if (moveTargetCatId) {
      const { idsToMove } = getMovableSelectedIds();

      if (idsToMove.length === 0) {
        return;
      }

      for (const id of idsToMove) {
        await moveItem(
          id,
          moveTargetCatId === WAREHOUSE_UNCATEGORIZED_ID
            ? WAREHOUSE_UNCATEGORIZED_ID
            : moveTargetCatId,
        );
      }
      setSelectedItemIds(new Set());
      setIsMoveMode(false);
      resetMoveTarget();
      homeData.loadData();
      return;
    }

    return;
  }, [
    beginMoveMode,
    getMovableSelectedIds,
    homeData,
    isMoveMode,
    moveTargetCatId,
    resetMoveTarget,
    selectedIds,
  ]);

  const handleCreateStackFromSelection = useCallback(() => {
    if (selectedIds.length < 2 || isMoveMode) {
      return;
    }
    if (nonStackSelectedItems.length < 2) {
      Alert.alert(
        t("common.notice", "提示"),
        t("warehouse.detail.atLeastTwoEntitiesForStack", "需要至少 2 个非堆叠实体才能组合"),
      );
      return;
    }

    const excludedCount = selectedIds.length - nonStackSelectedItems.length;
    prompt(
      t("warehouse.detail.stackSelectedTitle", "组合为堆叠"),
      t("warehouse.detail.stackSelectedMessage", "将 {{count}} 个实体组合为一个堆叠", {
        count: nonStackSelectedItems.length,
      }) +
        (excludedCount > 0
          ? t("warehouse.detail.stackSelectedExcluded", "（已排除 {{count}} 个堆叠）", {
              count: excludedCount,
            })
          : ""),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.stack", "组合"),
          onPress: async (title) => {
            const stackTitle = (title && title.trim()) || t("warehouse.detail.newStack", "新堆叠");
            const catId =
              homeData.selectionPath.length > 0
                ? homeData.selectionPath[homeData.selectionPath.length - 1]
                : null;
            const stackItem = {
              id: `stack_${Date.now()}`,
              title: stackTitle,
              isStack: true,
              biography: [],
            };
            await createStack(
              catId,
              stackItem,
              nonStackSelectedItems.map((item) => item.id),
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setSelectedItemIds(new Set());
            homeData.loadData();
          },
        },
      ],
      "plain-text",
      t("warehouse.detail.newStack", "新堆叠"),
    );
  }, [homeData, isMoveMode, nonStackSelectedItems, selectedIds.length, t]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0 || isMoveMode) {
      return;
    }

    Alert.alert(
      t("warehouse.detail.deleteSelectedTitle", "删除确认"),
      t("warehouse.detail.deleteSelectedMessage", "确定删除选中的 {{count}} 个实体？它们会进入回收站。", {
        count: selectedIds.length,
      }),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.delete", "删除"),
          style: "destructive",
          onPress: async () => {
            for (const id of selectedIds) {
              await ops.handleDeleteItem(null, id);
            }
            setSelectedItemIds(new Set());
          },
        },
      ],
    );
  }, [isMoveMode, ops, selectedIds, t]);

  return {
    isEditing,
    selectedItemIds,
    isMoveMode,
    moveTargetCatId,
    selectedIdsRef,
    onToggleSelectRef,
    selectedIds,
    allSelectedPinned,
    nonStackSelectedItems,
    isMoveReady,
    setMoveTargetCatId: setValidatedMoveTargetId,
    handleToggleEdit,
    handleCardLongPress,
    handleTogglePinnedSelected,
    handleMoveSelected,
    handleCreateStackFromSelection,
    handleDeleteSelected,
  };
}
