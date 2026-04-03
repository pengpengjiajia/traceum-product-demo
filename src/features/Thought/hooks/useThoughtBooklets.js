/**
 * useThoughtBooklets — 系统预置册子 + N 级自定义分类（与仓库统一底层）
 *
 * 【职责】
 *   - 系统标签（全部想法、日记本）
 *   - 日记本编辑模式支持：重命名 + 添加子分类（sub-pile）
 *   - 用户自定义分类（categories 表 domain='thought'，支持 6 级子栏）
 *   - N 级 selectionPath + pillRows 模型（与 useHomeData 完全一致）
 *   - 编辑模式：增删改排（复用 insertSubCategory / deleteCategory 等底层函数）
 *
 * 从 ThoughtsScreen.js 提取，遵循 dev-principles.md 文件大小红线。
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    getAllNodes, getAllGoalBoardIds,
    getAllCategories,
    insertCategory, insertSubCategory,
    migrateLooseThoughtsToCategory, migrateThoughtsBetweenCategories,
    updateCategoryTitle, deleteCategory, deleteUnclassifiedCategory, reorderCategories,
    renameThought, createThoughtPile, updateThoughtsParent,
    deleteThought,
} from '@shared/database';

export default function useThoughtBooklets({
    thoughts, plans = [], categoryBoards = [], isInsidePile,
    navigation, initialBookletTab, onDataChanged,
}) {
    const [activeDrawerTab, setActiveDrawerTab] = useState(
        initialBookletTab || '__all__'
    );
    const [tabContentItems, setTabContentItems] = useState([]);
    const [allGoalBoardIds, setAllGoalBoardIds] = useState(new Set());
    // 未分类是否已被用户删除（持久化）
    const [unclassifiedDeleted, setUnclassifiedDeleted] = useState(false);
    useEffect(() => {
        AsyncStorage.getItem('thoughts_unclassified_deleted').then(val => {
            if (val === 'true') {
                setUnclassifiedDeleted(true);
                // 若当前选中的是已删除的未分类，重置选中
                setActiveDrawerTab(prev => prev === '__all__' ? null : prev);
            }
        });
    }, []);

    // ── 自定义分类树（categories 表 domain='thought'）──
    const [customCategoryTree, setCustomCategoryTree] = useState([]);
    // 未分类的子分类（parent_id='__all__' 的分类）
    const [unclassifiedSubCats, setUnclassifiedSubCats] = useState([]);

    const loadCustomCategories = useCallback(async () => {
        // 获取 thought 域下的所有分类（含子栏），构建树
        const allCats = await getAllCategories('thought');
        console.log('[loadCustomCategories] allCats count=', allCats.length, 'parent_ids=', allCats.map(c => c.parent_id));
        // 构建递归树
        const buildTree = (cats, parentId = null) => {
            return cats
                .filter(c => (parentId === null ? !c.parent_id : c.parent_id === parentId))
                .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
                .map(cat => ({
                    ...cat,
                    children: buildTree(cats, cat.id),
                }));
        };
        setCustomCategoryTree(buildTree(allCats));
        // 未分类的子分类：parent_id='__all__'（数据已存在 categories 表中）
        const uncSubs = buildTree(allCats, '__all__');
        console.log('[loadCustomCategories] unclassifiedSubCats=', uncSubs.length, uncSubs.map(c => c.title));
        setUnclassifiedSubCats(uncSubs);
    }, []);

    useEffect(() => {
        loadCustomCategories();
    }, []);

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

    // ── 系统标签计数 ──
    const diaryPile = useMemo(() => thoughts.find(t => t.status === '__diary_pile__'), [thoughts]);

    const looseThoughtCount = useMemo(() => {
        const goalBoardIds = new Set(
            plans.filter(p => p.type === 'goal' && p.board_id).map(p => String(p.board_id))
        );
        const warehouseBoardIds = new Set(
            categoryBoards.map(cb => String(cb.boardId))
        );
        return thoughts.filter(t =>
            t.status !== '__diary_pile__'
            && !(t.type === 'board' && goalBoardIds.has(String(t.id)))
            && !(t.type === 'board' && warehouseBoardIds.has(String(t.id)))
            && !t.parent_id
        ).length;
    }, [thoughts, plans, categoryBoards]);

    // ── 系统标签顺序存取 ──
    const [systemOrder, setSystemOrder] = useState([]);
    useEffect(() => {
        AsyncStorage.getItem('thoughts_system_tabs_order').then(val => {
            if (val) {
                try {
                    setSystemOrder(JSON.parse(val));
                } catch (e) {}
            }
        });
    }, []);

    // ── 系统标签（日记本 noDelete；未分类可删除，与自定义分类完全一致） ──
    const systemContainers = useMemo(() => {
        const result = [];
        // 未分类：未被删除时显示，noDelete=false（可删除）
        if (!unclassifiedDeleted) {
            result.push({ id: '__all__', title: '未分类', locked: false, noDelete: false });
        }
        if (diaryPile) {
            result.push({ id: diaryPile.id, title: diaryPile.title || '日记本', tabType: '__diary__', locked: false, noDelete: true });
        }


        if (systemOrder.length > 0) {
            result.sort((a, b) => {
                const idxA = systemOrder.indexOf(String(a.id));
                const idxB = systemOrder.indexOf(String(b.id));
                if (idxA === -1 && idxB === -1) return 0;
                if (idxA === -1) return 1;
                if (idxB === -1) return -1;
                return idxA - idxB;
            });
        }
        return result;
    }, [diaryPile, plans, systemOrder, unclassifiedDeleted]);

    // ── 日记本子堆树（diary pile 下的子 pile） ──
    const [diarySubPiles, setDiarySubPiles] = useState([]);

    const loadDiarySubPiles = useCallback(async () => {
        if (!diaryPile?.id) { setDiarySubPiles([]); return; }
        // 获取日记本堆下的所有子堆（type='pile'），构建树
        const children = await getAllNodes(diaryPile.id);
        const pileChildren = children.filter(c => c.type === 'pile');
        // 递归构建树
        const buildPileTree = (allPiles, parentId) => {
            return allPiles
                .filter(p => p.parent_id === parentId)
                .sort((a, b) => (a.created_at || 0) - (b.created_at || 0))
                .map(p => ({
                    ...p,
                    children: buildPileTree(allPiles, p.id),
                }));
        };
        setDiarySubPiles(buildPileTree(pileChildren, diaryPile.id));
    }, [diaryPile?.id]);

    useEffect(() => { loadDiarySubPiles(); }, [loadDiarySubPiles]);

    // ── 顶层 pillsData：仅限系统标签（自定义分类全在 "全部想法" 下） ──
    const allContainers = useMemo(() => [
        ...systemContainers,
    ], [systemContainers]);

    const pillsData = useMemo(() => [
        ...systemContainers.map(c => ({ id: c.id, label: c.title, locked: !!c.locked, noDelete: !!c.noDelete })),
        ...customCategoryTree.map(c => ({ id: c.id, label: c.title })),
    ], [systemContainers, customCategoryTree]);

    // ══════ selectionPath：初始默认选中全部想法 ══════
    const [selectionPath, setSelectionPath] = useState(['__all__']);

    // 获取某 ID 的 children（从树中递归查找，含 diary sub-pile 树）
    const getChildrenForId = useCallback((targetId) => {
        // 未分类：返回其子分类（与其他一级分类完全一致）
        if (targetId === '__all__') return unclassifiedSubCats;

        // 先在自定义分类树中查找
        const findInTree = (nodes) => {
            for (const node of nodes) {
                if (String(node.id) === String(targetId)) return node.children || [];
                if (node.children) {
                    const found = findInTree(node.children);
                    if (found) return found;
                }
            }
            return null;
        };
        const fromCustom = findInTree(customCategoryTree);
        if (fromCustom) return fromCustom;
        // 再在日记子堆树中查找
        if (diaryPile && String(targetId) === String(diaryPile.id)) return diarySubPiles;
        const fromDiary = findInTree(diarySubPiles);
        if (fromDiary) return fromDiary;
        return [];
    }, [customCategoryTree, diarySubPiles, diaryPile, unclassifiedSubCats]);

    // 解析 selectionPath 各级节点（支持虚拟 ID / diary sub-pile / 自定义分类）
    const resolvedPath = useMemo(() => {
        if (selectionPath.length === 0) return [];
        const firstId = selectionPath[0];
        const result = [];
        let currentLevel;

        // 未分类：子分类是 parent_id='__all__' 的 categories
        if (firstId === '__all__') {
            result.push({ id: '__all__', title: '未分类', children: unclassifiedSubCats });
            currentLevel = unclassifiedSubCats;

        } else if (diaryPile && String(firstId) === String(diaryPile.id)) {
            // 日记本路径
            result.push({ ...diaryPile, children: diarySubPiles });
            currentLevel = diarySubPiles;
        } else {
            // 自定义分类路径
            currentLevel = customCategoryTree;
            const found = currentLevel.find(c => String(c.id) === String(firstId));
            if (!found) return [];
            result.push(found);
            currentLevel = found.children || [];
        }

        // 后续层级
        for (let i = 1; i < selectionPath.length; i++) {
            const found = currentLevel.find(c => String(c.id) === String(selectionPath[i]));
            if (!found) break;
            result.push(found);
            currentLevel = found.children || [];
        }
        return result;
    }, [customCategoryTree, selectionPath, diaryPile, diarySubPiles, unclassifiedSubCats]);

    // 自动清理失效路径
    useEffect(() => {
        if (resolvedPath.length < selectionPath.length) {
            setSelectionPath(prev => prev.slice(0, resolvedPath.length));
        }
    }, [resolvedPath.length, selectionPath.length]);

    // ── subPillRows：选中任意胶囊后显示子级行（统一支持所有类型）──
    const subPillRows = useMemo(() => {
        if (selectionPath.length === 0) return [];

        const rows = [];
        const firstId = selectionPath[0];
        const isDiaryPath = diaryPile && String(firstId) === String(diaryPile.id);
        // 获取顶层节点的子级
        let firstLevelChildren;
        if (firstId === '__all__') {
            firstLevelChildren = unclassifiedSubCats; // 未分类的子分类（与其他一级分类完全一致）
        } else if (isDiaryPath) {
            firstLevelChildren = diarySubPiles;
        } else {
            const topNode = customCategoryTree.find(c => String(c.id) === String(firstId));
            firstLevelChildren = topNode ? (topNode.children || []) : [];
        }

        // 第一行子级（所有类型统一生成）
        if (firstLevelChildren.length > 0 || selectionPath.length === 1) {
            rows.push({
                level: 1,
                pills: firstLevelChildren.map(c => ({ id: c.id, label: c.title })),
                selectedId: selectionPath[1],
                parentIdForAdd: firstId,
                isAddLevel: selectionPath.length === 1,
                isDiarySubPile: isDiaryPath,
            });
        }

        // 后续层级（从第二个路径开始）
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
                    isDiarySubPile: isDiaryPath,
                });
            }
            currentLevel = children;
        }

        // 最深选中节点无 children → 空行 + 按钮（可添加子栏）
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
                    isDiarySubPile: isDiaryPath,
                });
            }
        }

        return rows;
    }, [selectionPath, customCategoryTree, resolvedPath, diaryPile, diarySubPiles, unclassifiedSubCats]);

    // ── Tab 内容加载 ──
    const loadTabContent = useCallback(async (tabId) => {
        if (!tabId || tabId === '__default__') {
            setTabContentItems([]);
            return;
        }
        const children = await getAllNodes(tabId);
        setTabContentItems(children);
    }, []);

    // ── 顶层胶囊点击（toggle 行为：再次点击取消选中） ──
    const selectionPathRef = useRef(selectionPath);
    useEffect(() => { selectionPathRef.current = selectionPath; }, [selectionPath]);

    const handlePillPress = useCallback((pillId) => {
        // 统一 toggle 行为：所有胶囊点击展开/收起子级
        const prev = selectionPathRef.current;
        if (prev.length === 1 && String(prev[0]) === String(pillId)) {
            // 再次点击 → 取消选中
            setSelectionPath([]);
            setActiveDrawerTab(null);
            loadTabContent(null);
        } else {
            // 选中新分类
            setSelectionPath([String(pillId)]);
            setActiveDrawerTab(pillId);
            loadTabContent(pillId);
        }
    }, [loadTabContent]);

    // ── N 级子胶囊点击（同样支持 toggle） ──
    const handleSubPillPress = useCallback((level, categoryId) => {
        setSelectionPath(prev => {
            // toggle：再次点击同一个子胶囊 → 取消选中该级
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

    // ══════ 编辑模式回调 ══════
    const customTreeRef = useRef(customCategoryTree);
    useEffect(() => { customTreeRef.current = customCategoryTree; }, [customCategoryTree]);

    // 顶层添加（无选中时行尾 + → 新增一级标题）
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

    // ── 日记子堆添加（在日记本堆下创建新 sub-pile）──
    const handleDiarySubPileAdd = useCallback(async (parentPileId, title) => {
        const newId = await createThoughtPile(title || '新子分类');
        // 将新 pile 挪到 parentPileId 下
        await updateThoughtsParent([newId], parentPileId);
        await loadDiarySubPiles();
    }, [loadDiarySubPiles]);

    // 子栏添加：统一入口，自动判断虚拟系统标签 / diary sub-pile / category sub-row
    const handleSubCategoryAdd = useCallback(async (parentId, customTitle) => {
        if (parentId === '__all__') {
            // 1. 创建子栏
            const newId = await insertSubCategory('__all__', customTitle || '新子栏', '');
            // 2. 找到 __all__ 下 display_order 最小的子栏作为迁移目标
            const cats = await getAllCategories('thought');
            const allSubs = cats.filter(c => c.parent_id === '__all__').sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
            const targetId = allSubs.length > 0 ? allSubs[0].id : newId;
            // 3. 迁移散落想法到第一个子栏
            const changes = await migrateLooseThoughtsToCategory(targetId);
            console.log('[handleSubCategoryAdd] __all__ 迁移到', targetId, 'changes=', changes);
            // 4. 刷新所有状态
            await loadCustomCategories();
            onDataChanged?.();  // 刷新 thoughts state
            // 5. 自动选中并加载第一个子栏内容
            setActiveDrawerTab('__all__');
            if (targetId) {
                const items = await getAllNodes(targetId);
                setTabContentItems(items);
            }
            return;
        }

        // 判断 parentId 是否属于日记子堆体系
        const isDiaryTarget = diaryPile && (
            String(parentId) === String(diaryPile.id)
            || diarySubPiles.some(function check(p) {
                return String(p.id) === String(parentId) || (p.children || []).some(check);
            })
        );
        if (isDiaryTarget) {
            await handleDiarySubPileAdd(parentId, customTitle);
        } else {
            // 自定义分类：创建子栏 + 迁移
            const newId = await insertSubCategory(parentId, customTitle || '新子栏', '');
            const cats = await getAllCategories('thought');
            const subs = cats.filter(c => c.parent_id === parentId).sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
            const targetId = subs.length > 0 ? subs[0].id : newId;
            await migrateThoughtsBetweenCategories(parentId, targetId);
            await loadCustomCategories();
            onDataChanged?.();
        }
    }, [loadCustomCategories, diaryPile, diarySubPiles, handleDiarySubPileAdd, onDataChanged]);

    // 顶层删除
    const handlePillDelete = useCallback((id) => {
        // 未分类删除：软删散落想法 + 递归删子栏
        if (id === '__all__') {
            Alert.alert(
                '确认删除',
                '删除「未分类」及其中所有想法？此操作不可恢复。',
                [
                    { text: '取消', style: 'cancel' },
                    {
                        text: '删除', style: 'destructive', onPress: async () => {
                            await deleteUnclassifiedCategory();
                            setUnclassifiedDeleted(true);
                            setUnclassifiedSubCats([]);
                            await AsyncStorage.setItem('thoughts_unclassified_deleted', 'true');
                            setSelectionPath(prev => prev[0] === '__all__' ? [] : prev);
                        }
                    },
                ],
            );
            return;
        }
        const cat = customTreeRef.current.find(c => String(c.id) === String(id));
        if (!cat) return;
        Alert.alert(
            '确认删除',
            `删除「${cat.title}」分类及其所有子分类？此操作不可恢复。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除', style: 'destructive', onPress: async () => {
                        await deleteCategory(id);
                        await loadCustomCategories();
                    }
                },
            ],
        );
    }, [loadCustomCategories, deleteUnclassifiedCategory]);

    // 重命名（顶层 + 子栏通用 + 日记本堆 + 日记子堆）
    const handlePillRename = useCallback(async (id, newTitle) => {
        // 虚拟系统标签（无 DB 行）→ 跳过

        // 判断是否是 thoughts 表中的 pile（日记本 / 日记子堆）
        const isDiaryPile = diaryPile && String(id) === String(diaryPile.id);
        const isDiarySubPile = !isDiaryPile && diarySubPiles.some(function check(p) {
            return String(p.id) === String(id) || (p.children || []).some(check);
        });
        if (isDiaryPile || isDiarySubPile) {
            // 更新 thoughts 表的 title（仅改名，不影响其他字段）
            await renameThought(id, newTitle);
            await loadDiarySubPiles();
        } else {
            await updateCategoryTitle(id, newTitle);
            await loadCustomCategories();
        }
    }, [loadCustomCategories, loadDiarySubPiles, diaryPile, diarySubPiles]);

    // 顶层排序
    const handlePillReorder = useCallback(async (orderedIds) => {
        // 在 Thoughts 页面，顶层全是系统标签
        const isSystemReorder = systemContainers.some(sc => String(sc.id) === String(orderedIds[0]));
        if (isSystemReorder) {
            setSystemOrder(orderedIds.map(String));
            await AsyncStorage.setItem('thoughts_system_tabs_order', JSON.stringify(orderedIds.map(String)));
            return;
        }

        // 过滤掉系统标签，只排序自定义分类
        const customIds = orderedIds.filter(id =>
            !systemContainers.some(sc => String(sc.id) === String(id))
        );
        if (customIds.length > 0) {
            await reorderCategories(customIds);
            await loadCustomCategories();
        }
    }, [systemContainers, loadCustomCategories]);

    const handleSubCategoryDelete = useCallback(async (subId) => {
        // 判断是否是日记子堆
        const isDiarySub = diarySubPiles.some(function check(p) {
            return String(p.id) === String(subId) || (p.children || []).some(check);
        });
        if (isDiarySub) {
            await deleteThought(subId);
            await loadDiarySubPiles();
        } else {
            await deleteCategory(subId);
            await loadCustomCategories();
        }
    }, [loadCustomCategories, loadDiarySubPiles, diarySubPiles]);

    const handleSubCategoryReorder = useCallback(async (orderedIds) => {
        await reorderCategories(orderedIds);
        await loadCustomCategories();
    }, [loadCustomCategories]);

    // ── 判断当前 tab 是否为叶子节点（无子栏，可直接存储内容）──
    const isLeafTabSelected = useMemo(() => {
        if (isInsidePile) return true; // 堆内页面始终是叶子容器
        if (!activeDrawerTab) return false; // 未选中 → 非叶子

        // 未分类：有子栏则是非叶子，与其他一级分类完全一致
        if (activeDrawerTab === '__all__') return unclassifiedSubCats.length === 0;

        if (diaryPile && String(activeDrawerTab) === String(diaryPile.id)) {
            return diarySubPiles.length === 0; // 日记堆无子堆 → 叶子
        }
        // 日记子堆
        const isDiarySub = diarySubPiles.some(function check(p) {
            return String(p.id) === String(activeDrawerTab) || (p.children || []).some(check);
        });
        if (isDiarySub) {
            const findDiarySub = (nodes) => {
                for (const n of nodes) {
                    if (String(n.id) === String(activeDrawerTab)) return n;
                    const found = findDiarySub(n.children || []);
                    if (found) return found;
                }
                return null;
            };
            const node = findDiarySub(diarySubPiles);
            return !node?.children?.length;
        }
        // 自定义分类：检查 children
        const checkLeaf = (nodes) => {
            for (const n of nodes) {
                if (String(n.id) === String(activeDrawerTab)) {
                    return !n.children || n.children.length === 0;
                }
                if (n.children) {
                    const found = checkLeaf(n.children);
                    if (found !== null) return found;
                }
            }
            return null;
        };
        const leafResult = checkLeaf(customCategoryTree);
        return leafResult === true;
    }, [isInsidePile, activeDrawerTab, diaryPile, diarySubPiles, customCategoryTree, unclassifiedSubCats]);

    // ── 最终显示的内容 ──
    const displayItems = useMemo(() => {
        if (isInsidePile) return thoughts;

        // 如果没有任何选中项，所有内容归属于全部想法（系统级的一级分类），因此根部不显示卡片
        if (!activeDrawerTab) return [];


        if (activeDrawerTab === '__all__') {
            console.log('[displayItems] __all__ branch, unclassifiedSubCats.length=', unclassifiedSubCats.length);
            // 未分类有子栏时是非叶子，不显示内容（与其他分类一致）
            if (unclassifiedSubCats.length > 0) return [];
            const warehouseBoardIds = new Set(
                categoryBoards.map(cb => String(cb.boardId))
            );
            return thoughts.filter(t =>
                t.status !== '__diary_pile__'
                && !(t.type === 'board' && allGoalBoardIds.has(String(t.id)))
                && !(t.type === 'board' && warehouseBoardIds.has(String(t.id)))
                && (!t.parent_id || t.parent_id === "") // 仅显示真正无归属的（未分配到任何堆/册/分类）
            );
        }

        // 判断当前自定义分类是否拥有子栏
        let hasChildren = false;
        const checkChildren = (nodes) => {
            for (const n of nodes) {
                if (String(n.id) === String(activeDrawerTab)) {
                    hasChildren = n.children && n.children.length > 0;
                    return true;
                }
                if (n.children && checkChildren(n.children)) return true;
            }
            return false;
        };
        checkChildren(customCategoryTree);

        // 如果选中的分类有子分类，不显示卡片
        if (hasChildren) {
            return [];
        }

        return tabContentItems;
    }, [isInsidePile, thoughts, activeDrawerTab, tabContentItems, categoryBoards, plans, customCategoryTree, allGoalBoardIds, unclassifiedSubCats]);

    return {
        activeDrawerTab, setActiveDrawerTab,
        allContainers,
        pillsData,
        displayItems,
        isLeafTabSelected,
        loadTabContent,
        handlePillPress,
        // 编辑模式回调（顶层）
        handlePillAdd,
        handlePillDelete,
        handlePillRename,
        handlePillReorder,
        // N级子栏
        selectionPath,
        subPillRows,
        handleSubPillPress,
        handleSubCategoryAdd,
        handleSubCategoryDelete,
        handleSubCategoryReorder,
        // 刷新
        loadCustomCategories,
        loadDiarySubPiles,
    };
}
