/**
 * useWhiteboardLinks — 白板连线计算与编辑 Hook
 *
 * 【架构】
 *   - 固定端口：创建连线时用 O(1) 方向判定存入 source_port/target_port
 *   - 同源多连：source 端点二次拖拽新增分支，不替换原连线
 *   - 拖拽冻结：handleDragMove 只写 ref，drag end 一次性刷新
 *   - per-link SVG：每条连线独立小 SVG（LinkCurve, React.memo）
 *   - 存量兼容：无端口字段的旧连线用动态 O(1) 计算，不写回 DB
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { createWhiteboardLink, deleteLink } from '@shared/database';
import { updateLinkLabel } from "@shared/database";
import { prompt } from "@shared/services/platformDialogs";
import {
    getWhiteboardCardHeight,
    getWhiteboardCardWidth,
    isWhiteboardGroupNodeId,
} from "../whiteboardGeometry";

const LINK_HEIGHT_REFRESH_THROTTLE_MS = 60;

// ── 纯函数 ──

function getLinkType(id) {
    const s = String(id);
    if (isWhiteboardGroupNodeId(s)) return 'group';
    if (s.startsWith('entity_')) return 'item';
    if (s.startsWith('plan_')) return 'plan';
    return 'thought';
}

/** 单端口绝对坐标 — O(1) switch */
function portXY(id, port, cardPosMap, cardHeightMap) {
    const p = cardPosMap.current[String(id)];
    if (!p) return null;
    const w = p.width || getWhiteboardCardWidth(id);
    const h = p.height || getWhiteboardCardHeight(id, cardHeightMap);
    switch (port) {
        case 'right':  return { x: p.x + w,   y: p.y + h / 2 };
        case 'left':   return { x: p.x,       y: p.y + h / 2 };
        case 'bottom': return { x: p.x + w / 2, y: p.y + h };
        default:       return { x: p.x + w / 2, y: p.y };       // 'top'
    }
}

/** O(1) 方向判定最佳端口对 — 仅在创建/重连时调用一次 */
export function bestPorts(id1, id2, cardPosMap, cardHeightMap) {
    const p1 = cardPosMap.current[String(id1)], p2 = cardPosMap.current[String(id2)];
    if (!p1 || !p2) return { sp: 'top', tp: 'top' };
    const w1 = p1.width || getWhiteboardCardWidth(id1), w2 = p2.width || getWhiteboardCardWidth(id2);
    const h1 = p1.height || getWhiteboardCardHeight(id1, cardHeightMap);
    const h2 = p2.height || getWhiteboardCardHeight(id2, cardHeightMap);
    const dx = (p2.x + w2 / 2) - (p1.x + w1 / 2);
    const dy = (p2.y + h2 / 2) - (p1.y + h1 / 2);
    if (Math.abs(dx) > Math.abs(dy)) {
        return dx > 0 ? { sp: 'right', tp: 'left' } : { sp: 'left', tp: 'right' };
    }
    return dy > 0 ? { sp: 'bottom', tp: 'top' } : { sp: 'top', tp: 'bottom' };
}

// ── Hook ──

export default function useWhiteboardLinks({
    links, linksVersion, cardPosMap, cardHeightMap,
    loadLinks, setLinksVersion,
}) {
    const heightRefreshTimerRef = useRef(null);
    const lastHeightRefreshAtRef = useRef(0);

    const scheduleLinksVersionUpdate = useCallback(() => {
        const now = Date.now();
        const elapsed = now - lastHeightRefreshAtRef.current;

        if (elapsed >= LINK_HEIGHT_REFRESH_THROTTLE_MS) {
            lastHeightRefreshAtRef.current = now;
            setLinksVersion(v => v + 1);
            return;
        }

        if (heightRefreshTimerRef.current) {
            clearTimeout(heightRefreshTimerRef.current);
        }
        heightRefreshTimerRef.current = setTimeout(() => {
            lastHeightRefreshAtRef.current = Date.now();
            heightRefreshTimerRef.current = null;
            setLinksVersion(v => v + 1);
        }, LINK_HEIGHT_REFRESH_THROTTLE_MS - elapsed);
    }, [setLinksVersion]);

    useEffect(() => () => {
        if (heightRefreshTimerRef.current) {
            clearTimeout(heightRefreshTimerRef.current);
        }
    }, []);

    const computedLinks = useMemo(() => {
        return links.map(link => {
            // 有固定端口 → 用固定值；无 → O(1) 方向判定（存量兼容）
            let sp = link.source_port, tp = link.target_port;
            if (!sp || !tp) {
                const ports = bestPorts(link.source_id, link.target_id, cardPosMap, cardHeightMap);
                sp = sp || ports.sp;
                tp = tp || ports.tp;
            }
            const s = portXY(link.source_id, sp, cardPosMap, cardHeightMap);
            const t = portXY(link.target_id, tp, cardPosMap, cardHeightMap);
            if (!s || !t) return null;
            return { ...link, pts: { x1: s.x, y1: s.y, x2: t.x, y2: t.y } };
        }).filter(Boolean);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [links, linksVersion, cardPosMap, cardHeightMap]);

    const handleCardHeight = useCallback((cardId, h) => {
        cardHeightMap.current[cardId] = h;
        scheduleLinksVersionUpdate();
    }, [cardHeightMap, scheduleLinksVersionUpdate]);

    const handleLinkReconnect = useCallback(async (oldLink, end, newTargetId) => {
        if (end === 'source') {
            const srcId = String(oldLink.source_id);
            const tgtId = String(newTargetId);
            if (srcId === tgtId) {
                loadLinks();
                return;
            }
            const ports = bestPorts(srcId, tgtId, cardPosMap, cardHeightMap);
            await createWhiteboardLink(
                srcId,
                getLinkType(srcId),
                tgtId,
                getLinkType(tgtId),
                oldLink.source_port || ports.sp,
                ports.tp,
            );
            loadLinks();
            return;
        }

        const srcId = String(oldLink.source_id);
        const tgtId = String(newTargetId);
        if (srcId === tgtId) {
            loadLinks();
            return;
        }

        await deleteLink(
            String(oldLink.source_id),
            String(oldLink.target_id),
            getLinkType(oldLink.target_id),
            'whiteboard',
            getLinkType(oldLink.source_id),
        );
        const { sp, tp } = bestPorts(srcId, tgtId, cardPosMap, cardHeightMap);
        await createWhiteboardLink(srcId, getLinkType(srcId), tgtId, getLinkType(tgtId), sp, tp);
        loadLinks();
    }, [loadLinks, cardPosMap, cardHeightMap]);

    const handleLinkDelete = useCallback(async (oldLink) => {
        await deleteLink(
            String(oldLink.source_id),
            String(oldLink.target_id),
            getLinkType(oldLink.target_id),
            'whiteboard',
            getLinkType(oldLink.source_id),
        );
        loadLinks();
    }, [loadLinks]);

    const handleEditLabel = useCallback((link) => {
        prompt('连线标注', '输入关系描述', [
            { text: '取消', style: 'cancel' },
            { text: '保存', onPress: async (text) => {
                await updateLinkLabel(
                    String(link.source_id),
                    String(link.target_id),
                    text?.trim() || '',
                    'whiteboard',
                );
                loadLinks();
            }},
        ], 'plain-text', link.label || '');
    }, [loadLinks]);

    return {
        computedLinks,
        handleCardHeight,
        handleLinkReconnect,
        handleLinkDelete,
        handleEditLabel,
        getLinkType,
        bestPorts,
        scheduleLinksVersionUpdate,
    };
}
