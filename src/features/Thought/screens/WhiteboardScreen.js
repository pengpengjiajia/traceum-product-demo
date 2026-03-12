/**
 * WhiteboardScreen — 无限画布白板
 *
 * 模式：
 *  普通模式：ScrollView 缩放+平移，点击卡片打开，长按拖拽
 *  编辑模式：点击选中，端口拖拽连线，分组框
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    Dimensions, Alert, StatusBar, ScrollView, ActionSheetIOS, PanResponder,
} from 'react-native';
import Svg, { Line, Polygon, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@shared/context/ThemeContext';
import {
    getBoardChildren, updateBoardPosition, insertThought,
    downgradeBoardToPile, getBoardLinks, createLink, deleteLink,
    getBoardGroups, createBoardGroup, deleteBoardGroup, assignCardsToGroup,
    unassignCardFromGroup,
    getBoardNotes, createBoardNote, updateBoardNote, deleteBoardNote,
    updateBoardGroupPosition,
    ensureBoardPositions,
    updateThought, syncMentionLinks,
} from '@shared/database';
import { updateLinkLabel } from '@shared/database/graph';
import WhiteboardCard, { getPortPositions, CARD_W } from '../components/WhiteboardCard';
import BoardGroupFrame from '../components/BoardGroupFrame';
import ImportCardModal from '../components/ImportCardModal';
import StickyNote from '../components/StickyNote';
import Bounceable from '@shared/components/ui/Bounceable';

const { width: SCREEN_W } = Dimensions.get('window');
const CANVAS_SIZE = 2400;
const CARD_H = 90;

export default function WhiteboardScreen({ navigation, route }) {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();
    const board = route.params?.board;

    const [cards, setCards] = useState([]);
    const [links, setLinks] = useState([]);
    const [groups, setGroups] = useState([]);
    const [notes, setNotes] = useState([]);
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const [editMode, setEditMode] = useState(false);
    const [selectedCards, setSelectedCards] = useState(new Set());
    const [importVisible, setImportVisible] = useState(false);

    // 连线重绘版本号（拖拽/高度变化时仅触发连线更新，不重渲染卡片）
    const [linksVersion, setLinksVersion] = useState(0);

    // 临时连线（端口拖拽时显示）
    const [tempLine, setTempLine] = useState(null); // { fromX, fromY, toX, toY, fromCardId, fromSide }

    const scrollRef = useRef(null);
    const didInitScroll = useRef(false);
    const cardPosMap = useRef({});
    const cardHeightMap = useRef({});
    const tempLineRef = useRef(null);

    // ===== 数据加载 =====
    const loadCards = useCallback(async () => {
        if (!board?.id) return;
        const data = await getBoardChildren(board.id);
        setCards(data);
        const m = {};
        data.forEach(c => { m[c.id] = { x: c.board_x ?? 1000, y: c.board_y ?? 1000 }; });
        cardPosMap.current = m;
    }, [board?.id]);

    const loadLinks = useCallback(async () => {
        if (!board?.id) return;
        setLinks(await getBoardLinks(board.id));
    }, [board?.id]);

    const loadGroups = useCallback(async () => {
        if (!board?.id) return;
        setGroups(await getBoardGroups(board.id));
    }, [board?.id]);

    const loadNotes = useCallback(async () => {
        if (!board?.id) return;
        setNotes(await getBoardNotes(board.id));
    }, [board?.id]);

    const loadAll = useCallback(async () => {
        if (!board?.id) return;
        await Promise.all([loadCards(), loadLinks(), loadGroups(), loadNotes()]);
    }, [board?.id, loadCards, loadLinks, loadGroups, loadNotes]);

    // 首次 mount：先确保坐标 → 再加载全部
    const hasMounted = useRef(false);
    useEffect(() => {
        if (!board?.id) return;
        (async () => {
            await ensureBoardPositions(board.id);
            await loadAll();
            hasMounted.current = true;
        })();
    }, [board?.id]);
    // focus 回来时只重新加载数据（跳过首次 mount，避免竞态）
    useEffect(() => {
        const u = navigation.addListener('focus', () => {
            if (hasMounted.current) loadAll();
        });
        return u;
    }, [navigation, loadAll]);

    // 初始滚动
    useEffect(() => {
        if (cards.length === 0 || didInitScroll.current) return;
        didInitScroll.current = true;
        let minX = Infinity, minY = Infinity;
        for (const c of cards) {
            if ((c.board_x ?? Infinity) < minX) minX = c.board_x;
            if ((c.board_y ?? Infinity) < minY) minY = c.board_y;
        }
        if (!isFinite(minX)) minX = 0;
        if (!isFinite(minY)) minY = 0;
        setTimeout(() => {
            scrollRef.current?.scrollTo({
                x: Math.max(0, minX - 30), y: Math.max(0, minY - 30), animated: false,
            });
        }, 80);
    }, [cards]);

    // ===== 普通模式回调 =====
    const handleDragEnd = useCallback(async (id, x, y) => {
        await updateBoardPosition(id, x, y);
        cardPosMap.current[id] = { x, y };

        // ── 拖出分组检测 ──
        // 找到这张卡片所属的分组
        const card = cards.find(c => String(c.id) === String(id));
        if (card?.board_group_id) {
            const group = groups.find(g => String(g.id) === String(card.board_group_id));
            if (group) {
                // 判断卡片中心是否落在分组框 bounding box 外
                const cardCenterX = x + CARD_W / 2;
                const cardCenterY = y + CARD_H / 2;
                const isOutside = (
                    cardCenterX < group.x ||
                    cardCenterX > group.x + group.width ||
                    cardCenterY < group.y ||
                    cardCenterY > group.y + group.height
                );
                if (isOutside) {
                    // 振动反馈 + 解除分组关联
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    await unassignCardFromGroup(id);
                    // 更新本地状态
                    setCards(prev => prev.map(c =>
                        String(c.id) === String(id)
                            ? { ...c, board_x: x, board_y: y, board_group_id: null }
                            : c
                    ));
                    return; // 已处理完毕
                }
            }
        }

        setCards(prev => prev.map(c => c.id === id ? { ...c, board_x: x, board_y: y } : c));
    }, [cards, groups]);

    const handleDragMove = useCallback((id, x, y) => {
        cardPosMap.current[id] = { x, y };
        setLinksVersion(v => v + 1); // 仅触发连线重绘
    }, []);

    const handleCardPress = useCallback((item) => {
        navigation.navigate('BioDetail', {
            bioItem: item,
            onSave: async (savedItem) => {
                await updateThought(
                    savedItem.id, savedItem.title, savedItem.content,
                    savedItem.date, savedItem.images, undefined, savedItem.color || null,
                );
                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                loadAll();
            },
            onDelete: () => loadAll(),
        });
    }, [navigation, loadAll]);

    // ===== 编辑模式回调 =====
    const handleSelect = useCallback((cardId) => {
        setSelectedCards(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) next.delete(cardId);
            else next.add(cardId);
            return next;
        });
    }, []);

    // 端口拖拽 → 临时连线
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
        const fromId = tl.fromCardId;
        // 查找落点附近的卡片
        let targetId = null;
        const allIds = Object.keys(cardPosMap.current);
        for (const cid of allIds) {
            if (cid === String(fromId)) continue;
            const pos = cardPosMap.current[cid];
            if (!pos) continue;
            if (x >= pos.x - 25 && x <= pos.x + CARD_W + 25 &&
                y >= pos.y - 25 && y <= pos.y + CARD_H + 25) {
                targetId = cid;
                break;
            }
        }
        if (targetId) {
            await createLink(String(fromId), 'thought', String(targetId), 'thought');
            await loadLinks();
        }
        tempLineRef.current = null;
        setTempLine(null);
    }, [loadLinks]);

    // ===== 分组 =====
    const handleCreateGroup = useCallback(() => {
        if (selectedCards.size < 2) {
            Alert.alert('至少选中2张卡片才能分组');
            return;
        }
        Alert.prompt('创建分组', '输入分组标题', [
            { text: '取消', style: 'cancel' },
            {
                text: '创建', onPress: async (title) => {
                    if (!title?.trim()) return;
                    const ids = Array.from(selectedCards);
                    // 计算 bounding box
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    for (const id of ids) {
                        const pos = cardPosMap.current[id];
                        if (!pos) continue;
                        if (pos.x < minX) minX = pos.x;
                        if (pos.y < minY) minY = pos.y;
                        if (pos.x + CARD_W > maxX) maxX = pos.x + CARD_W;
                        if (pos.y + CARD_H > maxY) maxY = pos.y + CARD_H;
                    }
                    const padding = 20;
                    const gx = minX - padding;
                    const gy = minY - padding;
                    const gw = (maxX - minX) + padding * 2;
                    const gh = (maxY - minY) + padding * 2;
                    const groupId = await createBoardGroup(board.id, title.trim(), gx, gy, gw, gh);
                    if (groupId) {
                        await assignCardsToGroup(ids, groupId);
                        await loadAll();
                    }
                    setSelectedCards(new Set());
                },
            },
        ], 'plain-text');
    }, [selectedCards, board?.id, loadAll]);

    const handleDeleteGroup = useCallback(async (groupId) => {
        await deleteBoardGroup(groupId);
        await loadAll();
    }, [loadAll]);

    // 分组拖拽过程中实时移动成员卡片
    const groupDragSnapshot = useRef(null); // 拖拽开始时的卡片快照

    const handleGroupDragEnd = useCallback(async (groupId, newX, newY, dx, dy) => {
        // 更新分组框位置
        await updateBoardGroupPosition(groupId, newX, newY);
        // 使用拖拽快照（原始位置 + 总偏移）保存最终位置到数据库
        const snap = groupDragSnapshot.current || {};
        const snapIds = Object.keys(snap);
        if (snapIds.length > 0) {
            for (const cardId of snapIds) {
                const cx = snap[cardId].x + dx;
                const cy = snap[cardId].y + dy;
                await updateBoardPosition(cardId, cx, cy);
                cardPosMap.current[cardId] = { x: cx, y: cy };
            }
        }
        groupDragSnapshot.current = null; // 清除快照
        loadAll();
    }, [loadAll]);

    const handleGroupDragMove = useCallback((groupId, dx, dy) => {
        // 首次调用时拍快照（原始位置）
        if (!groupDragSnapshot.current) {
            groupDragSnapshot.current = {};
            cards.forEach(c => {
                if (String(c.board_group_id) === String(groupId)) {
                    groupDragSnapshot.current[c.id] = { x: c.board_x ?? 0, y: c.board_y ?? 0 };
                }
            });
        }
        const snap = groupDragSnapshot.current;
        const snapIds = Object.keys(snap);
        if (snapIds.length === 0) return;

        setCards(prev => prev.map(c => {
            if (!snap[c.id]) return c;
            const nx = snap[c.id].x + dx;
            const ny = snap[c.id].y + dy;
            cardPosMap.current[c.id] = { x: nx, y: ny };
            return { ...c, board_x: nx, board_y: ny };
        }));
        setLinksVersion(v => v + 1);
    }, [cards]);

    // ===== 其他 =====
    const handleAddCard = useCallback(() => {
        Alert.prompt('添加到白板', '输入想法标题', [
            { text: '取消', style: 'cancel' },
            {
                text: '添加', onPress: async (text) => {
                    if (!text?.trim()) return;
                    const now = new Date().toISOString().split('T')[0];
                    const id = await insertThought(text.trim(), '', now, [], 'seed', 'thought', board.id);
                    await updateBoardPosition(id, 1000 + (cards.length % 3) * 200, 1000 + Math.floor(cards.length / 3) * 180);
                    loadCards();
                },
            },
        ], 'plain-text');
    }, [board?.id, cards.length, loadCards]);

    const handleMenu = useCallback(() => {
        ActionSheetIOS.showActionSheetWithOptions(
            { options: ['搜索导入卡片', '新建便签', '取消'], cancelButtonIndex: 2 },
            async (idx) => {
                if (idx === 0) setImportVisible(true);
                else if (idx === 1) handleAddNote();
            },
        );
    }, [handleAddNote]);

    const handleDeleteLink = useCallback(async (sId, tId) => {
        await deleteLink(String(sId), String(tId), 'thought');
        loadLinks();
    }, [loadLinks]);

    // 连线标注编辑
    const handleEditLabel = useCallback((link) => {
        Alert.prompt('连线标注', '输入关系描述（如“导致”“属于”）', [
            { text: '取消', style: 'cancel' },
            {
                text: '保存', onPress: async (text) => {
                    await updateLinkLabel(String(link.source_id), String(link.target_id), text?.trim() || '');
                    loadLinks();
                },
            },
        ], 'plain-text', link.label || '');
    }, [loadLinks]);

    // 便签
    const handleAddNote = useCallback(() => {
        Alert.prompt('新建便签', '输入内容', [
            { text: '取消', style: 'cancel' },
            {
                text: '添加', onPress: async (text) => {
                    if (!text?.trim()) return;
                    const colors = ['yellow', 'blue', 'green', 'pink'];
                    const color = colors[notes.length % colors.length];
                    await createBoardNote(board.id, text.trim(), 1000 + Math.random() * 200, 1000 + Math.random() * 200, color);
                    loadNotes();
                },
            },
        ], 'plain-text');
    }, [board?.id, notes.length, loadNotes]);

    const handleNoteDragEnd = useCallback(async (noteId, x, y) => {
        await updateBoardNote(noteId, null, x, y);
    }, []);

    const handleNoteEdit = useCallback((note) => {
        Alert.prompt('编辑便签', '', [
            { text: '取消', style: 'cancel' },
            { text: '删除', style: 'destructive', onPress: async () => { await deleteBoardNote(note.id); loadNotes(); } },
            {
                text: '保存', onPress: async (text) => {
                    await updateBoardNote(note.id, text?.trim() || '', note.x, note.y);
                    loadNotes();
                },
            },
        ], 'plain-text', note.text);
    }, [loadNotes]);

    // 最近端口自动路由（使用实际卡片高度）
    const getNearestPorts = (id1, id2) => {
        const p1 = cardPosMap.current[id1];
        const p2 = cardPosMap.current[id2];
        if (!p1 || !p2) return null;
        const h1 = cardHeightMap.current[id1] || CARD_H;
        const h2 = cardHeightMap.current[id2] || CARD_H;
        const ports1 = getPortPositions(CARD_W, h1);
        const ports2 = getPortPositions(CARD_W, h2);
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
    };

    const handleCardHeight = useCallback((cardId, h) => {
        cardHeightMap.current[cardId] = h;
        setLinksVersion(v => v + 1); // 仅触发连线重绘
    }, []);

    // 计算箭头三角形的三个顶点（SVG Polygon points 字符串）
    const arrowHead = (x1, y1, x2, y2) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 1) return '0,0 0,0 0,0';
        const size = 7;
        const dx = (x2 - x1) / len, dy = (y2 - y1) / len;
        const px = -dy, py = dx; // 垂直方向
        const tipX = x2, tipY = y2;
        const lx = x2 - dx * size + px * size * 0.5;
        const ly = y2 - dy * size + py * size * 0.5;
        const rx = x2 - dx * size - px * size * 0.5;
        const ry = y2 - dy * size - py * size * 0.5;
        return `${tipX},${tipY} ${lx},${ly} ${rx},${ry}`;
    };

    const toggleEditMode = useCallback(() => {
        setEditMode(prev => {
            if (prev) setSelectedCards(new Set()); // 退出编辑模式清空选中
            return !prev;
        });
    }, []);

    // 提取 LinkEndpoint 的回调为稳定引用
    const handleLinkReconnect = useCallback(async (oldLink, end, newTargetId) => {
        await deleteLink(String(oldLink.source_id), String(oldLink.target_id), 'thought');
        if (end === 'source') await createLink(String(newTargetId), 'thought', String(oldLink.target_id), 'thought');
        else await createLink(String(oldLink.source_id), 'thought', String(newTargetId), 'thought');
        loadLinks();
    }, [loadLinks]);

    const handleLinkDelete = useCallback(async (oldLink) => {
        await deleteLink(String(oldLink.source_id), String(oldLink.target_id), 'thought');
        loadLinks();
    }, [loadLinks]);

    // useMemo 缓存连线路由计算
    const computedLinks = useMemo(() => {
        return links.map(link => {
            const pts = getNearestPorts(link.source_id, link.target_id);
            if (!pts) return null;
            const arrow = arrowHead(pts.x1, pts.y1, pts.x2, pts.y2);
            const midX = (pts.x1 + pts.x2) / 2;
            const midY = (pts.y1 + pts.y2) / 2;
            return { ...link, pts, arrow, midX, midY };
        }).filter(Boolean);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [links, linksVersion]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <LinearGradient colors={['#EEF2FF', '#F0F4FF', '#FDF2F8', '#EEF2FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <StatusBar barStyle="dark-content" />

            {/* 工具栏 */}
            <View style={styles.toolbar}>
                <Bounceable onPress={() => navigation.goBack()} contentStyle={styles.btn}>
                    <Ionicons name="chevron-back" size={22} color="#1C1C1E" />
                </Bounceable>
                <View style={styles.pill}>
                    <Ionicons name="easel-outline" size={14} color="#6366F1" style={{ marginRight: 4 }} />
                    <Text style={styles.pillTxt} numberOfLines={1}>{board?.title || '白板'}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                    {/* 编辑模式：选中卡片后可连线 / 分组 */}
                    <Bounceable onPress={toggleEditMode} contentStyle={[styles.btn, editMode && styles.btnActive]}>
                        <Ionicons name="pencil" size={17} color={editMode ? '#FFF' : '#1C1C1E'} />
                    </Bounceable>
                    {editMode && selectedCards.size >= 2 && (
                        <Bounceable onPress={handleCreateGroup} contentStyle={[styles.btn, { backgroundColor: '#6366F1' }]}>
                            <Ionicons name="albums-outline" size={17} color="#FFF" />
                        </Bounceable>
                    )}
                    {/* 添加新想法卡片 */}
                    <Bounceable onPress={handleAddCard} contentStyle={styles.btn}>
                        <Ionicons name="add" size={22} color="#1C1C1E" />
                    </Bounceable>
                    {/* 更多操作 */}
                    <Bounceable onPress={handleMenu} contentStyle={styles.btn}>
                        <Ionicons name="ellipsis-horizontal" size={18} color="#1C1C1E" />
                    </Bounceable>
                </View>
            </View>

            {/* 编辑模式提示 */}
            {editMode && (
                <View style={styles.editHint}>
                    <Text style={styles.editHintTxt}>
                        编辑模式 · 点击选中 · 拖端口连线{selectedCards.size > 0 ? ` · 已选 ${selectedCards.size}` : ''}
                    </Text>
                </View>
            )}

            {/* 画布 */}
            <ScrollView
                ref={scrollRef}
                style={{ flex: 1 }}
                contentContainerStyle={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
                scrollEnabled={scrollEnabled}
                maximumZoomScale={3}
                minimumZoomScale={0.3}
                bouncesZoom
                bounces
                scrollEventThrottle={32}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.canvas}>
                    <GridLines />


                    {/* SVG 连线层 */}
                    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                        {computedLinks.map(cl => (
                            <React.Fragment key={`${cl.source_id}-${cl.target_id}`}>
                                <Line x1={cl.pts.x1} y1={cl.pts.y1} x2={cl.pts.x2} y2={cl.pts.y2}
                                    stroke="rgba(99,102,241,0.4)" strokeWidth={1.5} />
                                <Polygon points={cl.arrow} fill="rgba(99,102,241,0.4)" />
                                {cl.label ? (
                                    <SvgText
                                        x={cl.midX} y={cl.midY - 6}
                                        textAnchor="middle"
                                        fontSize={11} fontWeight="600"
                                        fill="#6366F1"
                                    >{cl.label}</SvgText>
                                ) : null}
                            </React.Fragment>
                        ))}
                        {tempLine && (
                            <>
                                <Line x1={tempLine.fromX} y1={tempLine.fromY}
                                    x2={tempLine.toX} y2={tempLine.toY}
                                    stroke="#6366F1" strokeWidth={1.5} strokeDasharray="6,4" />
                                <Polygon points={arrowHead(tempLine.fromX, tempLine.fromY, tempLine.toX, tempLine.toY)} fill="#6366F1" />
                            </>
                        )}
                    </Svg>

                    {/* 连线端点热区（编辑模式：点击编辑标注，拖拽重连/删除） */}
                    {editMode && computedLinks.map(cl => {
                        return (
                            <React.Fragment key={`ep-${cl.source_id}-${cl.target_id}`}>
                                {/* 中点：点击编辑标注 */}
                                <TouchableOpacity
                                    onPress={() => handleEditLabel(cl)}
                                    style={{
                                        position: 'absolute',
                                        left: cl.midX - 16, top: cl.midY - 16,
                                        width: 32, height: 32, borderRadius: 16,
                                        backgroundColor: 'rgba(99,102,241,0.08)',
                                        alignItems: 'center', justifyContent: 'center',
                                        zIndex: 999,
                                    }}
                                >
                                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(99,102,241,0.5)' }} />
                                </TouchableOpacity>
                                {/* 起点端点 */}
                                <LinkEndpoint
                                    x={cl.pts.x1} y={cl.pts.y1}
                                    link={cl} end="source"
                                    cardPosMap={cardPosMap}
                                    cardHeightMap={cardHeightMap}
                                    setScrollEnabled={setScrollEnabled}
                                    setTempLine={setTempLine}
                                    tempLineRef={tempLineRef}
                                    onReconnect={handleLinkReconnect}
                                    onDelete={handleLinkDelete}
                                />
                                {/* 终点端点 */}
                                <LinkEndpoint
                                    x={cl.pts.x2} y={cl.pts.y2}
                                    link={cl} end="target"
                                    cardPosMap={cardPosMap}
                                    cardHeightMap={cardHeightMap}
                                    setScrollEnabled={setScrollEnabled}
                                    setTempLine={setTempLine}
                                    tempLineRef={tempLineRef}
                                    onReconnect={handleLinkReconnect}
                                    onDelete={handleLinkDelete}
                                />
                            </React.Fragment>
                        );
                    })}

                    {/* 卡片 */}
                    {cards.map(card => (
                        <WhiteboardCard
                            key={card.id}
                            item={card}
                            initialX={card.board_x ?? 1000}
                            initialY={card.board_y ?? 1000}
                            editMode={editMode}
                            selected={selectedCards.has(card.id)}
                            onDragEnd={handleDragEnd}
                            onDragMove={handleDragMove}
                            onPress={handleCardPress}
                            onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            onPortDragStart={handlePortDragStart}
                            onPortDragMove={handlePortDragMove}
                            onPortDragEnd={handlePortDragEnd}
                            onHeightChange={handleCardHeight}
                        />
                    ))}
                    {/* 便签 */}
                    {notes.map(n => (
                        <StickyNote
                            key={n.id}
                            note={n}
                            onDragEnd={handleNoteDragEnd}
                            onEdit={handleNoteEdit}
                            setScrollEnabled={setScrollEnabled}
                        />
                    ))}

                    {/* 分组框（渲染在卡片之上，长按拖拽整组） */}
                    {groups.map(g => (
                        <BoardGroupFrame
                            key={g.id}
                            group={g}
                            onDelete={handleDeleteGroup}
                            onDragEnd={handleGroupDragEnd}
                            onDragMove={handleGroupDragMove}
                            setScrollEnabled={setScrollEnabled}
                        />
                    ))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <Text style={styles.footerTxt}>
                    {cards.length} 卡片 · {links.length} 关联{notes.length > 0 ? ` · ${notes.length} 便签` : ''}{groups.length > 0 ? ` · ${groups.length} 分组` : ''}
                </Text>
            </View>

            {/* 导入卡片 Modal */}
            <ImportCardModal
                visible={importVisible}
                onClose={() => setImportVisible(false)}
                boardId={board?.id}
                existingCardIds={cards.map(c => c.id)}
                onImported={loadAll}
            />
        </View>
    );
}

