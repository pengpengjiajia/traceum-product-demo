/**
 * useThoughtCategories — 统一分类管理（categories 表）
 *
 * 架构：
 *   所有顶层标签（未分类 cat_thought_uncategorized、日记本 cat_thought_diary、自定义）
 *   全部存储在 categories 表 domain='thought'，走统一 CRUD。
 *   唯一区别：日记本 (cat_thought_diary) noDelete=true，不可删除。
 *             未分类 (cat_thought_uncategorized) 名称不可修改。
 */

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Alert } from "react-native";
import {
  getAllNodes,
  getAllCategories,
  THOUGHT_UNCATEGORIZED_ID,
  THOUGHT_DIARY_ID,
  insertCategory,
  insertSubCategory,
  migrateLooseThoughtsToCategory,
  migrateThoughtsBetweenCategories,
  updateCategoryTitle,
  deleteCategory,
  reorderCategories,
} from "@shared/database";
import { getCategoryDisplayLabel } from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { prompt } from "@shared/services/platformDialogs";

const collectLeafIds = (nodes) => {
  const ids = [];
  for (const node of nodes) {
    if (!node.children || node.children.length === 0) {
      ids.push(String(node.id));
    } else {
      ids.push(...collectLeafIds(node.children));
    }
  }
  return ids;
};

