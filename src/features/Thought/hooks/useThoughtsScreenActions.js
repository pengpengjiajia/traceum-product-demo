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
  setIsSelectionMode,
  setIsEditing,
  loadThoughts,
  loadPlans,
  setSelectedPlan,
  setIsVisionDetailVisible,
  handleSubCategoryDelete,
  handleSubCategoryAdd,
}) {
  const [pileLinkedPlans, setPileLinkedPlans] = useState([]);
  const [showPilePlanPicker, setShowPilePlanPicker] = useState(false);

  const handleCreatePile = useCallback(() => {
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
            const pileId = await createThoughtPile(validName);
            const idsToMove = Array.from(selectedThoughtIds);
            await updateThoughtsParent(idsToMove, pileId);
            setSelectedThoughtIds(new Set());
            loadThoughts();
            Alert.alert("已创建", `成功归档 ${idsToMove.length} 个想法到 "${validName}"`);
          },
        },
      ],
      "plain-text",
    );
  }, [selectedThoughtIds, setSelectedThoughtIds, loadThoughts]);

  const handleAddThought = useCallback(() => {
    const isSystemTab = !activeDrawerTab || activeDrawerTab === THOUGHT_UNCATEGORIZED_ID;
    const isBuiltinPile = currentPile;
    const parentId = isSystemTab
      ? THOUGHT_UNCATEGORIZED_ID
      : isBuiltinPile
        ? currentPile.id
        : activeDrawerTab;

    navigation.navigate("BioDetail", {
      bioItem: null,
      onSave: null,
      onDelete: null,
      defaultParentId: parentId,
    });
  }, [activeDrawerTab, currentPile, navigation]);

  const handleBatchDelete = useCallback(() => {
    Alert.alert("确认删除", `将删除选中的 ${selectedThoughtIds.size} 项，无法恢复`, [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          for (const id of Array.from(selectedThoughtIds)) {
            const item = thoughts.find((thought) => thought.id === id);
            if (!item) continue;
            if (item.type === "diary") {
              await deleteDiary(id);
            } else {
              await deleteThought(id);
            }
          }
          setSelectedThoughtIds(new Set());
          loadThoughts();
        },
      },
    ]);
  }, [selectedThoughtIds, thoughts, setSelectedThoughtIds, loadThoughts]);

  const handleBatchPin = useCallback(
    async (isPinned) => {
      try {
        const idsToPin = [];
        let hasDiary = false;
        for (const id of Array.from(selectedThoughtIds)) {
          const item = thoughts.find((thought) => thought.id === id);
          if (item?.type === "diary") {
            hasDiary = true;
          } else if (item) {
            idsToPin.push(id);
          }
        }

        if (idsToPin.length > 0) {
          await toggleThoughtPin(idsToPin, isPinned);
        }

        setSelectedThoughtIds(new Set());
        loadThoughts();

        if (hasDiary) {
          Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
        }
      } catch (e) {
        console.error("Pin failed:", e);
        Alert.alert("操作失败", "出了点小问题，再试一次？");
      }
    },
    [selectedThoughtIds, thoughts, setSelectedThoughtIds, loadThoughts],
  );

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

  const editBarPinLabel = useMemo(() => {
    const selectedItems = Array.from(selectedThoughtIds)
      .map((id) => thoughts.find((thought) => thought.id === id))
      .filter(Boolean);
    return selectedItems.length > 0 && selectedItems.every((thought) => thought.is_pinned === 1);
  }, [selectedThoughtIds, thoughts]);

  const handleThoughtsEditToggle = useCallback(() => {
    if (isSelectionMode) {
      setIsEditing(false);
      setIsSelectionMode(false);
      setSelectedThoughtIds(new Set());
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
  }, [isSelectionMode, setIsEditing, setIsSelectionMode, setSelectedThoughtIds]);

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
      Alert.alert("确认删除", `删除子栏「${label}」及其所有内容？此操作不可恢复。`, [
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
            await deleteLink(currentPile.id, String(plan.id), plan.type);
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
    handleAddVision,
    handleAddStandaloneProject,
    editBarPinLabel,
    handleThoughtsEditToggle,
    handleOpenCurrentPileWhiteboard,
    handleSubPillDeletePrompt,
    handleSubPillAddPrompt,
    handleUnlinkPilePlan,
    loadPileLinkedPlans,
  };
}
