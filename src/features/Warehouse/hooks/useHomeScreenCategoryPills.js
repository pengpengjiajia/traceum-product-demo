import { useCallback, useEffect, useMemo, useRef } from "react";
import { Alert } from "react-native";
import {
  getOrCreateCategoryBoard,
  getOrCreateUncategorizedBoard,
  WAREHOUSE_UNCATEGORIZED_ID,
} from "@shared/database";
import { getCategoryDisplayLabel } from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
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

const buildSelectionPath = (previousPath, level, pillId) => {
  const nextPath = previousPath.slice(0, level);
  nextPath.push(String(pillId));
  return nextPath;
};

export default function useHomeScreenCategoryPills({
  homeData,
  ops,
  navigation,
  isEditing,
  isMoveMode,
  setMoveTargetCatId,
}) {
  const { t } = useLanguage();
  const categoriesRef = useRef(homeData.categories);
  const opsRef = useRef(ops);

  useEffect(() => {
    categoriesRef.current = homeData.categories;
  }, [homeData.categories]);

  useEffect(() => {
    opsRef.current = ops;
  }, [ops]);

  const pillsData = useMemo(
    () =>
      homeData.categories.map((category) => ({
        id: category.id,
        label: getCategoryDisplayLabel(category, t),
        color_type: category.color_type,
      })),
    [homeData.categories, t],
  );

  const allLeafIds = useMemo(
    () => new Set(collectLeafIds(homeData.categories)),
    [homeData.categories],
  );

  const activePillId = useMemo(
    () => (homeData.selectionPath.length > 0 ? homeData.selectionPath[0] : null),
    [homeData.selectionPath],
  );

  const handlePillPress = useCallback(
    async (id) => {
      if (isMoveMode) {
        if (allLeafIds.has(String(id))) {
          setMoveTargetCatId(id);
          homeData.selectAtLevel(0, id);
        } else {
          setMoveTargetCatId(null);
          homeData.selectAtLevel(0, id);
        }
        return;
      }

      if (id === activePillId) {
        if (isEditing) {
          if (id !== WAREHOUSE_UNCATEGORIZED_ID) {
            homeData.setSelectionPath([]);
          }
        } else if (id === WAREHOUSE_UNCATEGORIZED_ID) {
          const board = await getOrCreateUncategorizedBoard();
          if (board) {
            openWhiteboard(navigation, { board, categoryId: "__uncategorized__" });
          }
        } else {
          const category = homeData.categories.find((entry) => String(entry.id) === String(id));
          if (category) {
            const board = await getOrCreateCategoryBoard(category.id, category.title);
            if (board) {
              openWhiteboard(navigation, { board, categoryId: category.id });
            }
          }
        }
        return;
      }

      homeData.selectAtLevel(0, id);
    },
    [
      activePillId,
      allLeafIds,
      homeData,
      isEditing,
      isMoveMode,
      navigation,
      setMoveTargetCatId,
    ],
  );

  const handlePillReorder = useCallback((orderedIds) => {
    const realIds = orderedIds.filter((id) => id !== WAREHOUSE_UNCATEGORIZED_ID);
    return opsRef.current.handleSubCategoryReorder(realIds);
  }, []);

  const handlePillDelete = useCallback((id) => {
    if (id === WAREHOUSE_UNCATEGORIZED_ID) {
      return;
    }
    const category = categoriesRef.current.find((entry) => entry.id === id);
    if (category) {
      opsRef.current.handleDeleteCategory(category.id);
    }
  }, []);

  const handlePillAdd = useCallback(() => {
    opsRef.current.handleAddCategoryPress();
  }, []);

  const handlePillRename = useCallback((id, newTitle) => {
    if (id === WAREHOUSE_UNCATEGORIZED_ID) {
      return;
    }
    opsRef.current.handleUpdateCategoryTitle(id, newTitle);
  }, []);

  const handleSubPillPress = useCallback(
    (level, pillId) => {
      if (isMoveMode) {
        if (allLeafIds.has(String(pillId))) {
          setMoveTargetCatId(pillId);
          homeData.setSelectionPath((previousPath) =>
            buildSelectionPath(previousPath, level, pillId),
          );
        } else {
          setMoveTargetCatId(null);
          homeData.setSelectionPath((previousPath) =>
            buildSelectionPath(previousPath, level, pillId),
          );
        }
        return;
      }

      homeData.setSelectionPath((previousPath) => {
        if (previousPath.length > level && String(previousPath[level]) === String(pillId)) {
          return previousPath.slice(0, level);
        }
        return buildSelectionPath(previousPath, level, pillId);
      });
    },
    [allLeafIds, homeData, isMoveMode, setMoveTargetCatId],
  );

  const handleSubPillDelete = useCallback((pillId, pillTitle) => {
    Alert.alert(t("warehouse.detail.confirmDeleteTitle", "确认删除"), t("warehouse.detail.deleteSubColumnMessage", "删除子栏「{{name}}」及其子栏？其中实体会进入回收站。", { name: pillTitle }), [
      { text: t("common.cancel", "取消"), style: "cancel" },
      {
        text: t("common.delete", "删除"),
        style: "destructive",
        onPress: () => opsRef.current.handleSubCategoryDelete(pillId),
      },
    ]);
  }, [t]);

  const handleSubPillAdd = useCallback((parentId) => {
    prompt(
      t("warehouse.detail.addSubColumnTitle", "新增子栏"),
      t("warehouse.detail.addSubColumnMessage", "请输入子栏名称："),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.confirm", "确定"),
          onPress: async (name) => {
            if (name && name.trim()) {
              opsRef.current.handleSubCategoryAdd(parentId, name.trim());
            }
          },
        },
      ],
      "plain-text",
      "",
    );
  }, [t]);

  const subPillRows = useMemo(() => {
    const rows = [];
    if (homeData.selectionPath.length === 0) {
      return rows;
    }

    for (let level = 1; level < homeData.pillRows.length; level += 1) {
      const pillsAtLevel = homeData.pillRows[level];
      rows.push({
        level,
        pills: pillsAtLevel.map((category) => ({
          id: category.id,
          label: getCategoryDisplayLabel(category, t),
          color_type: category.color_type,
        })),
        selectedId: homeData.selectionPath[level],
        parentIdForAdd: homeData.selectionPath[level - 1],
        isAddLevel: level === homeData.selectionPath.length,
      });
    }

    const deepestLevel = homeData.pillRows.length;
    if (deepestLevel === homeData.selectionPath.length) {
      rows.push({
        level: deepestLevel,
        pills: [],
        selectedId: undefined,
        parentIdForAdd: homeData.selectionPath[homeData.selectionPath.length - 1],
        isAddLevel: true,
      });
    }

    return rows;
  }, [homeData.pillRows, homeData.selectionPath, t]);

  const handleSubPillReorder = useCallback((orderedIds) => {
    opsRef.current.handleSubCategoryReorder(orderedIds);
  }, []);

  const handleFabPress = useCallback(() => {
    const selected = homeData.selectedCategory;
    if (!selected) {
      return;
    }

    const targetCategoryId =
      selected.id === WAREHOUSE_UNCATEGORIZED_ID ? WAREHOUSE_UNCATEGORIZED_ID : selected.id;

    navigation.navigate("AddItem", {
      categoryId: targetCategoryId,
      categoryTitle: selected.title,
      onSave: (newItem) => opsRef.current.handleSaveItem(targetCategoryId, newItem),
    });
  }, [homeData.selectedCategory, navigation]);

  return {
    pillsData,
    allLeafIds,
    activePillId,
    handlePillPress,
    handlePillReorder,
    handlePillDelete,
    handlePillAdd,
    handlePillRename,
    handleSubPillPress,
    handleSubPillDelete,
    handleSubPillAdd,
    subPillRows,
    handleSubPillReorder,
    handleFabPress,
  };
}
