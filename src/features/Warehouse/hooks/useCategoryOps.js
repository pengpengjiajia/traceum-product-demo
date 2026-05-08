import { useState, useCallback } from "react";
import { Alert } from "react-native";
import {
    updateCategoryTitle,
    insertCategory,
    insertSubCategory,
    insertItem,
    updateItem,
    deleteItem,
    deleteItems,
    createStack,
    deleteCategory,
    moveItem,
    reorderCategories,
    migrateItemsBetweenCategories,
} from "@shared/database";
import { useLanguage } from "@shared/i18n/LanguageContext";

/**
 * useCategoryOps
 * 封装主页的分类和实体 CRUD 操作。
 */
export function useCategoryOps({ categories, loadData, navigation }) {
    const { t } = useLanguage();
    // Modal & Menu states
    const [isStackModalVisible, setStackModalVisible] = useState(false);
    const [currentCategoryForStack, setCurrentCategoryForStack] = useState(null);
    const [selectedItemsForStack, setSelectedItemsForStack] = useState([]);
    const [menuState, setMenuState] = useState({
        visible: false, categoryId: null, y: 0,
    });
    const [isMoveModalVisible, setMoveModalVisible] = useState(false);
    const [itemToMove, setItemToMove] = useState(null);

    // Category CRUD
    const handleUpdateCategoryTitle = useCallback(
        async (catId, newTitle) => {
            await updateCategoryTitle(catId, newTitle);
            loadData();
        },
        [loadData],
    );

    const handleAddCategoryPress = () => {
        handleAddCategory("single");
    };

    const handleAddCategory = async (type) => {
        await insertCategory("新分类", type);
        await loadData();
    };

    const handleAddSubColumn = useCallback(async (parentId, customTitle) => {
        const { id: newId, nextOrder } = await insertSubCategory(parentId, customTitle || "新子栏", "描述");
        // 首个子标题：自动将父级实体迁移到新子标题（与想法页首个子标题逻辑对称）
        if (nextOrder === 0) {
            await migrateItemsBetweenCategories(parentId, newId);
        }
        await loadData();
    }, [loadData]);

    // Item CRUD
    const handleSaveItem = useCallback(async (categoryId, itemToSave) => {
        // 防御：不允许创建无标题的实体
        if (!itemToSave.title || !itemToSave.title.trim()) return null;
        const itemWithId = { ...itemToSave };
        if (!itemWithId.id) {
            itemWithId.id = Date.now().toString();
            await insertItem(categoryId, itemWithId);
        } else {
            await updateItem(itemWithId);
        }
        await loadData();
        return itemWithId.id;
    }, [loadData]);

    const handleSaveStack = useCallback(async (categoryId, updatedStack, deletedChildIds = []) => {
        await updateItem(updatedStack);
        if (deletedChildIds && deletedChildIds.length > 0) {
            // ★ 批量删除：一个事务内完成所有删除，避免多个嵌套事务
            await deleteItems(deletedChildIds);
        }
        await loadData();
    }, [loadData]);

    const handleDeleteItem = useCallback(async (categoryId, itemId) => {
        await deleteItem(itemId);
        await loadData();
    }, [loadData]);

    const handleDeleteCategory = useCallback(async (categoryId) => {
        await deleteCategory(categoryId);
        await loadData();
    }, [loadData]);

    const handleMoveItem = useCallback(async (itemId, targetCategoryId) => {
        await moveItem(itemId, targetCategoryId);
        await loadData();
    }, [loadData]);

    // Stack
    const getAllItems = () => {
        let all = [];
        const traverse = (cats) => {
            cats.forEach((c) => {
                if (c.items) all = [...all, ...c.items.filter((i) => !i.isStack)];
                if (c.children) traverse(c.children);
            });
        };
        traverse(categories);
        return all;
    };

    const toggleItemSelection = (itemId) => {
        if (selectedItemsForStack.includes(itemId)) {
            setSelectedItemsForStack((prev) => prev.filter((id) => id !== itemId));
        } else {
            setSelectedItemsForStack((prev) => [...prev, itemId]);
        }
    };

    const handleCreateStack = async () => {
        if (selectedItemsForStack.length < 1)
            return Alert.alert(
                t("common.notice", "提示"),
                t("warehouse.detail.selectAtLeastOneEntity", "请至少选择一个实体"),
            );
        const newStack = {
            id: `stack_${Date.now()}`, title: t("warehouse.detail.newCardStack", "新卡片堆"), isStack: true, biography: [],
        };
        await createStack(currentCategoryForStack, newStack, selectedItemsForStack);
        await loadData();
        setStackModalVisible(false);
        setSelectedItemsForStack([]);
        setCurrentCategoryForStack(null);
    };

    const openStackModal = useCallback((categoryId) => {
        setCurrentCategoryForStack(categoryId);
        setStackModalVisible(true);
    }, []);

    const handleSubCategoryReorder = useCallback(async (orderedIds) => {
        await reorderCategories(orderedIds);
        await loadData();
    }, [loadData]);

    const handleSubCategoryDelete = useCallback(async (subId) => {
        await deleteCategory(subId);
        await loadData();
    }, [loadData]);

    const handleSubCategoryRename = useCallback(async (subId, newTitle) => {
        await updateCategoryTitle(subId, newTitle);
        await loadData();
    }, [loadData]);

    const handleSubCategoryAdd = useCallback(async (parentId, customTitle) => {
        await handleAddSubColumn(parentId, customTitle);
    }, [handleAddSubColumn]);

    // Menu actions
    const handleMenuAction = (action) => {
        const categoryId = menuState.categoryId;
        setMenuState((prev) => ({ ...prev, visible: false }));
        if (action === "stack") {
            setTimeout(() => openStackModal(categoryId), 50);
        } else if (action === "delete") {
            setTimeout(() => {
                Alert.alert(t("warehouse.detail.confirmDeleteTitle", "确认删除"), t("warehouse.detail.deleteColumnConfirmMessage", "删除该栏及其子栏后，下面的实体会进入回收站。"), [
                    { text: t("common.cancel", "取消"), style: "cancel" },
                    { text: t("warehouse.detail.confirmDelete", "确定删除"), style: "destructive", onPress: () => handleDeleteCategory(categoryId) },
                ]);
            }, 200);
        } else if (action === "addSubColumn") {
            handleAddSubColumn(categoryId);
        }
    };

    return {
        // Modal/Menu states
        isStackModalVisible, setStackModalVisible,
        selectedItemsForStack,
        menuState, setMenuState,
        isMoveModalVisible, setMoveModalVisible,
        itemToMove, setItemToMove,
        // CRUD handlers
        handleUpdateCategoryTitle,
        handleAddCategoryPress, handleAddSubColumn,
        handleSaveItem, handleSaveStack,
        handleDeleteItem, handleDeleteCategory,
        handleMoveItem,
        // Stack
        getAllItems, toggleItemSelection, handleCreateStack,
        // Sub-category editing
        handleSubCategoryReorder, handleSubCategoryDelete,
        handleSubCategoryRename, handleSubCategoryAdd,
        handleMenuAction,
    };
}
