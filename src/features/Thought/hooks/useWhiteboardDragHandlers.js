/**
 * useWhiteboardDragHandlers — 白板拖拽、点击、分组、端口操作
 *
 * 【职责】
 *   - Thought / Entity / Plan 卡片的 drag + press 回调
 *   - Edit mode 选中切换
 *   - Port drag → 创建连线
 *   - 分组框 CRUD + 分组拖拽（成员卡片同步移动）
 *   - 便签 drag + edit
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import { useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
    updateBoardPosition, updateThought, syncMentionLinks, deleteThought,
    updateItemBoardPosition, removeItemFromBoard,
    updatePlanBoardPosition, removePlanFromBoard, updatePlanDetails,
    createBoardGroup, deleteBoardGroup, assignCardsToGroup, unassignCardFromGroup,
    updateBoardGroupPosition, updateBoardGroupSize, updateBoardGroupTitle,
    updateBoardNote, deleteBoardNote,
    createWhiteboardLink,
} from '@shared/database';
import { CARD_W } from '@engines/whiteboard/cards/WhiteboardCard';

const CARD_H = 90;

export default function useWhiteboardDragHandlers({
    board, boardType, navigation, editMode,
    cards, setCards, entityCards, setEntityCards, planCards, setPlanCards,
    groups, links, cardPosMap, cardHeightMap,
    setLinksVersion, setSelectedCards, selectedCards,
    setScrollEnabled, setTempLine, tempLineRef,
    loadAll, loadLinks, loadNotes, loadGroups,
    bestPorts,
}) {
    // ═══ Thought Card Handlers ═══
    const handleDragEnd = useCallback(async (id, x, y) => {
        await updateBoardPosition(id, x, y);
        cardPosMap.current[id] = { x, y };
        // Drag-out-of-group detection
        const card = cards.find(c => String(c.id) === String(id));
        if (card?.board_group_id) {
            const group = groups.find(g => String(g.id) === String(card.board_group_id));
            if (group) {
                const cx = x + CARD_W / 2, cy = y + CARD_H / 2;
                if (cx < group.x || cx > group.x + group.width || cy < group.y || cy > group.y + group.height) {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    await unassignCardFromGroup(id);
                    setCards(prev => prev.map(c =>
                        String(c.id) === String(id) ? { ...c, board_x: x, board_y: y, board_group_id: null } : c
                    ));
                    return;
                }
            }
        }
        setCards(prev => prev.map(c => c.id === id ? { ...c, board_x: x, board_y: y } : c));
        setLinksVersion(v => v + 1);
    }, [cards, groups]);

    const handleDragMove = useCallback((id, x, y) => {
        cardPosMap.current[id] = { x, y };
    }, []);

    const handleCardPress = useCallback((item) => {
        navigation.navigate('BioDetail', {
            bioItem: item,
            onSave: async (savedItem) => {
                await updateThought(savedItem.id, savedItem.title, savedItem.content,
                    savedItem.date, savedItem.images, undefined, savedItem.color || null);
                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                loadAll();
            },
            onDelete: () => loadAll(),
        });
    }, [navigation, loadAll]);

    // ═══ Entity Card Handlers (warehouse) ═══
    const handleEntityPress = useCallback((item) => {
        navigation.navigate('AddItem', {
            item, onSave: () => loadAll(),
        });
    }, [navigation, loadAll]);

    const handleEntityDragEnd = useCallback(async (cardId, x, y) => {
        const realId = String(cardId).replace('entity_', '');
        await updateItemBoardPosition(realId, x, y);
        cardPosMap.current[cardId] = { x, y };
        setEntityCards(prev => prev.map(c => c.id === realId ? { ...c, board_x: x, board_y: y } : c));
        setLinksVersion(v => v + 1);
    }, []);

    const handleEntityDragMove = useCallback((cardId, x, y) => {
        cardPosMap.current[cardId] = { x, y };
    }, []);

    // ═══ Plan Card Handlers ═══
    const handlePlanDragEnd = useCallback(async (cardId, x, y) => {
        const realId = String(cardId).replace('plan_', '');
        await updatePlanBoardPosition(realId, x, y);
        cardPosMap.current[cardId] = { x, y };
        setPlanCards(prev => prev.map(c => c.id === realId ? { ...c, board_x: x, board_y: y } : c));
        setLinksVersion(v => v + 1);
    }, []);

    const handlePlanDragMove = useCallback((cardId, x, y) => {
        cardPosMap.current[cardId] = { x, y };
    }, []);

    // 短按：打开想法模板（BioDetail 编辑器）
    const handlePlanPress = useCallback((item, planType) => {
        navigation.navigate('BioDetail', {
            bioItem: {
                id: item.id,
                title: item.title,
                content: item.content || '',
                date: item.start_date || item.created_at,
                type: 'bio',
            },
            onSave: async (savedItem) => {
                await updatePlanDetails(
                    savedItem.id,
                    savedItem.title,
                    savedItem.content,
                    savedItem.date || item.start_date,
                    item.end_date || null,
                );
                await syncMentionLinks(savedItem.id, planType, savedItem.content || '');
                loadAll();
            },
            onDelete: () => loadAll(),
        });
    }, [navigation, loadAll]);

    // 长按：回到规划页
    const handlePlanLongPress = useCallback(async (item, planType) => {
        navigation.navigate('Main', { screen: 'Schedule' });
    }, [navigation]);

    // ═══ Edit Mode ═══
    const handleSelect = useCallback((cardId) => {
        setSelectedCards(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) next.delete(cardId);
            else next.add(cardId);
            return next;
        });
    }, []);

    // ═══ Port / Link Operations ═══
    const handlePortDragStart = useCallback((cardId, side, x, y) => {
        const data = { fromX: x, fromY: y, toX: x, toY: y, fromCardId: cardId, fromSide: side };
        tempLineRef.current = data;
        setTempLine(data);
    }, []);

    const handlePortDragMove = useCallback((x, y) => {
        if (!tempLineRef.current) return;
        tempLineRef.current = { ...tempLineRef.current, toX: x, toY: y };
        setTempLine({ ...tempLineRef.current });
    }, []);

    const handlePortDragEnd = useCallback(async (x, y) => {
        const tl = tempLineRef.current;
        if (!tl) return;
        const fromId = String(tl.fromCardId);
        const fromSide = tl.fromSide;
        let targetId = null;
        for (const cid of Object.keys(cardPosMap.current)) {
            if (cid === fromId) continue;
            const pos = cardPosMap.current[cid];
            if (!pos) continue;
            const ch = cardHeightMap?.current?.[cid] || CARD_H;
            if (x >= pos.x - 25 && x <= pos.x + CARD_W + 25 && y >= pos.y - 25 && y <= pos.y + ch + 25) {
                targetId = cid; break;
            }
        }
        if (targetId) {
            const getType = (id) => {
                if (id.startsWith('entity_')) return 'item';
                if (id.startsWith('plan_')) return 'plan';
                return 'thought';
            };
            const { tp } = bestPorts(fromId, targetId, cardPosMap, cardHeightMap);
            await createWhiteboardLink(fromId, getType(fromId), targetId, getType(targetId), fromSide, tp);
            await loadLinks();
        }
        tempLineRef.current = null;
        setTempLine(null);
    }, [loadLinks, bestPorts]);

    // ═══ Group Operations ═══
    const handleCreateGroup = useCallback(() => {
        if (selectedCards.size < 2) { Alert.alert('至少选中2张卡片才能分组'); return; }
        Alert.prompt('创建分组', '输入分组标题', [
            { text: '取消', style: 'cancel' },
            {
                text: '创建', onPress: async (title) => {
                    if (!title?.trim()) return;
                    const ids = Array.from(selectedCards);
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    for (const id of ids) {
                        const pos = cardPosMap.current[id];
                        if (!pos) continue;
                        if (pos.x < minX) minX = pos.x;
                        if (pos.y < minY) minY = pos.y;
                        if (pos.x + CARD_W > maxX) maxX = pos.x + CARD_W;
                        if (pos.y + CARD_H > maxY) maxY = pos.y + CARD_H;
                    }
                    const pad = 20;
                    const groupId = await createBoardGroup(board.id, title.trim(), minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2);
                    if (groupId) { await assignCardsToGroup(ids, groupId); await loadAll(); }
                    setSelectedCards(new Set());
                },
            },
        ], 'plain-text');
    }, [selectedCards, board?.id, loadAll]);

    const handleDeleteGroup = useCallback(async (groupId) => {
        await deleteBoardGroup(groupId);
        await loadAll();
    }, [loadAll]);

    const handleGroupRename = useCallback(async (groupId, newTitle) => {
        await updateBoardGroupTitle(groupId, newTitle);
        await loadGroups();
    }, [loadGroups]);

    const handleDeleteSelected = useCallback(() => {
        if (selectedCards.size === 0) return;
        Alert.alert(`删除 ${selectedCards.size} 张卡片`, '此操作不可恢复，确定删除？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    const deleteOps = Array.from(selectedCards).map(cardId => {
                        if (String(cardId).startsWith('entity_')) {
                            return removeItemFromBoard(cardId.replace('entity_', ''));
                        }
                        if (String(cardId).startsWith('plan_')) return removePlanFromBoard(cardId.replace('plan_', ''));
                        return deleteThought(cardId);
                    });
                    await Promise.all(deleteOps);
                    setSelectedCards(new Set());
                    await loadAll();
                },
            },
        ]);
    }, [selectedCards, loadAll]);

    const handleGroupResize = useCallback(async (groupId, w, h) => {
        await updateBoardGroupSize(groupId, w, h);
        await loadAll();
    }, [loadAll]);

    // ═══ Group Drag with Member Card Sync ═══
    const groupDragSnapshot = useRef(null);
    const entityDragSnapshot = useRef(null);
    const planDragSnapshot = useRef(null);

    const handleGroupDragEnd = useCallback(async (groupId, newX, newY, dx, dy) => {
        const ops = [updateBoardGroupPosition(groupId, newX, newY)];
        // Thought cards
        const snap = groupDragSnapshot.current || {};
        for (const cardId of Object.keys(snap)) {
            const cx = snap[cardId].x + dx, cy = snap[cardId].y + dy;
            ops.push(updateBoardPosition(cardId, cx, cy));
            cardPosMap.current[cardId] = { x: cx, y: cy };
        }
        // Entity cards
        const eSnap = entityDragSnapshot.current || {};
        for (const entityId of Object.keys(eSnap)) {
            const ex = eSnap[entityId].x + dx, ey = eSnap[entityId].y + dy;
            ops.push(updateItemBoardPosition(entityId, ex, ey));
            cardPosMap.current[`entity_${entityId}`] = { x: ex, y: ey };
        }
        // Plan cards
        const pSnap = planDragSnapshot.current || {};
        for (const planId of Object.keys(pSnap)) {
            const px = pSnap[planId].x + dx, py = pSnap[planId].y + dy;
            ops.push(updatePlanBoardPosition(planId, px, py));
            cardPosMap.current[`plan_${planId}`] = { x: px, y: py };
        }
        await Promise.all(ops);
        groupDragSnapshot.current = null;
        entityDragSnapshot.current = null;
        planDragSnapshot.current = null;
        await loadAll();
    }, [loadAll]);

    const handleGroupDragMove = useCallback((groupId, dx, dy) => {
        if (!groupDragSnapshot.current) {
            groupDragSnapshot.current = {};
            entityDragSnapshot.current = {};
            planDragSnapshot.current = {};
            const group = groups.find(g => String(g.id) === String(groupId));

            // Thought cards (via board_group_id)
            cards.forEach(c => {
                if (String(c.board_group_id) === String(groupId)) {
                    groupDragSnapshot.current[c.id] = { x: c.board_x ?? 0, y: c.board_y ?? 0 };
                }
            });
            // Entity cards (via category_id matching group's category_id)
            if (group?.category_id) {
                entityCards.forEach(ec => {
                    if (String(ec.category_id) === String(group.category_id)) {
                        entityDragSnapshot.current[ec.id] = { x: ec.board_x ?? 0, y: ec.board_y ?? 0 };
                    }
                });
            }
            // Plan cards in goal board
            if (boardType === 'goal' && group?.stage_id) {
                planCards.forEach(pc => {
                    if (String(pc.stage_id) === String(group.stage_id) || String(pc.parent_id) === String(group.stage_id)) {
                        planDragSnapshot.current[pc.id] = { x: pc.board_x ?? 0, y: pc.board_y ?? 0 };
                    }
                });
                const stageProjectIds = new Set(planCards.filter(pc => pc.type === 'project' && String(pc.stage_id) === String(group.stage_id)).map(pc => pc.id));
                planCards.forEach(pc => {
                    if (pc.type === 'habit' && stageProjectIds.has(pc.parent_id) && !planDragSnapshot.current[pc.id]) {
                        planDragSnapshot.current[pc.id] = { x: pc.board_x ?? 0, y: pc.board_y ?? 0 };
                    }
                });
            }
        }

        // Move thought cards
        const snap = groupDragSnapshot.current;
        if (Object.keys(snap).length > 0) {
            setCards(prev => prev.map(c => {
                if (!snap[c.id]) return c;
                const nx = snap[c.id].x + dx, ny = snap[c.id].y + dy;
                cardPosMap.current[c.id] = { x: nx, y: ny };
                return { ...c, board_x: nx, board_y: ny };
            }));
        }
        // Move entity cards
        const eSnap = entityDragSnapshot.current;
        if (Object.keys(eSnap).length > 0) {
            setEntityCards(prev => prev.map(ec => {
                if (!eSnap[ec.id]) return ec;
                const nx = eSnap[ec.id].x + dx, ny = eSnap[ec.id].y + dy;
                cardPosMap.current[`entity_${ec.id}`] = { x: nx, y: ny };
                return { ...ec, board_x: nx, board_y: ny };
            }));
        }
        // Move plan cards
        const pSnap = planDragSnapshot.current;
        if (Object.keys(pSnap).length > 0) {
            setPlanCards(prev => prev.map(pc => {
                if (!pSnap[pc.id]) return pc;
                const nx = pSnap[pc.id].x + dx, ny = pSnap[pc.id].y + dy;
                cardPosMap.current[`plan_${pc.id}`] = { x: nx, y: ny };
                return { ...pc, board_x: nx, board_y: ny };
            }));
        }
    }, [cards, entityCards, planCards, groups, boardType]);

    // ═══ Note Handlers ═══
    const handleNoteDragEnd = useCallback(async (noteId, x, y) => {
        await updateBoardNote(noteId, null, x, y);
    }, []);

    const handleNoteEdit = useCallback((note) => {
        Alert.prompt('编辑便签', '', [
            { text: '取消', style: 'cancel' },
            { text: '删除', style: 'destructive', onPress: async () => { await deleteBoardNote(note.id); loadNotes(); } },
            { text: '保存', onPress: async (text) => { await updateBoardNote(note.id, text?.trim() || '', note.x, note.y); loadNotes(); } },
        ], 'plain-text', note.text);
    }, [loadNotes]);

    return {
        // Thought
        handleDragEnd, handleDragMove, handleCardPress,
        // Entity
        handleEntityPress, handleEntityDragEnd, handleEntityDragMove,
        // Plan
        handlePlanDragEnd, handlePlanDragMove, handlePlanPress, handlePlanLongPress,
        // Edit mode
        handleSelect,
        // Port / Link
        handlePortDragStart, handlePortDragMove, handlePortDragEnd,
        // Groups
        handleCreateGroup, handleDeleteGroup, handleGroupRename,
        handleDeleteSelected, handleGroupResize,
        handleGroupDragEnd, handleGroupDragMove,
        // Notes
        handleNoteDragEnd, handleNoteEdit,
    };
}
