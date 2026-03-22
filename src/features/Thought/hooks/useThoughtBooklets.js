/**
 * useThoughtBooklets — 3 本常驻册子的状态与逻辑
 *
 * 【职责】
 *   - 抽屉 Tab 状态管理（全部想法、日记本、规划空间、仓库）
 *   - 各册子的容器配置（颜色、图标、计数）
 *   - Tab 内容加载 + displayItems 计算
 *   - 册子点击 → navigation.push（享用原生 iOS 侧滑返回）
 *
 * 从 ThoughtsScreen.js 提取，遵循 dev-principles.md 文件大小红线。
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import * as Haptics from 'expo-haptics';
import { getAllNodes, getAllGoalBoardIds } from '@shared/database';

export default function useThoughtBooklets({
    thoughts, plans = [], categoryBoards = [], isInsidePile,
    navigation, initialBookletTab,
}) {
    // 如果是从书架 push 进来的，初始为对应 Tab；否则为书架默认
    const [activeDrawerTab, setActiveDrawerTab] = useState(
        initialBookletTab || '__default__'
    );
    const [tabContentItems, setTabContentItems] = useState([]);
    const [allGoalBoardIds, setAllGoalBoardIds] = useState(new Set());

    useEffect(() => {
        let mounted = true;
        getAllGoalBoardIds().then(ids => {
            if (mounted) setAllGoalBoardIds(new Set(ids.map(id => String(id))));
        });
        return () => { mounted = false; };
    }, [thoughts]);

    // 初始 Tab 内容加载（push 进来时）
    useEffect(() => {
        if (initialBookletTab && initialBookletTab !== '__default__') {
            loadTabContent(initialBookletTab);
        }
    }, []);

    // ── 册子配置 ──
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
        ).length;
    }, [thoughts, plans, categoryBoards]);

    const allContainers = useMemo(() => {
        const result = [
            {
                id: '__all__', title: '全部想法', subtitle: '散装与碎片',
                tabType: '__all__', icon: 'layers-outline',
                color: '#8E8E93', bgColor: 'rgba(245,245,247,0.8)', textColor: '#1C1C1E', subColor: '#8E8E93',
                count: looseThoughtCount,
            },
        ];

        if (diaryPile) {
            result.push({
                id: diaryPile.id, title: '日记本', subtitle: '每日记录',
                tabType: '__diary__', icon: 'book-outline',
                color: '#FF9500', bgColor: '#FFF8F0', textColor: '#8B5E34', subColor: '#C49A6C',
                count: diaryPile.child_count ?? 0,
            });
        }

        const goalBoardIds = new Set(
            plans.filter(p => p.type === 'goal' && p.board_id).map(p => p.board_id)
        );
        if (goalBoardIds.size > 0) {
            result.push({
                id: '__boards__', title: '规划空间', subtitle: '目标白板',
                tabType: '__boards__', icon: 'map-outline',
                color: '#007AFF', bgColor: '#0A3D7A', textColor: '#FFFFFF', subColor: 'rgba(255,255,255,0.6)',
                count: goalBoardIds.size,
            });
        }

        if (categoryBoards.length > 0) {
            result.push({
                id: '__warehouse__', title: '实体仓库', subtitle: '物品归档',
                tabType: '__warehouse__', icon: 'cube-outline',
                color: '#34C759', bgColor: '#F0FAF2', textColor: '#1B6B2D', subColor: '#6BAF7B',
                count: categoryBoards.length,
            });
        }

        return result;
    }, [thoughts, categoryBoards, diaryPile, plans, looseThoughtCount]);

    // ── Tab 内容加载 ──
    const loadTabContent = useCallback(async (tabId) => {
        if (tabId === '__default__' || tabId === '__all__' || tabId === '__boards__' || tabId === '__warehouse__') {
            setTabContentItems([]);
            return;
        }
        const children = await getAllNodes(tabId);
        setTabContentItems(children);
    }, []);

    // 册子点击回调 → navigation.push（原生 iOS 侧滑返回）
    const handleBookletPress = useCallback((container, _layout) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        navigation.push('ThoughtPile', {
            bookletTab: container.id,
            bookletTitle: container.title,
        });
    }, [navigation]);

    // ── 最终显示的内容 ──
    const displayItems = useMemo(() => {
        if (isInsidePile) return thoughts;

        if (activeDrawerTab === '__default__') return [];
        if (activeDrawerTab === '__all__') {
            const warehouseBoardIds = new Set(
                categoryBoards.map(cb => String(cb.boardId))
            );
            return thoughts.filter(t =>
                t.status !== '__diary_pile__'
                && !(t.type === 'board' && allGoalBoardIds.has(String(t.id)))
                && !(t.type === 'board' && warehouseBoardIds.has(String(t.id)))
            );
        }
        if (activeDrawerTab === '__boards__') {
            const goalBoardIds = new Set(
                plans.filter(p => p.type === 'goal' && p.board_id).map(p => p.board_id)
            );
            return thoughts.filter(t => t.type === 'board' && goalBoardIds.has(t.id));
        }
        if (activeDrawerTab === '__warehouse__') {
            return categoryBoards.map(cb => ({
                id: cb.boardId,
                title: cb.categoryTitle || cb.boardTitle,
                type: 'board',
                child_count: cb.itemCount,
                _warehouseCategoryId: cb.categoryId,
            }));
        }
        return tabContentItems;
    }, [isInsidePile, thoughts, activeDrawerTab, tabContentItems, categoryBoards, plans]);

    return {
        activeDrawerTab, setActiveDrawerTab,
        allContainers,
        displayItems,
        loadTabContent,
        handleBookletPress,
    };
}