export default function useThoughtCategories({
  thoughts,
  isInsidePile,
  initialCategoryTab,
  onDataChanged,
  isMoveMode = false,
  setMoveTargetCategoryId,
}) {
  const { t } = useLanguage();
  const [activeDrawerTab, setActiveDrawerTab] = useState(
    initialCategoryTab || THOUGHT_UNCATEGORIZED_ID,
  );
  const [tabContentItems, setTabContentItems] = useState([]);

  const [customCategoryTree, setCustomCategoryTree] = useState([]);

  const loadCustomCategories = useCallback(async () => {
    const allCats = await getAllCategories("thought");
    const buildTree = (cats, parentId = null) =>
      cats
        .filter((category) =>
          parentId === null ? !category.parent_id : category.parent_id === parentId,
        )
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map((category) => ({
          ...category,
          noDelete:
            category.id === THOUGHT_DIARY_ID || category.id === THOUGHT_UNCATEGORIZED_ID,
          children: buildTree(cats, category.id),
        }));

    setCustomCategoryTree(buildTree(allCats));
  }, []);

  useEffect(() => {
    void loadCustomCategories();
  }, [loadCustomCategories]);

  const loadTabContent = useCallback(async (tabId) => {
    if (!tabId || tabId === "__default__") {
      setTabContentItems([]);
      return;
    }

    if (tabId === THOUGHT_UNCATEGORIZED_ID) {
      setTabContentItems([]);
      return;
    }

    const children = await getAllNodes(tabId);
    setTabContentItems(children);
  }, []);

  useEffect(() => {
    if (initialCategoryTab && initialCategoryTab !== "__default__") {
      void loadTabContent(initialCategoryTab);
    }
  }, [initialCategoryTab, loadTabContent]);

  const pillsData = useMemo(
    () =>
      customCategoryTree.map((category) => ({
        id: category.id,
        label: getCategoryDisplayLabel(category, t),
        noDelete: !!category.noDelete,
      })),
    [customCategoryTree, t],
  );

  const allLeafIds = useMemo(
    () => new Set(collectLeafIds(customCategoryTree)),
    [customCategoryTree],
  );

  const [selectionPath, setSelectionPath] = useState([THOUGHT_UNCATEGORIZED_ID]);

  const resolvedPath = useMemo(() => {
    if (selectionPath.length === 0) return [];

    let currentLevel = customCategoryTree;
    const result = [];

    for (const id of selectionPath) {
      const found = currentLevel.find((category) => String(category.id) === String(id));
      if (!found) break;
      result.push(found);
      currentLevel = found.children || [];
    }

    return result;
  }, [customCategoryTree, selectionPath]);

  useEffect(() => {
    if (resolvedPath.length < selectionPath.length) {
      setSelectionPath((prev) => prev.slice(0, resolvedPath.length));
    }
  }, [resolvedPath.length, selectionPath.length]);

  const subPillRows = useMemo(() => {
    if (selectionPath.length === 0) return [];

    const rows = [];
    const firstId = selectionPath[0];
    const topNode = customCategoryTree.find((category) => String(category.id) === String(firstId));
    const firstLevelChildren = topNode ? topNode.children || [] : [];

    if (firstLevelChildren.length > 0 || selectionPath.length === 1) {
      rows.push({
        level: 1,
        pills: firstLevelChildren.map((category) => ({
          id: category.id,
          label: getCategoryDisplayLabel(category, t),
        })),
        selectedId: selectionPath[1],
        parentIdForAdd: firstId,
        isAddLevel: selectionPath.length === 1,
      });
    }

    let currentLevel = firstLevelChildren;
    for (let i = 1; i < selectionPath.length; i += 1) {
      const parentNode = currentLevel.find(
        (category) => String(category.id) === String(selectionPath[i]),
      );
      if (!parentNode) break;

      const children = parentNode.children || [];
      if (children.length > 0) {
        rows.push({
          level: i + 1,
          pills: children.map((category) => ({
            id: category.id,
            label: getCategoryDisplayLabel(category, t),
          })),
          selectedId: selectionPath[i + 1],
          parentIdForAdd: parentNode.id,
          isAddLevel: i + 1 === selectionPath.length,
        });
      }
      currentLevel = children;
    }

    const deepestNode = resolvedPath[resolvedPath.length - 1];
    if (deepestNode && (!deepestNode.children || deepestNode.children.length === 0)) {
      const alreadyHasEmptyRow =
        rows.length > 0 && rows[rows.length - 1].pills.length === 0;
      if (!alreadyHasEmptyRow) {
        rows.push({
          level: selectionPath.length,
          pills: [],
          selectedId: undefined,
          parentIdForAdd: deepestNode.id,
          isAddLevel: true,
        });
      }
    }

    return rows;
  }, [selectionPath, customCategoryTree, resolvedPath, t]);

  const selectionPathRef = useRef(selectionPath);
  useEffect(() => {
    selectionPathRef.current = selectionPath;
  }, [selectionPath]);

  const handlePillPress = useCallback(
    (pillId) => {
      if (isMoveMode) {
        const normalizedId = String(pillId);
        setSelectionPath([normalizedId]);
        setActiveDrawerTab(pillId);
        void loadTabContent(pillId);
        setMoveTargetCategoryId?.(allLeafIds.has(normalizedId) ? pillId : null);
        return;
      }

      const prev = selectionPathRef.current;
      if (prev.length === 1 && String(prev[0]) === String(pillId)) {
        setSelectionPath([]);
        setActiveDrawerTab(null);
        void loadTabContent(null);
      } else {
        setSelectionPath([String(pillId)]);
        setActiveDrawerTab(pillId);
        void loadTabContent(pillId);
      }
    },
    [allLeafIds, isMoveMode, loadTabContent, setMoveTargetCategoryId],
  );

  const handleSubPillPress = useCallback(
    (level, categoryId) => {
      if (isMoveMode) {
        const normalizedId = String(categoryId);
        const nextPath = selectionPathRef.current.slice(0, level);
        nextPath.push(normalizedId);
        setSelectionPath(nextPath);
        setActiveDrawerTab(categoryId);
        void loadTabContent(categoryId);
        setMoveTargetCategoryId?.(allLeafIds.has(normalizedId) ? categoryId : null);
        return;
      }

      const prev = selectionPathRef.current;
      const nextPath =
        prev.length > level && String(prev[level]) === String(categoryId)
          ? prev.slice(0, level)
          : [...prev.slice(0, level), String(categoryId)];
      const nextActiveId = nextPath.length > 0 ? nextPath[nextPath.length - 1] : null;

      setSelectionPath(nextPath);
      setActiveDrawerTab(nextActiveId);
      void loadTabContent(nextActiveId);
    },
    [allLeafIds, isMoveMode, loadTabContent, setMoveTargetCategoryId],
  );

  const customTreeRef = useRef(customCategoryTree);
  useEffect(() => {
    customTreeRef.current = customCategoryTree;
  }, [customCategoryTree]);

  const handlePillAdd = useCallback(() => {
    prompt(
      t("thoughts.categories.addTitle", "新增分类"),
      t("thoughts.categories.addMessage", "请输入分类名称："),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.confirm", "确定"),
          onPress: async (name) => {
            if (name && name.trim()) {
              await insertCategory(name.trim(), "single", "thought");
              await loadCustomCategories();
            }
          },
        },
      ],
      "plain-text",
      "",
    );
  }, [loadCustomCategories, t]);

  const handleSubCategoryAdd = useCallback(
    async (parentId, customTitle) => {
      const fallbackTitle = t("thoughts.categories.newSubColumnFallback", "新子栏");
      const { id: newId } = await insertSubCategory(parentId, customTitle || fallbackTitle, "");
      const categories = await getAllCategories("thought");
      const subCategories = categories
        .filter((category) => category.parent_id === parentId)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
      const targetId = subCategories.length > 0 ? subCategories[0].id : newId;

      if (parentId === THOUGHT_UNCATEGORIZED_ID) {
        await migrateLooseThoughtsToCategory(targetId);
      } else {
        await migrateThoughtsBetweenCategories(parentId, targetId);
      }

      await loadCustomCategories();
      onDataChanged?.();
    },
    [loadCustomCategories, onDataChanged, t],
  );

  const handlePillDelete = useCallback(
    (id) => {
      const category = customTreeRef.current.find((entry) => String(entry.id) === String(id));
      if (!category || category.noDelete) return;

      Alert.alert(
        t("thoughts.categories.confirmDeleteTitle", "确认删除"),
        t(
          "thoughts.categories.deleteMessage",
          "删除「{{name}}」分类及其所有子分类？其中想法会移回上级或未分类。",
          { name: category.title },
        ),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("common.delete", "删除"),
            style: "destructive",
            onPress: async () => {
              await deleteCategory(id);
              await loadCustomCategories();
              setSelectionPath((prev) => (prev[0] === String(id) ? [] : prev));
              setActiveDrawerTab((prev) => (String(prev) === String(id) ? null : prev));
            },
          },
        ],
      );
    },
    [loadCustomCategories, t],
  );

  const handlePillRename = useCallback(
    async (id, newTitle) => {
      if (id === THOUGHT_UNCATEGORIZED_ID) return;
      await updateCategoryTitle(id, newTitle);
      await loadCustomCategories();
    },
    [loadCustomCategories],
  );

  const handlePillReorder = useCallback(
    async (orderedIds) => {
      await reorderCategories(orderedIds);
      await loadCustomCategories();
    },
    [loadCustomCategories],
  );

  const handleSubCategoryDelete = useCallback(
    async (subId) => {
      await deleteCategory(subId);
      await loadCustomCategories();
    },
    [loadCustomCategories],
  );

  const handleSubCategoryReorder = useCallback(
    async (orderedIds) => {
      await reorderCategories(orderedIds);
      await loadCustomCategories();
    },
    [loadCustomCategories],
  );

  const isLeafTabSelected = useMemo(() => {
    if (isInsidePile) return true;
    if (!activeDrawerTab) return false;

    const checkLeaf = (nodes) => {
      for (const node of nodes) {
        if (String(node.id) === String(activeDrawerTab)) {
          return !node.children || node.children.length === 0;
        }
        const found = checkLeaf(node.children || []);
        if (found !== null) return found;
      }
      return null;
    };

    return checkLeaf(customCategoryTree) === true;
  }, [isInsidePile, activeDrawerTab, customCategoryTree]);

  const displayItems = useMemo(() => {
    if (isInsidePile) return thoughts;
    if (!activeDrawerTab) return [];

    if (activeDrawerTab === THOUGHT_UNCATEGORIZED_ID) {
      const uncategorizedNode = customCategoryTree.find(
        (category) => category.id === THOUGHT_UNCATEGORIZED_ID,
      );
      if (uncategorizedNode?.children?.length > 0) return [];

      return thoughts.filter(
        (thought) =>
          thought.type !== "board" &&
          thought.type !== "moment" &&
          (thought.parent_id === THOUGHT_UNCATEGORIZED_ID ||
            thought.parent_id === null ||
            thought.parent_id === "" ||
            thought.parent_id === undefined),
      );
    }

    const checkLeaf = (nodes) => {
      for (const node of nodes) {
        if (String(node.id) === String(activeDrawerTab)) {
          return !node.children?.length;
        }
        const found = checkLeaf(node.children || []);
        if (found !== null) return found;
      }
      return null;
    };

    if (checkLeaf(customCategoryTree) === false) return [];
    return tabContentItems.filter((item) => item.type !== "board");
  }, [isInsidePile, thoughts, activeDrawerTab, tabContentItems, customCategoryTree]);

  return {
    activeDrawerTab,
    setActiveDrawerTab,
    pillsData,
    displayItems,
    isLeafTabSelected,
    loadTabContent,
    handlePillPress,
    handlePillAdd,
    handlePillDelete,
    handlePillRename,
    handlePillReorder,
    selectionPath,
    subPillRows,
    handleSubPillPress,
    handleSubCategoryAdd,
    handleSubCategoryDelete,
    handleSubCategoryReorder,
    loadCustomCategories,
    loadDiarySubPiles: loadCustomCategories,
  };
}
