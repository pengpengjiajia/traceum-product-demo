import { useState, useRef, useCallback } from "react";
import { Animated, PanResponder } from "react-native";
import * as Haptics from "expo-haptics";
import { reorderItems, moveItem } from "@shared/database";

/**
 * useDragReorder
 *
 * 全部使用 transform (translateX/Y + scale) + useNativeDriver:true
 * 确保 60fps 流畅拖拽。
 *
 * 架构：PanResponder 常驻主 View，通过 onMoveShouldSetPanResponderCapture
 * 在长按激活后抢占手势。
 */
export function useDragReorder({ categories, loadData }) {
    const [dragActive, setDragActive] = useState(false);
    const dragRef = useRef(null);
    const lastSlotRef = useRef(null);
    const lastHapticTime = useRef(0); // 节流：防止边界抖动连振

    // 全部使用 transform 兼容 useNativeDriver:true
    const translateX = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(0)).current;
    const dragScale = useRef(new Animated.Value(0)).current;

    // Category layout registry
    const categoryLayouts = useRef({});

    // Stable refs for PanResponder closure
    const categoriesRef = useRef(categories);
    categoriesRef.current = categories;
    const loadDataRef = useRef(loadData);
    loadDataRef.current = loadData;

    // --- Register category drop zones ---
    const measureAndRegister = useCallback((categoryId, ref) => {
        if (ref) {
            setTimeout(() => {
                ref.measureInWindow((x, y, w, h) => {
                    if (w > 0 && h > 0) {
                        categoryLayouts.current[categoryId] = { x, y, width: w, height: h };
                    }
                });
            }, 300);
        }
    }, []);

    // --- Start Drag ---
    const startDrag = useCallback((item, categoryId, pageX, pageY, cardWidth, cardHeight) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        const cw = cardWidth || 100;
        const ch = cardHeight || 100;

        dragRef.current = {
            item,
            sourceCategoryId: categoryId,
            cardWidth: cw,
            cardHeight: ch,
        };
        lastSlotRef.current = null;

        // 直接设置初始位置（手指位置 - 卡片一半 = 卡片左上角）
        translateX.setValue(pageX - cw / 2);
        translateY.setValue(pageY - ch / 2);

        // 弹出动画
        Animated.spring(dragScale, {
            toValue: 1.05,
            useNativeDriver: true,
            tension: 200,
            friction: 10,
        }).start();

        setDragActive(true);
    }, []);

    // --- PanResponder ---
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onStartShouldSetPanResponderCapture: () => false,

            // 拖拽激活后，Capture 阶段抢占
            onMoveShouldSetPanResponder: () => !!dragRef.current,
            onMoveShouldSetPanResponderCapture: () => !!dragRef.current,

            onPanResponderGrant: () => { },

            onPanResponderMove: (evt) => {
                if (!dragRef.current) return;
                const { pageX, pageY } = evt.nativeEvent;
                const { cardWidth, cardHeight, sourceCategoryId } = dragRef.current;
                translateX.setValue(pageX - cardWidth / 2);
                translateY.setValue(pageY - cardHeight / 2);

                // 实时检测当前悬停栏位，变化时振动
                const targetCatId = findTargetCategory(pageX, pageY);
                let slotKey = null;
                if (targetCatId && targetCatId !== sourceCategoryId) {
                    slotKey = `cross:${targetCatId}`;
                } else if (targetCatId === sourceCategoryId) {
                    const layout = categoryLayouts.current[sourceCategoryId];
                    if (layout) {
                        const relX = pageX - layout.x;
                        const relY = pageY - layout.y - 40;
                        const col = Math.min(2, Math.max(0, Math.floor(relX / (cardWidth + 10))));
                        const row = Math.max(0, Math.floor(relY / (cardHeight + 16)));
                        slotKey = `same:${row * 3 + col}`;
                    }
                }
                if (slotKey && slotKey !== lastSlotRef.current) {
                    const now = Date.now();
                    if (now - lastHapticTime.current > 150) {
                        lastSlotRef.current = slotKey;
                        lastHapticTime.current = now;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                }
            },

            onPanResponderRelease: (evt) => {
                if (!dragRef.current) return;
                const { pageX, pageY } = evt.nativeEvent;
                handleDropInternal(pageX, pageY);
            },

            onPanResponderTerminate: () => {
                cancelDragInternal();
            },
        }),
    ).current;

    // --- Find target category ---
    const findTargetCategory = (pageX, pageY) => {
        for (const [catId, layout] of Object.entries(categoryLayouts.current)) {
            if (
                pageX >= layout.x && pageX <= layout.x + layout.width &&
                pageY >= layout.y && pageY <= layout.y + layout.height
            ) {
                return catId;
            }
        }
        return null;
    };

    // --- Get items of a category ---
    const getCategoryItems = (categoryId) => {
        const findCat = (list) => {
            for (const c of list) {
                if (c.id === categoryId) return c;
                if (c.children) { const f = findCat(c.children); if (f) return f; }
            }
            return null;
        };
        return findCat(categoriesRef.current)?.items || [];
    };

    // --- Handle Drop ---
    const handleDropInternal = async (dropX, dropY) => {
        if (!dragRef.current) return;
        const { item, sourceCategoryId, cardWidth, cardHeight } = dragRef.current;
        const targetCategoryId = findTargetCategory(dropX, dropY);

        if (targetCategoryId && targetCategoryId !== sourceCategoryId) {
            await moveItem(item.id, targetCategoryId);
            await loadDataRef.current();
        } else if (targetCategoryId === sourceCategoryId) {
            const items = getCategoryItems(sourceCategoryId);
            if (items.length > 1) {
                const oldIndex = items.findIndex((i) => i.id === item.id);
                if (oldIndex >= 0) {
                    const layout = categoryLayouts.current[sourceCategoryId];
                    if (layout) {
                        const relativeX = dropX - layout.x;
                        const relativeY = dropY - layout.y - 40;
                        const colWidth = cardWidth + 10;
                        const rowHeight = cardHeight + 16;
                        const col = Math.min(2, Math.max(0, Math.floor(relativeX / colWidth)));
                        const row = Math.max(0, Math.floor(relativeY / rowHeight));
                        let newIndex = Math.min(items.length - 1, row * 3 + col);

                        if (newIndex !== oldIndex) {
                            const reordered = [...items];
                            const [movedItem] = reordered.splice(oldIndex, 1);
                            reordered.splice(newIndex, 0, movedItem);
                            await reorderItems(reordered.map((i) => i.id));
                            await loadDataRef.current();
                        }
                    }
                }
            }
        }

        cancelDragInternal();
    };

    // --- Cancel Drag ---
    const cancelDragInternal = () => {
        Animated.timing(dragScale, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
        }).start(() => {
            dragRef.current = null;
            setDragActive(false);
        });
    };

    return {
        dragActive,
        dragItem: dragRef.current?.item || null,
        startDrag,
        panResponder,
        cancelDrag: cancelDragInternal,
        measureAndRegister,
        // 全部使用 transform，兼容 useNativeDriver:true
        dragOverlayStyle: {
            position: "absolute",
            zIndex: 9999,
            transform: [
                { translateX },
                { translateY },
                { scale: dragScale },
            ],
        },
    };
}