const GridLines = React.memo(() => {
    const spacing = 50;
    const lines = [];
    for (let i = 0; i < CANVAS_SIZE; i += spacing) {
        lines.push(<View key={`h${i}`} style={{ position: 'absolute', left: 0, top: i, width: CANVAS_SIZE, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(99,102,241,0.03)' }} />);
        lines.push(<View key={`v${i}`} style={{ position: 'absolute', top: 0, left: i, height: CANVAS_SIZE, width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(99,102,241,0.03)' }} />);
    }
    return <View style={StyleSheet.absoluteFill} pointerEvents="none">{lines}</View>;
});

// ===== 连线端点可拖拽组件 =====
const LinkEndpoint = ({ x, y, link, end, cardPosMap, cardHeightMap, setScrollEnabled, setTempLine, tempLineRef, onReconnect, onDelete }) => {
    const posRef = useRef({ x, y });
    posRef.current = { x, y };

    const cbRef = useRef({ onReconnect, onDelete, setScrollEnabled, setTempLine });
    cbRef.current = { onReconnect, onDelete, setScrollEnabled, setTempLine };

    const linkRef = useRef(link);
    linkRef.current = link;

    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                const { x: px, y: py } = posRef.current;
                cbRef.current.setScrollEnabled?.(false);
                const anchor = end === 'source'
                    ? { fromX: px, fromY: py, toX: px, toY: py }
                    : { fromX: px, fromY: py, toX: px, toY: py };
                tempLineRef.current = anchor;
                cbRef.current.setTempLine(anchor);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (_, gs) => {
                const { x: px, y: py } = posRef.current;
                const cur = { ...tempLineRef.current, toX: px + gs.dx, toY: py + gs.dy };
                tempLineRef.current = cur;
                cbRef.current.setTempLine({ ...cur });
            },
            onPanResponderRelease: (_, gs) => {
                const { x: px, y: py } = posRef.current;
                const dropX = px + gs.dx, dropY = py + gs.dy;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.setTempLine(null);
                tempLineRef.current = null;
                // 查找落点附近的卡片
                const lk = linkRef.current;
                const selfId = end === 'source' ? lk.source_id : lk.target_id;
                let found = null;
                for (const [cid, pos] of Object.entries(cardPosMap.current)) {
                    if (String(cid) === String(selfId)) continue;
                    const ch = cardHeightMap.current[cid] || 90;
                    if (dropX >= pos.x - 25 && dropX <= pos.x + CARD_W + 25 &&
                        dropY >= pos.y - 25 && dropY <= pos.y + ch + 25) {
                        found = cid; break;
                    }
                }
                if (found) {
                    cbRef.current.onReconnect(lk, end, found);
                } else {
                    cbRef.current.onDelete(lk);
                }
            },
            onPanResponderTerminate: () => {
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.setTempLine(null);
                tempLineRef.current = null;
            },
        })
    ).current;

    return (
        <View
            {...pan.panHandlers}
            style={{
                position: 'absolute',
                left: x - 18, top: y - 18,
                width: 36, height: 36, borderRadius: 18,
                alignItems: 'center', justifyContent: 'center',
                zIndex: 1100,
            }}
        >
            <View style={{
                width: 12, height: 12, borderRadius: 6,
                backgroundColor: '#6366F1',
                borderWidth: 2, borderColor: '#FFF',
                shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2, shadowRadius: 3,
            }} />
        </View>
    );
};
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F0F1F5' },
    toolbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 12, paddingVertical: 8, zIndex: 100,
    },
    btn: {
        width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
    },
    btnActive: { backgroundColor: '#6366F1' },
    pill: {
        flexDirection: 'row', alignItems: 'center', flexShrink: 1,
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    },
    pillTxt: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 15, color: '#1C1C1E', maxWidth: 100 },
    canvas: { width: CANVAS_SIZE, height: CANVAS_SIZE },
    editHint: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 6, backgroundColor: 'rgba(99,102,241,0.08)',
    },
    editHintTxt: { fontSize: 12, color: '#4F46E5', fontWeight: '500' },
    footer: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' },
    footerTxt: {
        fontSize: 12, color: 'rgba(0,0,0,0.3)',
        backgroundColor: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, overflow: 'hidden',
    },
});
