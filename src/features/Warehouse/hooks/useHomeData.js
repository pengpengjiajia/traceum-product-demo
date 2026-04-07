import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
    initDatabase,
    getCategoriesWithItems,
    seedDatabase,
    cleanupUnnamedItems,
    cleanupOrphanedItems,
    cleanupSubcategoryBoards,
    WAREHOUSE_UNCATEGORIZED_ID,
} from "@shared/database";
import { loadSoulOverrides } from "@shared/theme/constants";
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * useHomeData — 仓库主页数据 + N 级层级选择模型
 *
 * 【状态模型】
 *   selectionPath: string[]  ← 从一级到最深选中层级的 category id 数组
 *   [WAREHOUSE_UNCATEGORIZED_ID]  → 选中未分类（默认状态）
 *   ['id1']                        → 选中一级分类
 *   ['id1', 'id2']                 → 选中一级 + 二级
 *   []                             → 完全未选中（编辑模式取消选中时）
 *
 * 【实体显示规则】
 *   - 所有标题（含未分类）逻辑完全一致
 *   - 选中分类有子栏 (children.length > 0) → 不显示实体，需继续选择子栏
 *   - 选中分类无子栏 (叶子节点)             → 显示该分类直属实体
 *   - 未分类实体 category_id = 'cat_warehouse_uncategorized'
 *
 * 【pill 行渲染】
 *   pillRows[0] = 所有一级分类（含未分类，从 categories 表读取）
 *   pillRows[N] = selectionPath[N-1] 对应分类的 children
 *   +按钮：仅编辑模式，出现在 selectionPath.length 位置的行末尾
 */
