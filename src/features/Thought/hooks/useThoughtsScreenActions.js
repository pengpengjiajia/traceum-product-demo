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
  updateThoughtsParent,
  THOUGHT_UNCATEGORIZED_ID,
} from "@shared/database";
import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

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
  setSelectedPlan,
  setIsVisionDetailVisible,
  handleSaveFromDetail,
  handleDeleteFromDetail,
  handleSubCategoryDelete,
  handleSubCategoryAdd,
}) {
  const [pileLinkedPlans, setPileLinkedPlans] = useState([]);
  const [showPilePlanPicker, setShowPilePlanPicker] = useState(false);

  const operationItems = displayItems || thoughts;

  const selectedItems = useMemo(
    () =>
      Array.from(selectedThoughtIds)
        .map((id) => operationItems.find((thought) => thought.id === id))
        .filter(Boolean),
    [operationItems, selectedThoughtIds],
  );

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
    if (currentPile || !isLeafTabSelected || !activeDrawerTab) {
      return null;
    }
    return String(activeDrawerTab);
  }, [activeDrawerTab, currentPile, isLeafTabSelected]);

  const {
    isMoveReady,
    beginMoveMode,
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
    prompt(
      "新建想法文件夹",
      "请输入想法文件夹名称",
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
          await refreshThoughtLists();
        },
      },
    ]);
  }, [refreshThoughtLists, selectedItems, selectedThoughtIds.size, setSelectedThoughtIds]);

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
        await refreshThoughtLists();

        if (hasDiary) {
          Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
        }
      } catch (e) {
        console.error("Pin failed:", e);
        Alert.alert("操作失败", "出了点小问题，再试一次？");
      }
    },
    [refreshThoughtLists, selectedItems, setSelectedThoughtIds],
  );

  const handleMoveSelected = useCallback(async () => {
    if (selectedThoughtIds.size === 0) {
      return;
    }

    if (!isMoveMode) {
      beginMoveMode();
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
    refreshThoughtLists,
    selectedThoughtIds,
    setIsMoveMode,
    setSelectedThoughtIds,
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
        setSelectedPlan(newPlan);
        setIsVisionDetailVisible(true);
      }
    });
  }, [loadPlans, setSelectedPlan, setIsVisionDetailVisible]);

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
      }
      return next;
    });
  }, [
    isSelectionMode,
    setIsEditing,
    setIsMoveMode,
    setIsSelectionMode,
    setSelectedThoughtIds,
    resetMoveTarget,
  ]);

  const handleOpenCurrentPileWhiteboard = useCallback(() => {
    if (!currentPile) return;
    navigation.navigate({
      name: "Whiteboard",
      params: { board: currentPile },
      key: `wb_${currentPile.id}`,
    });
  }, [currentPile, navigation]);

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
    handleAddVision,
    handleAddStandaloneProject,
    editBarPinLabel,
    handleThoughtsEditToggle,
    handleOpenCurrentPileWhiteboard,
    handleSubPillDeletePrompt,
    handleSubPillAddPrompt,
    handleUnlinkPilePlan,
    loadPileLinkedPlans,
    refreshThoughtLists,
  };
}
