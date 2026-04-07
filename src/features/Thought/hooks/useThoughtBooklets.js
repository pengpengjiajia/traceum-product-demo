/**
 * useThoughtBooklets — 统一分类管理（categories 表）
 *
 * 架构：
 *   所有顶层标签（未分类 cat_thought_uncategorized、日记本 cat_thought_diary、自定义）
 *   全部存储在 categories 表 domain='thought'，走统一 CRUD。
 *   唯一区别：日记本 (cat_thought_diary) noDelete=true，不可删除。
 *             未分类 (cat_thought_uncategorized) 名称不可修改。
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Alert } from 'react-native';
import {
    getAllNodes, getAllGoalBoardIds,
    getAllCategories,
    THOUGHT_UNCATEGORIZED_ID, THOUGHT_DIARY_ID,
    insertCategory, insertSubCategory,
    migrateLooseThoughtsToCategory, migrateThoughtsBetweenCategories,
    updateCategoryTitle, deleteCategory, reorderCategories,
} from '@shared/database';

export default function useThoughtBooklets({
    thoughts, plans = [], categoryBoards = [], isInsidePile,
    navigation, initialBookletTab, onDataChanged,
}) {
    const [activeDrawerTab, setActiveDrawerTab] = useState(
        initialBookletTab || THOUGHT_UNCATEGORIZED_ID
    );
    const [tabContentItems, setTabContentItems] = useState([]);
    const [allGoalBoardIds, setAllGoalBoardIds] = useState(new Set());

    // ── 分类树（categories 表 domain='thought'，含「未分类」「日记本」真实记录） ──
    const [customCategoryTree, setCustomCategoryTree] = useState([]);

    const loadCustomCategories = useCallback(async () => {
        const allCats = await getAllCategories('thought');
        const buildTree = (cats, parentId = null) => {
            return cats
                .filter(c => (parentId === null ? !c.parent_id : c.parent_id === parentId))
                .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
                .map(cat => ({
                    ...cat,
                    noDelete: cat.id === THOUGHT_DIARY_ID,
                    children: buildTree(cats, cat.id),
                }));
        };
        setCustomCategoryTree(buildTree(allCats));
    }, []);

    useEffect(() => { loadCustomCategories(); }, []);

    useEffect(() => {
        let mounted = true;
        getAllGoalBoardIds().then(ids => {
            if (mounted) setAllGoalBoardIds(new Set(ids.map(id => String(id))));
        });
        return () => { mounted = false; };
    }, [thoughts]);

    useEffect(() => {
        if (initialBookletTab && initialBookletTab !== '__default__') {
            loadTabContent(initialBookletTab);
        }
    }, []);

    // ── pillsData：全部从 customCategoryTree 生成 ──
    const pillsData = useMemo(() =>
        customCategoryTree.map(c => ({
            id: c.id,
            label: c.title,
            noDelete: !!c.noDelete,
        })),
    [customCategoryTree]);

    // ── selectionPath（初始选中「未分类」） ──
    const [selectionPath, setSelectionPath] = useState([THOUGHT_UNCATEGORIZED_ID]);

    // 从树中递归查找节点的 children
    const getChildrenForId = useCallback((targetId) => {
        const findInTree = (nodes) => {
            for (const node of nodes) {
                if (String(node.id) === String(targetId)) return node.children || [];
                const found = findInTree(node.children || []);
                if (found !== null) return found;
            }
            return null;
        };
        return findInTree(customCategoryTree) || [];
    }, [customCategoryTree]);

    // 解析 selectionPath 各级节点
    const resolvedPath = useMemo(() => {
        if (selectionPath.length === 0) return [];
        let currentLevel = customCategoryTree;
        const result = [];
        for (const id of selectionPath) {
            const found = currentLevel.find(c => String(c.id) === String(id));
            if (!found) break;
            result.push(found);
            currentLevel = found.children || [];
        }
        return result;
    }, [customCategoryTree, selectionPath]);

    // 自动清理失效路径
    useEffect(() => {
        if (resolvedPath.length < selectionPath.length) {
            setSelectionPath(prev => prev.slice(0, resolvedPath.length));
        }
    }, [resolvedPath.length, selectionPath.length]);

    // ── subPillRows：选中任意胶囊后显示子级行 ──
    const subPillRows = useMemo(() => {
        if (selectionPath.length === 0) return [];
        const rows = [];
        const firstId = selectionPath[0];
        const topNode = customCategoryTree.find(c => String(c.id) === String(firstId));
        const firstLevelChildren = topNode ? (topNode.children || []) : [];

        if (firstLevelChildren.length > 0 || selectionPath.length === 1) {
            rows.push({
                level: 1,
                pills: firstLevelChildren.map(c => ({ id: c.id, label: c.title })),
                selectedId: selectionPath[1],
                parentIdForAdd: firstId,
                isAddLevel: selectionPath.length === 1,
            });
        }

        let currentLevel = firstLevelChildren;
        for (let i = 1; i < selectionPath.length; i++) {
            const parentNode = currentLevel.find(c => String(c.id) === String(selectionPath[i]));
            if (!parentNode) break;
            const children = parentNode.children || [];
            if (children.length > 0) {
                rows.push({
                    level: i + 1,
                    pills: children.map(c => ({ id: c.id, label: c.title })),
                    selectedId: selectionPath[i + 1],
                    parentIdForAdd: parentNode.id,
                    isAddLevel: (i + 1 === selectionPath.length),
                });
            }
            currentLevel = children;
        }

        const deepestNode = resolvedPath[resolvedPath.length - 1];
        if (deepestNode && (!deepestNode.children || deepestNode.children.length === 0)) {
            const alreadyHasEmptyRow = rows.length > 0 && rows[rows.length - 1].pills.length === 0;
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
    }, [selectionPath, customCategoryTree, resolvedPath]);

    // ── Tab 内容加载 ──
    const loadTabContent = useCallback(async (tabId) => {
        if (!tabId || tabId === '__default__') { setTabContentItems([]); return; }
        if (tabId === THOUGHT_UNCATEGORIZED_ID) { setTabContentItems([]); return; }
        const children = await getAllNodes(tabId);
        setTabContentItems(children);
    }, []);

    // ── 顶层胶囊点击 ──
    const selectionPathRef = useRef(selectionPath);
    useEffect(() => { selectionPathRef.current = selectionPath; }, [selectionPath]);

    const handlePillPress = useCallback((pillId) => {
        const prev = selectionPathRef.current;
        if (prev.length === 1 && String(prev[0]) === String(pillId)) {
            setSelectionPath([]);
            setActiveDrawerTab(null);
            loadTabContent(null);
        } else {
            setSelectionPath([String(pillId)]);
            setActiveDrawerTab(pillId);
            loadTabContent(pillId);
        }
    }, [loadTabContent]);

    // ── N 级子胶囊点击 ──
    const handleSubPillPress = useCallback((level, categoryId) => {
        setSelectionPath(prev => {
            if (prev.length > level && String(prev[level]) === String(categoryId)) {
                return prev.slice(0, level);
            }
            const newPath = prev.slice(0, level);
            newPath.push(String(categoryId));
            return newPath;
        });
        setActiveDrawerTab(categoryId);
        loadTabContent(categoryId);
    }, [loadTabContent]);

    // ══════ 编辑模式回调（全部统一走 categories CRUD） ══════
    const customTreeRef = useRef(customCategoryTree);
    useEffect(() => { customTreeRef.current = customCategoryTree; }, [customCategoryTree]);

    // 顶层添加
    const handlePillAdd = useCallback(() => {
        Alert.prompt('新增分类', '请输入分类名称：', [
            { text: '取消', style: 'cancel' },
            {
                text: '确定', onPress: async (name) => {
                    if (name && name.trim()) {
                        await insertCategory(name.trim(), 'single', 'thought');
                        await loadCustomCategories();
                    }
                }
            },
        ], 'plain-text', '');
    }, [loadCustomCategories]);

    // 子栏添加（统一入口，无 diary 特殊分支）
    const handleSubCategoryAdd = useCallback(async (parentId, customTitle) => {
        const { id: newId } = await insertSubCategory(parentId, customTitle || '新子栏', '');
        const cats = await getAllCategories('thought');
        const subs = cats
            .filter(c => c.parent_id === parentId)
            .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
        const targetId = subs.length > 0 ? subs[0].id : newId;

        if (parentId === THOUGHT_UNCATEGORIZED_ID) {
            // 「未分类」首次创建子栏：迁移 parent_id IS NULL 的散落想法
            await migrateLooseThoughtsToCategory(targetId);
        } else {
            // 其他分类（含日记本）：迁移父级直属内容到第一个子栏
            await migrateThoughtsBetweenCategories(parentId, targetId);
        }

        await loadCustomCategories();
        onDataChanged?.();
    }, [loadCustomCategories, onDataChanged]);

    // 顶层删除（日记本由 deleteCategory 内部保护，无需额外判断）
    const handlePillDelete = useCallback((id) => {
        const cat = customTreeRef.current.find(c => String(c.id) === String(id));
        if (!cat || cat.noDelete) return;
        Alert.alert(
            '确认删除',
            `删除「${cat.title}」分类及其所有子分类？此操作不可恢复。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除', style: 'destructive', onPress: async () => {
                        await deleteCategory(id);
                        await loadCustomCategories();
                        setSelectionPath(prev => prev[0] === String(id) ? [] : prev);
                        setActiveDrawerTab(prev => String(prev) === String(id) ? null : prev);
                    }
                },
            ],
        );
    }, [loadCustomCategories]);

    // 重命名（统一 updateCategoryTitle，未分类不可改名）
    const handlePillRename = useCallback(async (id, newTitle) => {
        if (id === THOUGHT_UNCATEGORIZED_ID) return;
        await updateCategoryTitle(id, newTitle);
        await loadCustomCategories();
    }, [loadCustomCategories]);

    // 顶层排序（全部走 reorderCategories）
    const handlePillReorder = useCallback(async (orderedIds) => {
        await reorderCategories(orderedIds);
        await loadCustomCategories();
    }, [loadCustomCategories]);

    // 子栏删除（统一 deleteCategory）
    const handleSubCategoryDelete = useCallback(async (subId) => {
        await deleteCategory(subId);
        await loadCustomCategories();
    }, [loadCustomCategories]);

    // 子栏排序
    const handleSubCategoryReorder = useCallback(async (orderedIds) => {
        await reorderCategories(orderedIds);
        await loadCustomCategories();
    }, [loadCustomCategories]);

    // ── 判断当前 tab 是否为叶子节点 ──
    const isLeafTabSelected = useMemo(() => {
        if (isInsidePile) return true;
        if (!activeDrawerTab) return false;
        const checkLeaf = (nodes) => {
            for (const n of nodes) {
                if (String(n.id) === String(activeDrawerTab)) {
                    return !n.children || n.children.length === 0;
                }
                const found = checkLeaf(n.children || []);
                if (found !== null) return found;
            }
            return null;
        };
        return checkLeaf(customCategoryTree) === true;
    }, [isInsidePile, activeDrawerTab, customCategoryTree]);

    // ── 最终显示的内容 ──
    const displayItems = useMemo(() => {
        if (isInsidePile) return thoughts;
        if (!activeDrawerTab) return [];

        // 「未分类」：显示 parent_id = THOUGHT_UNCATEGORIZED_ID 的想法
        if (activeDrawerTab === THOUGHT_UNCATEGORIZED_ID) {
            const uncatNode = customCategoryTree.find(c => c.id === THOUGHT_UNCATEGORIZED_ID);
            if (uncatNode?.children?.length > 0) return [];
            const warehouseBoardIds = new Set(categoryBoards.map(cb => String(cb.boardId)));
            return thoughts.filter(t =>
                !(t.type === 'board' && allGoalBoardIds.has(String(t.id)))
                && !(t.type === 'board' && warehouseBoardIds.has(String(t.id)))
                && t.type !== 'moment'
                && (
                    t.parent_id === THOUGHT_UNCATEGORIZED_ID
                    || t.parent_id === null
                    || t.parent_id === ''
                    || t.parent_id === undefined
                )
            );
        }

        // 非叶子节点不显示内容
        const checkLeaf = (nodes) => {
            for (const n of nodes) {
                if (String(n.id) === String(activeDrawerTab)) return !n.children?.length;
                const found = checkLeaf(n.children || []);
                if (found !== null) return found;
            }
            return null;
        };
        if (checkLeaf(customCategoryTree) === false) return [];

        return tabContentItems;
    }, [isInsidePile, thoughts, activeDrawerTab, tabContentItems, categoryBoards, customCategoryTree, allGoalBoardIds]);

    return {
        activeDrawerTab, setActiveDrawerTab,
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
        // 兼容旧调用方（已无 diarySubPiles）
        loadDiarySubPiles: loadCustomCategories,
    };
}