export function useHomeData(navigation) {
    const [categories, setCategories] = useState([]);

    // N 级选择路径：从一级到最深选中层级的 category id 数组
    // 默认选中未分类
    const [selectionPath, setSelectionPath] = useState([WAREHOUSE_UNCATEGORIZED_ID]);

    // 沉淀天数 ref（避免每次 loadData 回调都重建）
    const sedimentDaysRef = useRef(null);

    // Load Data
    const loadData = useCallback(async () => {
        try {
            const data = await getCategoriesWithItems();

            // Helper: Recursively remove '告别' items（N 级递归）
            const filterOutFarewell = (cats) => {
                return cats.map((cat) => {
                    const cleaned = { ...cat };
                    if (cleaned.items) {
                        cleaned.items = cleaned.items.filter((item) => {
                            if (item.status === "告别") return false;
                            if (item.isStack && item.children) {
                                item.children = item.children.filter(c => c.status !== "告别");
                            }
                            return true;
                        });
                    }
                    if (cleaned.children && cleaned.children.length > 0) {
                        cleaned.children = filterOutFarewell(cleaned.children);
                    }
                    return cleaned;
                });
            };

            setCategories(filterOutFarewell(data));
        } catch (e) {
            console.error("Failed to load data", e);
        }
    }, []);

    useEffect(() => {
        const init = async () => {
            await initDatabase();
            await seedDatabase();
            await Promise.all([
                loadSoulOverrides(),
                cleanupUnnamedItems(),
                cleanupOrphanedItems(),
                cleanupSubcategoryBoards(),
            ]);
            // 读取沉淀设置
            const days = await AsyncStorage.getItem('uncategorized_sediment_days');
            sedimentDaysRef.current = days ? parseInt(days, 10) || null : null;
            await loadData();
        };
        init();

        const unsubscribe = navigation.addListener("focus", async () => {
            // 每次聚焦重新读取设置（用户可能在设置页修改了）
            const days = await AsyncStorage.getItem('uncategorized_sediment_days');
            sedimentDaysRef.current = days ? parseInt(days, 10) || null : null;
            loadData();
        });
        return unsubscribe;
    }, [navigation, loadData]);

    // --- 根据 selectionPath 找到当前选中的分类节点 ---
    const findCategoryById = useCallback((cats, targetId) => {
        for (const cat of cats) {
            if (String(cat.id) === String(targetId)) return cat;
            if (cat.children) {
                const found = findCategoryById(cat.children, targetId);
                if (found) return found;
            }
        }
        return null;
    }, []);

    // 获取 selectionPath 各级对应的分类节点
    const resolvedPath = useMemo(() => {
        const result = [];
        let currentLevel = categories;
        for (const id of selectionPath) {
            const found = currentLevel.find(c => String(c.id) === String(id));
            if (!found) break;
            result.push(found);
            currentLevel = found.children || [];
        }
        return result;
    }, [categories, selectionPath]);

    // 自动清理：删除分类后 selectionPath 可能包含失效 id
    useEffect(() => {
        if (resolvedPath.length < selectionPath.length) {
            setSelectionPath(prev => prev.slice(0, resolvedPath.length));
        }
    }, [resolvedPath.length, selectionPath.length]);

    // 守卫：selectionPath 为空时自动恢复选中「未分类」
    // （编辑模式取消选中其他标题、或删除分类导致路径清空时，自动回填）
    useEffect(() => {
        if (selectionPath.length === 0 && categories.length > 0) {
            setSelectionPath([WAREHOUSE_UNCATEGORIZED_ID]);
        }
    }, [selectionPath.length, categories.length]);

    // 当前最深选中的分类节点
    const selectedCategory = resolvedPath.length > 0 ? resolvedPath[resolvedPath.length - 1] : null;

    // 下一级的子分类列表（用于渲染 pill 行 + 决定 + 按钮位置）
    const childrenAtNextLevel = useMemo(() => {
        if (!selectedCategory) return []; // 未选中任何分类
        return selectedCategory.children || [];
    }, [selectedCategory]);

    // --- 各级 pill 行数据 ---
    // pillRows: 数组的数组，每个元素是该行的 { id, title } 列表
    // pillRows[0] = 一级分类, pillRows[1] = 二级子栏, ...
    const pillRows = useMemo(() => {
        const rows = [];

        // 第 0 行：所有一级分类（含未分类，已由 DB 层注入）
        rows.push(
            categories
                .map(c => ({ id: c.id, title: c.title, color_type: c.color_type }))
        );

        // 后续行：selectionPath 的每一级产生下一级的 children
        let currentLevel = categories;
        for (let i = 0; i < selectionPath.length; i++) {
            const parentNode = currentLevel.find(c => String(c.id) === String(selectionPath[i]));
            if (!parentNode || !parentNode.children || parentNode.children.length === 0) break;
            rows.push(
                parentNode.children.map(c => ({ id: c.id, title: c.title, color_type: c.color_type }))
            );
            currentLevel = parentNode.children;
        }

        return rows;
    }, [categories, selectionPath]);

    // --- selectionPath 操作方法 ---
    const selectAtLevel = useCallback((level, categoryId) => {
        setSelectionPath(prev => {
            const newPath = prev.slice(0, level);
            newPath.push(String(categoryId));
            return newPath;
        });
    }, []);

    const deselectAtLevel = useCallback((level) => {
        setSelectionPath(prev => prev.slice(0, level));
    }, []);

    // --- 获取当前应显示的实体列表 ---
    const getFlatItems = useMemo(() => {
        if (!selectedCategory) return [];

        // 如果选中的分类还有子栏 → 不显示实体，需要继续选择子栏
        if (selectedCategory.children && selectedCategory.children.length > 0) {
            return [];
        }

        // 叶子节点：显示该分类的直属实体
        const items = (selectedCategory.items || []).map(item => ({
            ...item,
            parentCategoryId: selectedCategory.id,
        }));
        items.sort((a, b) => {
            const pinA = a.isPinned ? 1 : 0;
            const pinB = b.isPinned ? 1 : 0;
            if (pinA !== pinB) return pinB - pinA;
            return new Date(b.created_at || b.date || 0) - new Date(a.created_at || a.date || 0);
        });
        return items;
    }, [categories, selectionPath, selectedCategory]);

    // --- 向后兼容：供 FAB 等使用 ---
    const activeCategoryFilter = selectionPath.length > 0
        ? (resolvedPath[0]?.title || 'All')
        : 'All';

    return {
        categories,
        loadData,
        // N 级选择模型
        selectionPath,
        setSelectionPath,
        selectAtLevel,
        deselectAtLevel,
        pillRows,
        resolvedPath,
        selectedCategory,
        childrenAtNextLevel,
        // 向后兼容
        activeCategoryFilter,
        // Derived
        getFlatItems,
    };
}
