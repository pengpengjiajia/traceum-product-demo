import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { Animated } from "react-native";
import * as Haptics from "expo-haptics";
import {
    initDatabase,
    getCategoriesWithItems,
    seedDatabase,
    getRecentItems,
    getUncategorizedItems,
} from "@shared/database";
import { loadSoulOverrides } from "@shared/theme/constants";

/**
 * useHomeData
 * 封装主页数据的加载、过滤、最近面板动画逻辑。
 */
export function useHomeData(navigation) {
    const [categories, setCategories] = useState([]);
    const [recentItems, setRecentItems] = useState([]);
    const [uncategorizedItems, setUncategorizedItems] = useState([]);

    // Pull-to-reveal recent items (overlay panel approach)
    const categoryListRef = useRef(null);
    const isRecentOpen = useRef(false);
    const hasTriggeredHaptic = useRef(false);
    const scrollYRef = useRef(0);
    const scrollYAnim = useRef(new Animated.Value(0)).current;
    // ⚠️ 以下最近实体面板动画参数已调试完毕，勿修改（见 _agents/workflows/gesture-principles.md）
    const recentPanelAnim = useRef(new Animated.Value(0)).current;
    const RECENT_PANEL_MAX = 200; // ⚠️ 勿改

    const openRecentPanel = useCallback(() => {
        if (isRecentOpen.current) return;
        isRecentOpen.current = true;
        Animated.timing(recentPanelAnim, {
            toValue: RECENT_PANEL_MAX, duration: 300, useNativeDriver: false,
        }).start();
    }, []);

    const closeRecentPanel = useCallback(() => {
        if (!isRecentOpen.current) return;
        isRecentOpen.current = false;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.timing(recentPanelAnim, {
            toValue: 0, duration: 300, useNativeDriver: false,
        }).start();
    }, []);

    // Flat All Items Mode Filters
    const [activeCategoryFilter, setActiveCategoryFilter] = useState("All");
    const [activeSubFilter, setActiveSubFilter] = useState("全部");

    // Load Data
    const loadData = useCallback(async () => {
        try {
            const data = await getCategoriesWithItems();

            // Helper: Recursively remove '告别' items
            const filterOutFarewell = (items) => {
                if (!items) return [];
                return items.filter((item) => {
                    if (item.status === "告别") return false;
                    if (item.isStack && item.children) {
                        item.children = filterOutFarewell(item.children);
                    }
                    return true;
                });
            };

            const cleanedData = data.map((cat) => {
                if (cat.items) {
                    cat.items = filterOutFarewell(cat.items);
                }
                if (cat.children) {
                    cat.children.forEach((subCat) => {
                        if (subCat.items) {
                            subCat.items = filterOutFarewell(subCat.items);
                        }
                    });
                }
                return cat;
            });

            setCategories(cleanedData);

            const recent = await getRecentItems(10);
            setRecentItems(recent);

            const uncategorized = await getUncategorizedItems();
            setUncategorizedItems(uncategorized);
        } catch (e) {
            console.error("Failed to load data", e);
        }
    }, []);

    useEffect(() => {
        const init = async () => {
            await initDatabase();
            await seedDatabase();
            await loadSoulOverrides();
            await loadData();
        };
        init();

        const unsubscribe = navigation.addListener("focus", () => {
            loadData();
        });
        return unsubscribe;
    }, [navigation, loadData]);

    // Category hierarchy map
    const categoryHierarchyMap = useMemo(() => {
        const map = {};
        const traverse = (cats, topLevelName) => {
            cats.forEach((c) => {
                const currentTop = topLevelName || c.title;
                map[c.id] = { title: c.title, topLevel: currentTop };
                if (c.children) traverse(c.children, currentTop);
            });
        };
        traverse(categories, null);
        return map;
    }, [categories]);

    // Dynamic sub filters
    const dynamicSubFilters = useMemo(() => {
        if (activeCategoryFilter === "All") return [];
        const activeCat = categories.find((c) => c.title === activeCategoryFilter);
        if (!activeCat || !activeCat.children || activeCat.children.length === 0) return [];
        return ["全部", ...activeCat.children.map((child) => child.title)];
    }, [categories, activeCategoryFilter]);

    // Flat items for masonry view
    const getFlatItems = useMemo(() => {
        let all = [];
        const traverse = (cats, parentCatName) => {
            cats.forEach((c) => {
                const topLevelName = parentCatName || c.title;
                if (c.items) {
                    c.items.forEach((item) => {
                        all.push({
                            ...item,
                            topLevelCategoryName: topLevelName,
                            parentCategoryId: c.id,
                            subCategoryName: topLevelName === c.title ? null : c.title,
                        });
                    });
                }
                if (c.children) traverse(c.children, topLevelName);
            });
        };
        traverse(categories, null);
        all.sort(
            (a, b) =>
                new Date(b.created_at || b.date || 0) -
                new Date(a.created_at || a.date || 0),
        );

        // When 'All' (未分类), show uncategorized items
        if (activeCategoryFilter === "All") {
            return uncategorizedItems.map(item => ({
                ...item,
                topLevelCategoryName: null,
                parentCategoryId: null,
                subCategoryName: null,
            }));
        }

        let filtered = all;
        filtered = filtered.filter(
            (item) => item.topLevelCategoryName === activeCategoryFilter,
        );
        if (activeSubFilter !== "全部") {
            filtered = filtered.filter(
                (item) => item.subCategoryName === activeSubFilter,
            );
        }
        return filtered;
    }, [categories, activeCategoryFilter, activeSubFilter, uncategorizedItems]);

    return {
        categories, setCategories,
        recentItems, uncategorizedItems,
        loadData,
        // Recent panel
        categoryListRef, isRecentOpen, hasTriggeredHaptic, scrollYRef,
        scrollYAnim, recentPanelAnim,
        openRecentPanel, closeRecentPanel,
        // Filters
        activeCategoryFilter, setActiveCategoryFilter,
        activeSubFilter, setActiveSubFilter,
        dynamicSubFilters,
        // Derived
        categoryHierarchyMap, getFlatItems,
    };
}
