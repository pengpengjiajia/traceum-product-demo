import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

import {
  addProject,
  createThoughtPile,
  deleteDiary,
  deleteLink,
  deleteThought,
  getLinkedPlansForThought,
  insertPlan,
  toggleThoughtPin,
  updateThoughtTitle,
  updateThoughtsParent,
  THOUGHT_UNCATEGORIZED_ID,
} from "@shared/database";
import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

const getSelectionSourceKind = (item) => (item?.type === "pile" ? "pile" : "content");

export default function useThoughtsScreenActions({
  navigation,
  currentPile,
  activeDrawerTab,
  isSelectionMode,
  selectedThoughtIds,
  setSelectedThoughtIds,
  thoughts,
  displayItems,
  isMoveMode,
  setIsMoveMode,
  moveTargetCategoryId,
  setMoveTargetCategoryId,
  isLeafTabSelected,
  setIsSelectionMode,
  setIsEditing,
  loadThoughts,
  loadPlans,
  loadTabContent,
  handleSaveFromDetail,
  handleDeleteFromDetail,
  handleSubCategoryDelete,
  handleSubCategoryAdd,
  moveDraftItems = [],
  onClearMoveDraftItems,
}) {
  const [pileLinkedPlans, setPileLinkedPlans] = useState([]);
  const [showPilePlanPicker, setShowPilePlanPicker] = useState(false);

  const operationItems = displayItems || thoughts;

  const moveDraftItemMap = useMemo(
    () =>
      new Map(
        (moveDraftItems || [])
          .filter((item) => item?.id != null)
          .map((item) => [String(item.id), item]),
      ),
    [moveDraftItems],
  );

  const selectedItems = useMemo(
    () =>
      Array.from(selectedThoughtIds)
        .map((id) => {
          const visibleItem = operationItems.find(
            (thought) => String(thought.id) === String(id),
          );
          return visibleItem || moveDraftItemMap.get(String(id));
        })
        .filter(Boolean),
    [moveDraftItemMap, operationItems, selectedThoughtIds],
  );

  const selectedItemsForMoveDraft = useMemo(
    () => selectedItems.map((item) => ({ ...item })),
    [selectedItems],
  );

  const rawSelectionSourceKind = useMemo(() => {
    const kinds = new Set(selectedItems.map(getSelectionSourceKind));
    if (kinds.size === 0) return null;
    if (kinds.size === 1) return Array.from(kinds)[0];
    return "mixed";
  }, [selectedItems]);

  const selectionSourceKind = useMemo(() => {
    if (rawSelectionSourceKind !== "mixed") return rawSelectionSourceKind;
    return selectedItems[0] ? getSelectionSourceKind(selectedItems[0]) : null;
  }, [rawSelectionSourceKind, selectedItems]);

  const canCreatePileFromSelection = useMemo(
    () =>
      selectedItems.length >= 2 &&
      selectedItems.every((item) => getSelectionSourceKind(item) === "content"),
    [selectedItems],
  );

  const canMoveSelectionIntoPile = useMemo(
    () =>
      selectedItems.length > 0 &&
      selectedItems.every(
        (item) => item?.type !== "pile" && item?.type !== "diary",
      ),
    [selectedItems],
  );

  useEffect(() => {
    if (!isSelectionMode || rawSelectionSourceKind !== "mixed") return;

    const allowedKind = selectionSourceKind;
    const allowedIds = new Set(
      selectedItems
        .filter((item) => getSelectionSourceKind(item) === allowedKind)
        .map((item) => String(item.id)),
    );

    setSelectedThoughtIds(
      (prev) =>
        new Set(Array.from(prev).filter((id) => allowedIds.has(String(id)))),
    );
  }, [
    isSelectionMode,
    rawSelectionSourceKind,
    selectedItems,
    selectionSourceKind,
    setSelectedThoughtIds,
  ]);

  const normalizeThoughtParentId = useCallback((parentId) => {
    const resolvedId = parentId ?? THOUGHT_UNCATEGORIZED_ID;
    if (!resolvedId || resolvedId === "") {
      return THOUGHT_UNCATEGORIZED_ID;
    }
    return String(resolvedId);
  }, []);

  const getThoughtParentId = useCallback(
    (item) => item?.parent_id ?? item?.parentId,
    [],
  );

  const isDiaryItem = useCallback(
    (item) => item?.type === "diary",
    [],
  );

  const currentLeafCategoryId = useMemo(() => {
    if (currentPile?.id) {
      return String(currentPile.id);
    }
    if (!isLeafTabSelected || !activeDrawerTab) {
      return null;
    }
    return String(activeDrawerTab);
  }, [activeDrawerTab, currentPile?.id, isLeafTabSelected]);

  const {
    isMoveReady,
    beginMoveMode,
    setValidatedMoveTargetId,
    getMovableSelectedIds,
    resetMoveTarget,
  } = useSelectionMoveTarget({
    selectedIds: Array.from(selectedThoughtIds),
    selectedItems,
    currentLeafId: currentLeafCategoryId,
    isMoveMode,
    moveTargetId: moveTargetCategoryId,
    setMoveTargetId: setMoveTargetCategoryId,
    getSourceId: getThoughtParentId,
    normalizeSourceId: normalizeThoughtParentId,
    isExcludedItem: isDiaryItem,
  });

  const resolveCurrentContainerId = useCallback(() => {
    if (currentPile?.id) return currentPile.id;
    if (activeDrawerTab) return activeDrawerTab;
    return THOUGHT_UNCATEGORIZED_ID;
  }, [activeDrawerTab, currentPile?.id]);

  const refreshThoughtLists = useCallback(async () => {
    await loadThoughts();
    if (!currentPile && activeDrawerTab && activeDrawerTab !== THOUGHT_UNCATEGORIZED_ID) {
      await loadTabContent?.(activeDrawerTab);
    }
  }, [activeDrawerTab, currentPile, loadTabContent, loadThoughts]);

  const handleCreatePile = useCallback(() => {
    if (!canCreatePileFromSelection) return;

    prompt(
      "新建想法堆",
      "请输入想法堆名称",
      [
        { text: "取消", style: "cancel" },
        {
          text: "创建",
          onPress: async (text) => {
            if (!text || !text.trim()) return;
            const validName = text.trim();
            const pileId = await createThoughtPile(validName, resolveCurrentContainerId());
            const idsToMove = selectedItems.map((item) => item.id);
            if (idsToMove.length === 0) return;
            await updateThoughtsParent(idsToMove, pileId);
            setSelectedThoughtIds(new Set());
            onClearMoveDraftItems?.();
            await refreshThoughtLists();
            Alert.alert("已创建", `成功归档 ${idsToMove.length} 个想法到 "${validName}"`);
          },
        },
      ],
      "plain-text",
    );
  }, [
    refreshThoughtLists,
    resolveCurrentContainerId,
    selectedItems,
    setSelectedThoughtIds,
    onClearMoveDraftItems,
    canCreatePileFromSelection,
  ]);

  const handleAddThought = useCallback(() => {
    const isInsidePile = !!currentPile;
    const isSystemTab = !activeDrawerTab || activeDrawerTab === THOUGHT_UNCATEGORIZED_ID;
    const parentId = isInsidePile
      ? currentPile.id
      : isSystemTab
        ? THOUGHT_UNCATEGORIZED_ID
        : activeDrawerTab;

    navigation.navigate("BioDetail", {
      bioItem: null,
      onSave: handleSaveFromDetail
        ? async (newItem) => {
            const savedId = await handleSaveFromDetail({
              ...newItem,
              parent_id: parentId,
              parentId,
            });
            if (!isInsidePile && parentId && parentId !== THOUGHT_UNCATEGORIZED_ID) {
              await loadTabContent?.(parentId);
            }
            return savedId;
          }
        : null,
      onDelete: handleDeleteFromDetail || null,
      defaultParentId: parentId,
    });
  }, [
    activeDrawerTab,
    currentPile,
    handleDeleteFromDetail,
    handleSaveFromDetail,
    loadTabContent,
    navigation,
  ]);

  const handleBatchDelete = useCallback(() => {
    Alert.alert("确认删除", `将删除选中的 ${selectedThoughtIds.size} 项，它们会进入回收站。`, [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          for (const item of selectedItems) {
            if (item.type === "diary") {
              await deleteDiary(item.id);
            } else {
              await deleteThought(item.id);
            }
          }
          setSelectedThoughtIds(new Set());
          onClearMoveDraftItems?.();
          await refreshThoughtLists();
        },
      },
    ]);
  }, [
    onClearMoveDraftItems,
    refreshThoughtLists,
    selectedItems,
    selectedThoughtIds.size,
    setSelectedThoughtIds,
  ]);

  const handleBatchPin = useCallback(
    async (isPinned) => {
      try {
        const idsToPin = [];
        let hasDiary = false;
        for (const item of selectedItems) {
          if (item?.type === "diary") {
            hasDiary = true;
          } else if (item) {
            idsToPin.push(item.id);
          }
        }

        if (idsToPin.length > 0) {
          await toggleThoughtPin(idsToPin, isPinned);
        }

        setSelectedThoughtIds(new Set());
        onClearMoveDraftItems?.();
        await refreshThoughtLists();

        if (hasDiary) {
          Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
        }
      } catch (e) {
        console.error("Pin failed:", e);
        Alert.alert("操作失败", "出了点小问题，再试一次？");
      }
    },
    [onClearMoveDraftItems, refreshThoughtLists, selectedItems, setSelectedThoughtIds],
  );

  const handleMoveSelected = useCallback(async (options = {}) => {
    if (selectedThoughtIds.size === 0) {
      return;
    }

    if (!isMoveMode) {
      beginMoveMode();
      if (options.targetId != null) {
        setValidatedMoveTargetId(options.targetId);
      } else if (options.forceNoTarget) {
        setMoveTargetCategoryId(null);
      }
      setIsMoveMode(true);
      return;
    }

    if (moveTargetCategoryId) {
      const { idsToMove, excludedIds } = getMovableSelectedIds();
      const hasDiary = excludedIds.length > 0;

      if (idsToMove.length > 0) {
        await updateThoughtsParent(idsToMove, moveTargetCategoryId);
      }

      setSelectedThoughtIds(new Set());
      onClearMoveDraftItems?.();
      setIsMoveMode(false);
      resetMoveTarget();
      await refreshThoughtLists();

      if (hasDiary) {
        Alert.alert("部分移动成功", "日记暂不支持移动，仅移动了想法。");
      }
      return;
    }

    return;
  }, [
    beginMoveMode,
    getMovableSelectedIds,
    isMoveMode,
    moveTargetCategoryId,
    onClearMoveDraftItems,
    refreshThoughtLists,
    selectedThoughtIds,
    setIsMoveMode,
    setMoveTargetCategoryId,
    setSelectedThoughtIds,
    setValidatedMoveTargetId,
    resetMoveTarget,
  ]);

  const handleAddVision = useCallback(() => {
    prompt("新建长期目标", "输入目标名称", async (text) => {
      if (!text || !text.trim()) return;

      const newPlan = await insertPlan(
        "goal",
        text.trim(),
        "",
        getTodayDate(),
        null,
        null,
        0,
        "pure",
        null,
        null,
        null,
      );
      await loadPlans();
      if (newPlan) {
        navigation.navigate("SchedulePlanDetail", {
          detailType: "goal",
          plan: newPlan,
        });
      }
    });
  }, [loadPlans, navigation]);

  const handleAddStandaloneProject = useCallback(() => {
    prompt("新建项目", "输入项目名称", async (text) => {
      if (text && text.trim()) {
        await addProject(null, text.trim(), null);
        loadPlans();
      }
    });
  }, [loadPlans]);

  const loadPileLinkedPlans = useCallback(async () => {
    if (currentPile?.id) {
      const linked = await getLinkedPlansForThought(currentPile.id);
      setPileLinkedPlans(linked || []);
    } else {
      setPileLinkedPlans([]);
    }
  }, [currentPile?.id]);

  useEffect(() => {
    loadPileLinkedPlans();
  }, [loadPileLinkedPlans]);

  const editBarPinLabel = useMemo(
    () => selectedItems.length > 0 && selectedItems.every((thought) => thought.is_pinned === 1),
    [selectedItems],
  );

  const handleThoughtsEditToggle = useCallback(() => {
    if (isSelectionMode) {
      setIsEditing(false);
      setIsSelectionMode(false);
      setSelectedThoughtIds(new Set());
      onClearMoveDraftItems?.();
      setIsMoveMode(false);
      resetMoveTarget();
      return;
    }

    setIsEditing((prev) => {
      const next = !prev;
      if (next) {
        setIsSelectionMode(true);
      } else {
        setIsSelectionMode(false);
        setSelectedThoughtIds(new Set());
        onClearMoveDraftItems?.();
      }
      return next;
    });
  }, [
    isSelectionMode,
    setIsEditing,
    setIsMoveMode,
    setIsSelectionMode,
    setSelectedThoughtIds,
    onClearMoveDraftItems,
    resetMoveTarget,
  ]);

  const handleOpenCurrentPileWhiteboard = useCallback(() => {
    if (!currentPile) return;
    openWhiteboard(navigation, { board: currentPile });
  }, [currentPile, navigation]);

  const handleRenameCurrentPile = useCallback(() => {
    if (!currentPile?.id) return;

    prompt(
      "重命名想法堆",
      "请输入新的想法堆标题",
      [
        { text: "取消", style: "cancel" },
        {
          text: "确定",
          onPress: async (text) => {
            const nextTitle = text?.trim();
            if (!nextTitle || nextTitle === currentPile.title) return;

            try {
              await updateThoughtTitle(currentPile.id, nextTitle);
              navigation.setParams({ pile: { ...currentPile, title: nextTitle } });
              await refreshThoughtLists();
            } catch (error) {
              console.error("[ThoughtsScreen] rename pile failed:", error);
              Alert.alert("重命名失败", "想法堆标题没有保存成功，请稍后重试。");
            }
          },
        },
      ],
      "plain-text",
      currentPile.title || "",
    );
  }, [currentPile, navigation, refreshThoughtLists]);

  const handleSubPillDeletePrompt = useCallback(
    (id, label) => {
      Alert.alert("确认删除", `删除子栏「${label}」？其中想法会移回上级或未分类。`, [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: () => handleSubCategoryDelete(id),
        },
      ]);
    },
    [handleSubCategoryDelete],
  );

  const handleSubPillAddPrompt = useCallback(
    (parentIdForAdd) => {
      prompt(
        "新增子栏",
        "请输入子栏名称：",
        [
          { text: "取消", style: "cancel" },
          {
            text: "确定",
            onPress: (name) => {
              if (name && name.trim()) {
                handleSubCategoryAdd(parentIdForAdd, name.trim());
              }
            },
          },
        ],
        "plain-text",
        "",
      );
    },
    [handleSubCategoryAdd],
  );

  const handleUnlinkPilePlan = useCallback(
    (plan) => {
      if (!currentPile?.id) return;
      Alert.alert("取消关联", `取消与「${plan.title}」的关联？`, [
        { text: "取消", style: "cancel" },
        {
          text: "确定",
          style: "destructive",
          onPress: async () => {
            await deleteLink(currentPile.id, String(plan.id), plan.type, "plant", "thought");
            loadPileLinkedPlans();
          },
        },
      ]);
    },
    [currentPile?.id, loadPileLinkedPlans],
  );

  return {
    pileLinkedPlans,
    showPilePlanPicker,
    setShowPilePlanPicker,
    handleCreatePile,
    handleAddThought,
    handleBatchDelete,
    handleBatchPin,
    handleMoveSelected,
    isMoveReady,
    selectedItemsForMoveDraft,
    selectionSourceKind,
    canCreatePileFromSelection,
    canMoveSelectionIntoPile,
    handleAddVision,
    handleAddStandaloneProject,
    editBarPinLabel,
    handleThoughtsEditToggle,
    handleOpenCurrentPileWhiteboard,
    handleRenameCurrentPile,
    handleSubPillDeletePrompt,
    handleSubPillAddPrompt,
    handleUnlinkPilePlan,
    loadPileLinkedPlans,
    refreshThoughtLists,
  };
}
