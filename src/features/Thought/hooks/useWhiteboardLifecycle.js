/**
 * useWhiteboardLifecycle — 白板生命周期管理
 *
 * 【职责】
 *   - Board 切换时 reset state
 *   - 主初始化 effect（per-type 布局准备、loadAll、scroll 定位）
 *   - Focus re-entry（返回白板时刷新数据 + 恢复 scrollEnabled）
 *   - Canvas layout 回调
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
    ensureBoardPositions,
    ensureSubcategoryGroups, ensureItemBoardPositions,
    ensureUncategorizedItemPositions,
    ensureStageGroups, ensureGoalBoardLayout,
    getBoardGroups,
} from '@shared/database';
import {
    ensurePanoramaBoardLayout, ensurePanoramaGoalLinks,
} from '@shared/database/goalBoardQueries';

const CANVAS_SIZE = 3000;

export default function useWhiteboardLifecycle({
    board, boardType, categoryId, goalId, boardTypeReady,
    loadAll, cardPosMap, resetAllState,
    jumpTo, navigation,
}) {
    const hasMounted = useRef(false);
    const loadAllRef = useRef(loadAll);
    useEffect(() => { loadAllRef.current = loadAll; }, [loadAll]);

    const [canvasReady, setCanvasReady] = useState(false);

    // ═══ Board change reset (handles navigation reuse) ═══
    const prevBoardId = useRef(board?.id);
    useEffect(() => {
        if (prevBoardId.current && prevBoardId.current !== board?.id) {
            setCanvasReady(false);
            hasMounted.current = false;
            resetAllState();
        }
        prevBoardId.current = board?.id;
    }, [board?.id, resetAllState]);

    // ═══ Main initialization effect ═══
    useEffect(() => {
        if (!board?.id || !boardTypeReady) return;

        // Reset for fresh init
        setCanvasReady(false);
        cardPosMap.current = {};

        let cancelled = false;

        (async () => {
            // Per-type initialization
            if (boardType === 'thought') {
                await ensureBoardPositions(board.id);
            } else if (boardType === 'warehouse' && categoryId) {
                const isUncategorized = categoryId === '__uncategorized__';
                await ensureBoardPositions(board.id);
                if (!isUncategorized) {
                    await ensureSubcategoryGroups(board.id, categoryId);
                    await ensureItemBoardPositions(categoryId);
                } else {
                    await ensureUncategorizedItemPositions();
                }
            } else if (boardType === 'goal' && goalId) {
                await ensureStageGroups(board.id, goalId);
                await ensureGoalBoardLayout(goalId);
            } else if (boardType === 'panorama') {
                await ensurePanoramaBoardLayout(board.id);
                await ensurePanoramaGoalLinks(board.id);
            }

            if (cancelled) return;
            await loadAllRef.current();
            hasMounted.current = true;

            if (cancelled) return;

            // Compute initial viewport
            const allPositions = Object.values(cardPosMap.current);
            try {
                const groupRows = await getBoardGroups(board.id);
                groupRows.forEach(g => {
                    if (g.x != null && g.y != null) allPositions.push({ x: g.x, y: g.y });
                });
            } catch (e) { /* ignore */ }

            let initX, initY;
            if (allPositions.length === 0) {
                initX = CANVAS_SIZE / 3;
                initY = CANVAS_SIZE / 3;
            } else {
                let minX = Infinity, minY = Infinity;
                for (const p of allPositions) {
                    if (p.x < minX) minX = p.x;
                    if (p.y < minY) minY = p.y;
                }
                initX = Math.max(0, minX - 40);
                initY = Math.max(0, minY - 40);
            }

            if (cancelled) return;
            setCanvasReady(true);
            // 直接跳转，无需 setTimeout 防御
            jumpTo?.(initX, initY);
        })();

        return () => { cancelled = true; };
    }, [board?.id, boardType, categoryId, goalId, boardTypeReady]);

    // ═══ Focus re-entry ═══
    useEffect(() => {
        const u = navigation.addListener('focus', async () => {
            if (!board?.id || !boardTypeReady) return;
            cardPosMap.current = {};
            if (boardType === 'goal' && goalId && board?.id) {
                await ensureStageGroups(board.id, goalId);
                await ensureGoalBoardLayout(goalId);
            } else if (boardType === 'panorama' && board?.id) {
                await ensurePanoramaBoardLayout(board.id);
                await ensurePanoramaGoalLinks(board.id);
            }
            await loadAllRef.current();
            const allPos = Object.values(cardPosMap.current);
            if (allPos.length > 0) {
                let minX = Infinity, minY = Infinity;
                for (const p of allPos) {
                    if (p.x < minX) minX = p.x;
                    if (p.y < minY) minY = p.y;
                }
                jumpTo?.(Math.max(0, minX - 40), Math.max(0, minY - 40));
            }
        });
        return u;
    }, [navigation, boardType, goalId, board?.id, boardTypeReady]);

    // ═══ Canvas layout handler（已废弃，保留接口兼容性）═══
    const handleCanvasLayout = useCallback(() => {}, []);

    return { canvasReady, handleCanvasLayout };
}
