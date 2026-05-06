import { useCallback, useMemo } from "react";
import { Alert } from "react-native";

import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import {
  getItem,
  getOrCreateCategoryBoard,
  getOrCreateNode,
  getOrCreateUncategorizedBoard,
  getPlanById,
  getStageById,
  getThought,
  searchNodes,
} from "@shared/database";
import { getMentionToolbarContent } from "./useMentionBridge";

const normalizeTitle = (value) => String(value || "").trim().toLowerCase();

const navigateToNode = async ({ navigation, node, targetTitle }) => {
  if (node.type === "thought") {
    const fullThought = await getThought(node.id);
    const bioItem = fullThought
      ? { ...fullThought, type: fullThought.type || "thought" }
      : { id: node.id, title: node.title, type: "thought" };

    if (typeof navigation?.push === "function") {
      navigation.push("BioDetail", { bioItem, onSave: null, onDelete: null });
    } else {
      navigation?.navigate?.("BioDetail", { bioItem, onSave: null, onDelete: null });
    }
    return true;
  }

  if (node.type === "item") {
    const fullItem = await getItem(node.id);
    if (fullItem) {
      navigation?.navigate?.("AddItem", { item: fullItem });
      return true;
    }
    Alert.alert("提示", `找不到实体 "${targetTitle}" 的数据`);
    return false;
  }

  if (node.type === "plan") {
    const planRow = await getPlanById(node.id);
    if (planRow) {
      navigation?.navigate?.("Main", {
        screen: "Schedule",
        params: { openPlan: planRow, openType: planRow.type },
      });
      return true;
    }
    Alert.alert("提示", `找不到规划 "${targetTitle}" 的数据`);
    return false;
  }

  if (node.type === "stage") {
    const stageRow = await getStageById(node.id);
    const parentPlan = stageRow?.plan_id ? await getPlanById(stageRow.plan_id) : null;
    if (parentPlan) {
      navigation?.navigate?.("Main", {
        screen: "Schedule",
        params: { openPlan: parentPlan, openType: parentPlan.type },
      });
      return true;
    }
    Alert.alert("提示", `找不到阶段 "${targetTitle}" 所属规划`);
    return false;
  }

  if (node.type === "category") {
    const isUncategorized =
      node.id === "__all__" || node.id === "__uncategorized__";
    const board = isUncategorized
      ? await getOrCreateUncategorizedBoard()
      : await getOrCreateCategoryBoard(node.id, node.title);

    if (board) {
      openWhiteboard(navigation, {
        board,
        categoryId: isUncategorized ? "__uncategorized__" : node.id,
      });
      return true;
    }

    Alert.alert("提示", `找不到分类 "${targetTitle}" 的白板`);
    return false;
  }

  return false;
};

export default function useMentionActions({
  mentionState,
  setMentionState,
  methodsRef,
  navigation,
  onBeforeNavigate,
}) {
  const toolbarContent = useMemo(
    () => getMentionToolbarContent(mentionState),
    [mentionState],
  );

  const clearMentionState = useCallback(() => {
    setMentionState?.(null);
  }, [setMentionState]);

  const handleSelectSuggestion = useCallback(
    (item) => {
      clearMentionState();
      methodsRef?.current?.selectNode?.(item);
      methodsRef?.current?.focus?.();
    },
    [clearMentionState, methodsRef],
  );

  const handleCreateNewThought = useCallback(async () => {
    const query = mentionState?.query;
    if (!query) return;

    clearMentionState();
    try {
      const newNode = await getOrCreateNode(query, "thought");
      if (newNode) {
        methodsRef?.current?.selectNode?.(newNode);
        methodsRef?.current?.focus?.();
      }
    } catch (error) {
      console.error("[useMentionActions] handleCreateNewThought failed:", error);
      Alert.alert("创建失败", "新想法创建失败，请稍后重试。");
    }
  }, [clearMentionState, mentionState?.query, methodsRef]);

  const handleCreateNewEntity = useCallback(async () => {
    const query = mentionState?.query;
    if (!query) return;

    clearMentionState();
    try {
      const newNode = await getOrCreateNode(query, "item");
      if (newNode) {
        methodsRef?.current?.selectNode?.(newNode);
        methodsRef?.current?.focus?.();
      }
    } catch (error) {
      console.error("[useMentionActions] handleCreateNewEntity failed:", error);
      Alert.alert("创建失败", "新实体创建失败，请稍后重试。");
    }
  }, [clearMentionState, mentionState?.query, methodsRef]);

  const handleJumpToEntity = useCallback(
    async (target) => {
      const targetTitle = typeof target === "string" ? target : target?.title;
      const normalizedTitle = normalizeTitle(targetTitle);
      if (!normalizedTitle) return;

      try {
        const exactMatchFromNode =
          target && typeof target === "object" && target.id && target.type
            ? target
            : null;
        const results = exactMatchFromNode ? [] : await searchNodes(targetTitle);
        const exactMatch =
          exactMatchFromNode ||
          (Array.isArray(results)
            ? results.find((item) => normalizeTitle(item?.title) === normalizedTitle)
            : null);

        if (!exactMatch) {
          Alert.alert("未找到", `没有找到名为"${targetTitle}"的内容`);
          return;
        }

        const shouldContinue = await onBeforeNavigate?.();
        if (shouldContinue === false) return;

        const didNavigate = await navigateToNode({
          navigation,
          node: exactMatch,
          targetTitle,
        });
        if (didNavigate) {
          clearMentionState();
        }
      } catch (error) {
        console.error("[useMentionActions] handleJumpToEntity failed:", error);
        Alert.alert("跳转失败", `无法打开 "${targetTitle}"，请稍后重试。`);
      }
    },
    [clearMentionState, navigation, onBeforeNavigate],
  );

  return {
    toolbarContent,
    handleSelectSuggestion,
    handleCreateNewThought,
    handleCreateNewEntity,
    handleJumpToEntity,
  };
}
