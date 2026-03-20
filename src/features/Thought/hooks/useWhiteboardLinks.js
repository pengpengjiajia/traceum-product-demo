/**
 * useWhiteboardLinks — 白板连线计算与编辑 Hook
 *
 * 【职责】
 *   - 连线端点坐标计算（getNearestPorts）
 *   - 连线编辑（重连、删除、标注）
 *   - computedLinks 缓存（useMemo）
 *
 * 从 WhiteboardScreen.js 提取，遵循 dev-principles 文件大小红线。
 */

import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { getPortPositions, CARD_W } from '../components/WhiteboardCard';
import { ENTITY_CARD_W } from '../components/EntityWhiteboardCard';
import { PLAN_CARD_W } from '../components/PlanWhiteboardCard';
import { createLink, deleteLink } from '@shared/database';
import { updateLinkLabel } from '@shared/database/graph';

const CARD_H = 90;

// ── 纯函数 ──

function getCardWidth(id) {
    const s = String(id);
    if (s.startsWith('entity_')) return ENTITY_CARD_W;
    if (s.startsWith('plan_')) return PLAN_CARD_W;
    return CARD_W;
}

function getLinkType(id) {
    const s = String(id);
    if (s.startsWith('entity_')) return 'item';
    if (s.startsWith('plan_')) return 'plan';
    return 'thought';
}

function makeCurvePath(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const isH = Math.abs(dx) > Math.abs(dy);
    const off = Math.min(Math.max(Math.abs(isH ? dx : dy) * 0.4, 40), 200);
    let cx1, cy1, cx2, cy2;
    if (isH) { cx1 = x1 + (dx > 0 ? off : -off); cy1 = y1; cx2 = x2 - (dx > 0 ? off : -off); cy2 = y2; }
    else { cx1 = x1; cy1 = y1 + (dy > 0 ? off : -off); cx2 = x2; cy2 = y2 - (dy > 0 ? off : -off); }
    return { d: `M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`, cx2, cy2 };
}

function arrowHead(x1, y1, x2, y2, cx2, cy2) {
    const tdx = x2 - (cx2 ?? x1), tdy = y2 - (cy2 ?? y1);
    const len = Math.hypot(tdx, tdy);
    if (len < 1) return '0,0 0,0 0,0';
    const size = 7, ux = tdx / len, uy = tdy / len, px = -uy, py = ux;
    return `${x2},${y2} ${x2 - ux * size + px * size * 0.5},${y2 - uy * size + py * size * 0.5} ${x2 - ux * size - px * size * 0.5},${y2 - uy * size - py * size * 0.5}`;
}

// ── Hook ──

export default function useWhiteboardLinks({
    links, linksVersion, cardPosMap, cardHeightMap,
    loadLinks, setLinksVersion,
}) {
    const getNearestPorts = useCallback((id1, id2) => {
        const p1 = cardPosMap.current[id1], p2 = cardPosMap.current[id2];
        if (!p1 || !p2) return null;
        const h1 = cardHeightMap.current[id1] || CARD_H, h2 = cardHeightMap.current[id2] || CARD_H;
        const w1 = getCardWidth(id1), w2 = getCardWidth(id2);
        const ports1 = getPortPositions(w1, h1), ports2 = getPortPositions(w2, h2);
        let best = null, bestDist = Infinity;
        for (const [, pp1] of Object.entries(ports1)) {
            for (const [, pp2] of Object.entries(ports2)) {
                const ax = p1.x + pp1.x, ay = p1.y + pp1.y;
                const bx = p2.x + pp2.x, by = p2.y + pp2.y;
                const d = Math.hypot(ax - bx, ay - by);
                if (d < bestDist) { bestDist = d; best = { x1: ax, y1: ay, x2: bx, y2: by }; }
            }
        }
        return best;
    }, [cardPosMap, cardHeightMap]);

    const handleCardHeight = useCallback((cardId, h) => {
        cardHeightMap.current[cardId] = h;
        setLinksVersion(v => v + 1);
    }, [cardHeightMap, setLinksVersion]);

    const handleLinkReconnect = useCallback(async (oldLink, end, newTargetId) => {
        await deleteLink(String(oldLink.source_id), String(oldLink.target_id), getLinkType(oldLink.target_id));
        if (end === 'source') await createLink(String(newTargetId), getLinkType(newTargetId), String(oldLink.target_id), getLinkType(oldLink.target_id));
        else await createLink(String(oldLink.source_id), getLinkType(oldLink.source_id), String(newTargetId), getLinkType(newTargetId));
        loadLinks();
    }, [loadLinks]);

    const handleLinkDelete = useCallback(async (oldLink) => {
        await deleteLink(String(oldLink.source_id), String(oldLink.target_id), getLinkType(oldLink.target_id));
        loadLinks();
    }, [loadLinks]);

    const handleEditLabel = useCallback((link) => {
        Alert.prompt('连线标注', '输入关系描述', [
            { text: '取消', style: 'cancel' },
            { text: '保存', onPress: async (text) => {
                await updateLinkLabel(String(link.source_id), String(link.target_id), text?.trim() || '');
                loadLinks();
            }},
        ], 'plain-text', link.label || '');
    }, [loadLinks]);

    const computedLinks = useMemo(() => {
        return links.map(link => {
            const pts = getNearestPorts(link.source_id, link.target_id);
            if (!pts) return null;
            const curve = makeCurvePath(pts.x1, pts.y1, pts.x2, pts.y2);
            const arrow = arrowHead(pts.x1, pts.y1, pts.x2, pts.y2, curve.cx2, curve.cy2);
            const midX = (pts.x1 + pts.x2) / 2, midY = (pts.y1 + pts.y2) / 2;
            return { ...link, pts, curve, arrow, midX, midY };
        }).filter(Boolean);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [links, linksVersion, getNearestPorts]);

    return {
        computedLinks,
        handleCardHeight,
        handleLinkReconnect,
        handleLinkDelete,
        handleEditLabel,
        getLinkType,
    };
}
