import { useState, useCallback, useEffect } from "react";
import { Alert, ActionSheetIOS, Platform } from "react-native";
import {
    updateCategoryTitle,
    insertCategory,
    insertSubCategory,
    insertItem,
    updateItem,
    deleteItem,
    createStack,
    deleteCategory,
    moveItem,
    reorderCategories,
    updateCategoryDetails,
    syncMentionLinks,
} from "@shared/database";

/**
 * useCategoryOps
 * 封装主页的分类和实体 CRUD 操作。
 */
export function useCategoryOps({ categories, loadData, navigation }) {
    // Modal & Menu states
    const [isStackModalVisible, setStackModalVisible] = useState(false);
    const [currentCategoryForStack, setCurrentCategoryForStack] = useState(null);
    const [selectedItemsForStack, setSelectedItemsForStack] = useState([]);
    const [menuState, setMenuState] = useState({
        visible: false, categoryId: null, y: 0,
    });
    const [collapsedCategories, setCollapsedCategories] = useState(new Set());
    const [focusedCategoryId, setFocusedCategoryId] = useState(null);
    const [managerCategory, setManagerCategory] = useState(null);
    const [isMoveModalVisible, setMoveModalVisible] = useState(false);
    const [itemToMove, setItemToMove] = useState(null);

    // Keep managerCategory in sync with categories after data reloads
    useEffect(() => {
        if (managerCategory) {
            const findCat = (cats) => {
                for (const c of cats) {
                    if (c.id === managerCategory.id) return c;
                    if (c.children) {
                        const found = findCat(c.children);
                        if (found) return found;
                    }
                }
                return null;
            };
            const updated = findCat(categories);
            if (updated) setManagerCategory(updated);
        }
    }, [categories]);

    // Category CRUD
    const handleUpdateCategoryTitle = useCallback(
        async (catId, newTitle) => {
            await updateCategoryTitle(catId, newTitle);
            loadData();
        },
        [loadData],
    );

    const handleUpdateSubCategory = useCallback(
        async (subId, title, subtitle) => {
            let currentSub = null;
            const findSub = (cats) => {
                for (const cat of cats) {
                    if (cat.id === subId) return cat;
                    if (cat.children) {
                        const found = findSub(cat.children);
                        if (found) return found;
                    }
                }
                return null;
            };
            for (const cat of categories) {
                if (cat.children) {
                    const found = findSub(cat.children);
                    if (found) { currentSub = found; break; }
                }
            }
            if (currentSub) {
                const finalTitle = title !== null ? title : currentSub.title;
                const finalSubtitle = subtitle !== null ? subtitle : currentSub.subtitle;
                await updateCategoryTitle(subId, finalTitle, finalSubtitle);
                loadData();
            }
        },
        [categories, loadData],
    );

    const handleAddCategoryPress = () => {
        handleAddCategory("single");
    };

    const handleAddCategory = async (type) => {
        await insertCategory("新分类", type);
        await loadData();
    };

    const handleAddSubColumn = async (parentId) => {
        await insertSubCategory(parentId, "新子栏", "描述");
        await loadData();
    };

    // Item CRUD
    const handleSaveItem = useCallback(async (categoryId, itemToSave) => {
        const itemWithId = { ...itemToSave };
        if (!itemWithId.id) {
            itemWithId.id = Date.now().toString();
            await insertItem(categoryId, itemWithId);
        } else {
            await updateItem(itemWithId);
        }
        await loadData();
    }, [loadData]);

    const handleSaveStack = useCallback(async (categoryId, updatedStack, deletedChildIds = []) => {
        await updateItem(updatedStack);
        if (deletedChildIds && deletedChildIds.length > 0) {
            for (const childId of deletedChildIds) {
                await deleteItem(childId);
            }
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
            return Alert.alert("提示", "请至少选择一个实体");
        const newStack = {
            id: `stack_${Date.now()}`, title: "新卡片堆", isStack: true, biography: [],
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

    // Category interaction
    const handleCategoryInteraction = useCallback((action, categoryId) => {
        if (action === "open") {
            const findCat = (cats) => {
                for (const c of cats) {
                    if (c.id === categoryId) return c;
                    if (c.children) { const f = findCat(c.children); if (f) return f; }
                }
                return null;
            };
            const category = findCat(categories);
            if (category) setManagerCategory(category);
        }
    }, [categories]);

    const showSubCategoryManager = useCallback((category) => {
        setManagerCategory(category);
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

    const handleSubCategoryAdd = useCallback(async (parentId) => {
        await handleAddSubColumn(parentId);
    }, []);

    // Navigate to category detail
    const navigateToCategoryDetail = useCallback((categoryId) => {
        const findCat = (cats) => {
            for (const c of cats) {
                if (c.id === categoryId) return c;
                if (c.children) { const f = findCat(c.children); if (f) return f; }
            }
            return null;
        };
        const category = findCat(categories);
        if (category) {
            navigation.navigate("BioDetail", {
                bioItem: {
                    id: category.id, title: category.title,
                    content: category.content || "",
                    date: category.date || new Date().toISOString().split("T")[0],
                    images: category.images ? JSON.parse(category.images) : [],
                    image: null,
                },
                defaultTitle: category.title,
                onSave: async (updatedItem) => {
                    await updateCategoryDetails(
                        updatedItem.id, updatedItem.title, updatedItem.content,
                        updatedItem.date, updatedItem.images,
                    );
                    await syncMentionLinks(updatedItem.id, "category", updatedItem.content || "");
                    loadData();
                },
            });
        }
    }, [categories, navigation, loadData]);

    const toggleCategoryCollapse = useCallback((categoryId) => {
        setCollapsedCategories((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(categoryId)) newSet.delete(categoryId);
            else newSet.add(categoryId);
            return newSet;
        });
    }, []);

    // ── 聚焦模式：点标题 toggle ──
    const handleCategoryFocus = useCallback((categoryId) => {
        setFocusedCategoryId(prev => prev === categoryId ? null : categoryId);
    }, []);

    // ── 长按标题拖动排序 ──
    const handleCategoryLongPressReorder = useCallback((categoryId) => {
        const topLevel = categories.filter(c => !c.parent_id && c.title !== '未分类');
        const idx = topLevel.findIndex(c => c.id === categoryId);
        if (idx === -1) return;

        const options = [];
        const actions = [];
        if (idx > 0) { options.push('上移一位'); actions.push('up'); }
        if (idx < topLevel.length - 1) { options.push('下移一位'); actions.push('down'); }
        if (idx > 1) { options.push('移到最前'); actions.push('first'); }
        if (idx < topLevel.length - 2) { options.push('移到最后'); actions.push('last'); }
        options.push('取消');

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options, cancelButtonIndex: options.length - 1, title: '调整分类顺序' },
                async (buttonIndex) => {
                    if (buttonIndex === options.length - 1) return; // cancel
                    const action = actions[buttonIndex];
                    const ids = topLevel.map(c => c.id);

                    if (action === 'up') {
                        [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
                    } else if (action === 'down') {
                        [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
                    } else if (action === 'first') {
                        ids.splice(idx, 1);
                        ids.unshift(categoryId);
                    } else if (action === 'last') {
                        ids.splice(idx, 1);
                        ids.push(categoryId);
                    }
                    await reorderCategories(ids);
                    await loadData();
                },
            );
        } else {
            Alert.alert('调整分类顺序', '', [
                ...(idx > 0 ? [{ text: '上移一位', onPress: async () => {
                    const ids = topLevel.map(c => c.id);
                    [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
                    await reorderCategories(ids); await loadData();
                }}] : []),
                ...(idx < topLevel.length - 1 ? [{ text: '下移一位', onPress: async () => {
                    const ids = topLevel.map(c => c.id);
                    [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
                    await reorderCategories(ids); await loadData();
                }}] : []),
                { text: '取消', style: 'cancel' },
            ]);
        }
    }, [categories, loadData]);

    const checkCollapsed = useCallback(
        (id) => collapsedCategories.has(id),
        [collapsedCategories],
    );

    // Menu actions
    const handleMenuAction = (action) => {
        const categoryId = menuState.categoryId;
        setMenuState((prev) => ({ ...prev, visible: false }));
        if (action === "stack") {
            setTimeout(() => openStackModal(categoryId), 50);
        } else if (action === "delete") {
            setTimeout(() => {
                Alert.alert("确认删除?", "删除该栏将清空其中所有内容，且不可恢复。", [
                    { text: "取消", style: "cancel" },
                    { text: "确认删除", style: "destructive", onPress: () => handleDeleteCategory(categoryId) },
                ]);
            }, 200);
        } else if (action === "addSubColumn") {
            handleAddSubColumn(categoryId);
        }
    };

    return {
        // Modal/Menu states
        isStackModalVisible, setStackModalVisible,
        currentCategoryForStack, selectedItemsForStack,
        menuState, setMenuState,
        collapsedCategories,
        managerCategory, setManagerCategory,
        isMoveModalVisible, setMoveModalVisible,
        itemToMove, setItemToMove,
        // CRUD handlers
        handleUpdateCategoryTitle, handleUpdateSubCategory,
        handleAddCategoryPress, handleAddSubColumn,
        handleSaveItem, handleSaveStack,
        handleDeleteItem, handleDeleteCategory,
        handleMoveItem,
        // Stack
        getAllItems, toggleItemSelection, handleCreateStack, openStackModal,
        // Category interaction
        handleCategoryInteraction, showSubCategoryManager,
        handleSubCategoryReorder, handleSubCategoryDelete,
        handleSubCategoryRename, handleSubCategoryAdd,
        navigateToCategoryDetail,
        toggleCategoryCollapse, checkCollapsed,
        handleCategoryFocus, focusedCategoryId,
        handleCategoryLongPressReorder,
        handleMenuAction,
    };
}
