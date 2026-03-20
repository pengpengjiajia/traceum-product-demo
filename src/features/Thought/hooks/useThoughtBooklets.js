/**
 * useThoughtBooklets — 3 本常驻册子的状态与逻辑
 *
 * 【职责】
 *   - 抽屉 Tab 状态管理（全部想法、日记本、规划空间、仓库）
 *   - 各册子的容器配置（颜色、图标、计数）
 *   - Tab 内容加载 + displayItems 计算
 *   - 左侧边缘右滑返回书架手势
 *
 * 从 ThoughtsScreen.js 提取，遵循 dev-principles.md 文件大小红线。
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Dimensions, Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import { getAllNodes, getAllGoalBoardIds } from '@shared/database';

export default function useThoughtBooklets({
    thoughts, plans = [], categoryBoards = [], isInsidePile, handleBookOpen,
}) {
    const [activeDrawerTab, setActiveDrawerTab] = useState('__default__');
    const [tabContentItems, setTabContentItems] = useState([]);
    const [allGoalBoardIds, setAllGoalBoardIds] = useState(new Set());

    useEffect(() => {
        let mounted = true;
        getAllGoalBoardIds().then(ids => {
            if (mounted) setAllGoalBoardIds(new Set(ids.map(id => String(id))));
        });
        return () => { mounted = false; };
    }, [thoughts]);

    // ── 左侧边缘右滑返回书架手势（跟手动画） ──
    const activeTabRef = useRef(activeDrawerTab);
    useEffect(() => { activeTabRef.current = activeDrawerTab; }, [activeDrawerTab]);

    const swipeX = useRef(new Animated.Value(0)).current;
    const screenW = Dimensions.get('window').width;
    const SWIPE_THRESHOLD = screenW * 0.4;

    const swipeBackPan = useMemo(() => PanResponder.create({
        onMoveShouldSetPanResponder: (evt, gs) => {
            return activeTabRef.current !== '__default__'
                && evt.nativeEvent.pageX < 35
                && gs.dx > 8
                && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5;
        },
        onPanResponderGrant: () => {
            swipeX.setValue(0);
        },
        onPanResponderMove: (_evt, gs) => {
            if (gs.dx > 0) swipeX.setValue(gs.dx);
        },
        onPanResponderRelease: (_evt, gs) => {
            if (gs.dx > SWIPE_THRESHOLD || gs.vx > 0.5) {
                Animated.timing(swipeX, {
                    toValue: screenW,
                    duration: 200,
                    useNativeDriver: true,
                }).start(() => {
                    Haptics.selectionAsync();
                    setActiveDrawerTab('__default__');
                    setTabContentItems([]);
                    swipeX.setValue(0);
                });
            } else {
                Animated.spring(swipeX, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 120,
                    friction: 14,
                }).start();
            }
        },
        onPanResponderTerminate: () => {
            Animated.spring(swipeX, {
                toValue: 0,
                useNativeDriver: true,
            }).start();
        },
    }), []);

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
                color: '#8E8E93', bgColor: 'rgba(255,255,255,0.7)', textColor: '#1C1C1E', subColor: '#AEAEB2',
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

    // 册子点击回调
    const handleBookletPress = useCallback((container, layout) => {
        const bookObj = {
            id: container.id,
            title: container.title,
            type: 'pile',
            isBooklet: true,
        };
        handleBookOpen(bookObj, layout);
    }, [handleBookOpen]);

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
        swipeX, swipeBackPan,
        allContainers,
        displayItems,
        loadTabContent,
        handleBookletPress,
    };
}
