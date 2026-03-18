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
    Alert, StatusBar, ScrollView, Animated, PanResponder,
} from 'react-native';
import Svg, { Path, Polygon, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
    getBoardChildren, updateBoardPosition, insertThought,
    getBoardLinks, createLink, deleteLink,
    getBoardGroups, createBoardGroup, deleteBoardGroup, assignCardsToGroup,
    unassignCardFromGroup,
    getBoardNotes, createBoardNote, updateBoardNote, deleteBoardNote,
    updateBoardGroupPosition, updateBoardGroupSize,
    ensureBoardPositions,
    updateThought, syncMentionLinks,
    getCategoryBoardItems, updateItemBoardPosition, ensureItemBoardPositions,
    ensureSubcategoryGroups, moveItemToCategory,
} from '@shared/database';
import { updateLinkLabel } from '@shared/database/graph';
import WhiteboardCard, { getPortPositions, CARD_W } from '../components/WhiteboardCard';
import EntityWhiteboardCard from '../components/EntityWhiteboardCard';
import BoardGroupFrame from '../components/BoardGroupFrame';
import ImportCardModal from '../components/ImportCardModal';
import StickyNote from '../components/StickyNote';
import Bounceable from '@shared/components/ui/Bounceable';
import EditModeButton from '@shared/components/ui/EditModeButton';

const CANVAS_SIZE = 3000;
const CARD_H = 90;

export default function WhiteboardScreen({ navigation, route }) {
    const insets = useSafeAreaInsets();
    const board = route.params?.board;
    const categoryId = route.params?.categoryId; // 分类白板模式

    const [cards, setCards] = useState([]);
    const [entityCards, setEntityCards] = useState([]); // 实体卡片

    // radial menu (iPadOS drag-to-select)
    const [radialMenu, setRadialMenu] = useState({ visible: false, x: 0, y: 0, canvasX: 0, canvasY: 0 });
    const [highlightedKey, setHighlightedKey] = useState(null);
    const radialAnim = useRef(new Animated.Value(0)).current;
    const radialRef = useRef({ visible: false, x: 0, y: 0, canvasX: 0, canvasY: 0, highlighted: null });
    const longPressTimer = useRef(null);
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
    const zoomScaleRef = useRef(1);

    const cardPosMap = useRef({});
    const cardHeightMap = useRef({});
    const tempLineRef = useRef(null);

    // ===== 数据加载 =====
    const loadCards = useCallback(async () => {
        if (!board?.id) return;
        const data = await getBoardChildren(board.id);
        setCards(data);
        // 合并而非替换，避免覆盖实体卡片位置
        const existing = cardPosMap.current;
        data.forEach(c => { existing[c.id] = { x: c.board_x ?? 1000, y: c.board_y ?? 1000 }; });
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

    const loadEntityCards = useCallback(async () => {
        if (!categoryId) return;
        const items = await getCategoryBoardItems(categoryId);
        setEntityCards(items);
        // 更新位置缓存
        items.forEach(it => {
            if (it.board_x != null && it.board_y != null) {
                cardPosMap.current[`entity_${it.id}`] = { x: it.board_x, y: it.board_y };
            }
        });
    }, [categoryId]);

    const loadAll = useCallback(async () => {
        if (!board?.id) return;
        await Promise.all([loadCards(), loadLinks(), loadGroups(), loadNotes(), loadEntityCards()]);
    }, [board?.id, loadCards, loadLinks, loadGroups, loadNotes, loadEntityCards]);

    // 首次 mount：先确保坐标 → 再加载全部
    // 使用 ref 避免 stale closure（loadAll 在此 effect 首次运行时可能尚未稳定）
    const hasMounted = useRef(false);
    const loadAllRef = useRef(loadAll);
    useEffect(() => { loadAllRef.current = loadAll; }, [loadAll]);

    useEffect(() => {
        if (!board?.id) return;
        (async () => {
            await ensureBoardPositions(board.id);
            if (categoryId) {
                await ensureItemBoardPositions(categoryId);
                await ensureSubcategoryGroups(board.id, categoryId);
            }
            await loadAllRef.current();
            hasMounted.current = true;
        })();
    }, [board?.id, categoryId]);
    // focus 回来时只重新加载数据（跳过首次 mount，避免竞态）
    useEffect(() => {
        const u = navigation.addListener('focus', () => {
            if (hasMounted.current) loadAllRef.current();
        });
        return u;
    }, [navigation]);

    // 初始滚动（同时考虑想法卡片和实体卡片）
    const didInitScroll = useRef(false);
    useEffect(() => {
        const allItems = [...cards, ...entityCards.map(ec => ({ board_x: ec.board_x, board_y: ec.board_y }))];
        if (allItems.length === 0) return;
        // 只要有新内容到达且尚未滚动（或上次滚动时数据不完整），重新计算
        if (didInitScroll.current && cards.length > 0 && entityCards.length > 0) return;
        didInitScroll.current = true;
        let minX = Infinity, minY = Infinity;
        for (const c of allItems) {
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
    }, [cards, entityCards]);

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

    // 实体卡片点击 → 进入实体详情
    const handleEntityPress = useCallback((item) => {
        navigation.navigate('AddItem', {
            item,
            onSave: () => loadAll(),
        });
    }, [navigation, loadAll]);

    // 实体卡片拖拽完成
    const handleEntityDragEnd = useCallback(async (id, x, y) => {
        await updateItemBoardPosition(id, x, y);
        cardPosMap.current[`entity_${id}`] = { x, y };

        // ── 跨框拖拽检测：检测实体卡片中心是否落入某个分组框 ──
        const cardCenterX = x + 75; // ENTITY_CARD_W / 2
        const cardCenterY = y + 60; // ENTITY_CARD_H_MIN / 2
        const entity = entityCards.find(ec => String(ec.id) === String(id));

        for (const group of groups) {
            if (!group.category_id) continue; // 非子分类分组框，跳过
            const isInside = (
                cardCenterX >= group.x &&
                cardCenterX <= group.x + group.width &&
                cardCenterY >= group.y &&
                cardCenterY <= group.y + group.height
            );
            if (isInside && entity && String(entity.category_id) !== String(group.category_id)) {
                // 移动到新子分类
                await moveItemToCategory(id, group.category_id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setEntityCards(prev => prev.map(c =>
                    c.id === id ? { ...c, board_x: x, board_y: y, category_id: group.category_id } : c
                ));
                return;
            }
        }

        setEntityCards(prev => prev.map(c => c.id === id ? { ...c, board_x: x, board_y: y } : c));
    }, [entityCards, groups]);

    const handleEntityDragMove = useCallback((id, x, y) => {
        cardPosMap.current[`entity_${id}`] = { x, y };
    }, []);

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

    const handleGroupResize = useCallback(async (groupId, w, h) => {
        await updateBoardGroupSize(groupId, w, h);
        await loadAll();
    }, [loadAll]);

    // 分组拖拽过程中实时移动成员卡片（想法卡片 + 实体卡片）
    const groupDragSnapshot = useRef(null); // 拖拽开始时的卡片快照
    const entityDragSnapshot = useRef(null); // 实体卡片快照

    const handleGroupDragEnd = useCallback(async (groupId, newX, newY, dx, dy) => {
        // 更新分组框位置
        await updateBoardGroupPosition(groupId, newX, newY);
        // 想法卡片：使用拖拽快照保存最终位置
        const snap = groupDragSnapshot.current || {};
        for (const cardId of Object.keys(snap)) {
            const cx = snap[cardId].x + dx;
            const cy = snap[cardId].y + dy;
            await updateBoardPosition(cardId, cx, cy);
            cardPosMap.current[cardId] = { x: cx, y: cy };
        }
        // 实体卡片：保存最终位置
        const eSnap = entityDragSnapshot.current || {};
        for (const entityId of Object.keys(eSnap)) {
            const ex = eSnap[entityId].x + dx;
            const ey = eSnap[entityId].y + dy;
            await updateItemBoardPosition(entityId, ex, ey);
            cardPosMap.current[`entity_${entityId}`] = { x: ex, y: ey };
        }
        groupDragSnapshot.current = null;
        entityDragSnapshot.current = null;
        loadAll();
    }, [loadAll]);

    const handleGroupDragMove = useCallback((groupId, dx, dy) => {
        // 首次调用时拍快照（原始位置）
        if (!groupDragSnapshot.current) {
            groupDragSnapshot.current = {};
            entityDragSnapshot.current = {};
            // 想法卡片（通过 board_group_id 匹配）
            cards.forEach(c => {
                if (String(c.board_group_id) === String(groupId)) {
                    groupDragSnapshot.current[c.id] = { x: c.board_x ?? 0, y: c.board_y ?? 0 };
                }
            });
            // 实体卡片（通过 category_id 匹配分组框的 category_id）
            const group = groups.find(g => String(g.id) === String(groupId));
            if (group?.category_id) {
                entityCards.forEach(ec => {
                    if (String(ec.category_id) === String(group.category_id)) {
                        entityDragSnapshot.current[ec.id] = { x: ec.board_x ?? 0, y: ec.board_y ?? 0 };
                    }
                });
            }
        }
        // 移动想法卡片
        const snap = groupDragSnapshot.current;
        const snapIds = Object.keys(snap);
        if (snapIds.length > 0) {
            setCards(prev => prev.map(c => {
                if (!snap[c.id]) return c;
                const nx = snap[c.id].x + dx;
                const ny = snap[c.id].y + dy;
                cardPosMap.current[c.id] = { x: nx, y: ny };
                return { ...c, board_x: nx, board_y: ny };
            }));
        }
        // 移动实体卡片
        const eSnap = entityDragSnapshot.current;
        const eSnapIds = Object.keys(eSnap);
        if (eSnapIds.length > 0) {
            setEntityCards(prev => prev.map(ec => {
                if (!eSnap[ec.id]) return ec;
                const nx = eSnap[ec.id].x + dx;
                const ny = eSnap[ec.id].y + dy;
                cardPosMap.current[`entity_${ec.id}`] = { x: nx, y: ny };
                return { ...ec, board_x: nx, board_y: ny };
            }));
        }
        setLinksVersion(v => v + 1);
    }, [cards, entityCards, groups]);

    // ===== radial menu (iPadOS continuous gesture) =====
    const closeRadialMenu = useCallback(() => {
        Animated.timing(radialAnim, { toValue: 0, duration: 120, useNativeDriver: true })
            .start(() => { setRadialMenu(m => ({ ...m, visible: false })); radialRef.current.visible = false; });
        setHighlightedKey(null);
        radialRef.current.highlighted = null;
    }, [radialAnim]);

    const executeRadialAction = useCallback((key, cx, cy) => {
        setRadialMenu(m => ({ ...m, visible: false }));
        radialRef.current.visible = false;
        setHighlightedKey(null);
        radialRef.current.highlighted = null;
        radialAnim.setValue(0);
        if (key === 'card') {
            Alert.prompt('New Card', 'Title', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Add', onPress: async (text) => {
                    if (!text?.trim()) return;
                    const now = new Date().toISOString().split('T')[0];
                    const id = await insertThought(text.trim(), '', now, [], 'seed', 'thought', board.id);
                    await updateBoardPosition(id, cx, cy);
                    loadCards();
                }},
            ], 'plain-text');
        } else if (key === 'note') {
            Alert.prompt('New Note', 'Content', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Add', onPress: async (text) => {
                    if (!text?.trim()) return;
                    const colors = ['yellow', 'blue', 'green', 'pink'];
                    await createBoardNote(board.id, text.trim(), cx, cy, colors[notes.length % colors.length]);
                    loadNotes();
                }},
            ], 'plain-text');
        } else if (key === 'import') {
            setImportVisible(true);
        }
    }, [board?.id, notes.length, loadCards, loadNotes, radialAnim]);

    const getHighlightedKey = useCallback((fX, fY, cX, cY) => {
        const dx = fX - cX, dy = fY - cY;
        if (Math.sqrt(dx * dx + dy * dy) < 30) return null;
        for (const item of RADIAL_ITEMS) {
            const rad = (item.angle * Math.PI) / 180;
            const ix = Math.cos(rad) * RADIAL_RADIUS, iy = Math.sin(rad) * RADIAL_RADIUS;
            if (Math.sqrt((dx - ix) ** 2 + (dy - iy) ** 2) < 42) return item.key;
        }
        return null;
    }, []);

    const canvasPan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => radialRef.current.visible,
            onPanResponderGrant: (e) => {
                const { pageX, pageY, locationX, locationY } = e.nativeEvent;
                longPressTimer.current = setTimeout(() => {
                    radialRef.current = { visible: true, x: pageX, y: pageY, canvasX: locationX, canvasY: locationY, highlighted: null };
                    radialAnim.setValue(0);
                    setRadialMenu({ visible: true, x: pageX, y: pageY, canvasX: locationX, canvasY: locationY });
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Animated.spring(radialAnim, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 180, mass: 0.7 }).start();
                    setScrollEnabled(false);
                }, 400);
            },
            onPanResponderMove: (e) => {
                if (!radialRef.current.visible) {
                    if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                    return;
                }
                const { pageX, pageY } = e.nativeEvent;
                const key = getHighlightedKey(pageX, pageY, radialRef.current.x, radialRef.current.y);
                if (key !== radialRef.current.highlighted) {
                    radialRef.current.highlighted = key;
                    setHighlightedKey(key);
                    if (key) Haptics.selectionAsync();
                }
            },
            onPanResponderRelease: () => {
                if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                if (!radialRef.current.visible) return;
                const { highlighted, canvasX, canvasY } = radialRef.current;
                setScrollEnabled(true);
                if (highlighted) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    executeRadialAction(highlighted, canvasX, canvasY);
                } else {
                    closeRadialMenu();
                }
            },
            onPanResponderTerminate: () => {
                if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                setScrollEnabled(true);
                if (radialRef.current.visible) closeRadialMenu();
            },
        })
    ).current;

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

    // 生成曲线 path 和箭头（cubic bezier）
    const makeCurvePath = (x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1;
        // 控制点偏移：水平距离大时用水平曲线，垂直距离大时用垂直曲线
        const isHorizontal = Math.abs(dx) > Math.abs(dy);
        const offset = Math.min(Math.max(Math.abs(isHorizontal ? dx : dy) * 0.4, 40), 200);
        let cx1, cy1, cx2, cy2;
        if (isHorizontal) {
            cx1 = x1 + (dx > 0 ? offset : -offset); cy1 = y1;
            cx2 = x2 - (dx > 0 ? offset : -offset); cy2 = y2;
        } else {
            cx1 = x1; cy1 = y1 + (dy > 0 ? offset : -offset);
            cx2 = x2; cy2 = y2 - (dy > 0 ? offset : -offset);
        }
        return { d: `M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`, cx2, cy2 };
    };

    const arrowHead = (x1, y1, x2, y2, cx2, cy2) => {
        // 箭头方向沿曲线末端切线(控制点2→终点)
        const tdx = x2 - (cx2 ?? x1), tdy = y2 - (cy2 ?? y1);
        const len = Math.hypot(tdx, tdy);
        if (len < 1) return '0,0 0,0 0,0';
        const size = 7;
        const ux = tdx / len, uy = tdy / len;
        const px = -uy, py = ux;
        return `${x2},${y2} ${x2 - ux * size + px * size * 0.5},${y2 - uy * size + py * size * 0.5} ${x2 - ux * size - px * size * 0.5},${y2 - uy * size - py * size * 0.5}`;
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

    // useMemo 缓存连线路由计算（曲线版）
    const computedLinks = useMemo(() => {
        return links.map(link => {
            const pts = getNearestPorts(link.source_id, link.target_id);
            if (!pts) return null;
            const curve = makeCurvePath(pts.x1, pts.y1, pts.x2, pts.y2);
            const arrow = arrowHead(pts.x1, pts.y1, pts.x2, pts.y2, curve.cx2, curve.cy2);
            const midX = (pts.x1 + pts.x2) / 2;
            const midY = (pts.y1 + pts.y2) / 2;
            return { ...link, pts, curve, arrow, midX, midY };
        }).filter(Boolean);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [links, linksVersion]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <LinearGradient colors={['#F2F2F7', '#EEEEF3', '#F2F2F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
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
                <View style={{ flexDirection: 'row', gap: 2, overflow: 'visible' }}>
                    {/* 编辑模式 */}
                    <EditModeButton
                        isActive={editMode}
                        onToggle={toggleEditMode}
                        accentColor="#6366F1"
                        inactiveColor="#1C1C1E"
                    />
                    {editMode && selectedCards.size >= 2 && (
                        <Bounceable onPress={handleCreateGroup} contentStyle={[styles.btn, { backgroundColor: '#6366F1' }]}>
                            <Ionicons name="albums-outline" size={17} color="#FFF" />
                        </Bounceable>
                    )}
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
                onScroll={(e) => { zoomScaleRef.current = e.nativeEvent.zoomScale || 1; }}
            >
                <View
                    {...canvasPan.panHandlers}
                    style={styles.canvas}
                >
                    <GridLines />

                    {/* SVG 连线层（曲线） */}
                    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                        {computedLinks.map(cl => (
                            <React.Fragment key={`${cl.source_id}-${cl.target_id}`}>
                                <Path d={cl.curve.d}
                                    stroke="rgba(99,102,241,0.35)" strokeWidth={1.5} fill="none" />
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
                        {tempLine && (() => {
                            const tc = makeCurvePath(tempLine.fromX, tempLine.fromY, tempLine.toX, tempLine.toY);
                            return (
                                <>
                                    <Path d={tc.d}
                                        stroke="#6366F1" strokeWidth={1.5} strokeDasharray="6,4" fill="none" />
                                    <Polygon points={arrowHead(tempLine.fromX, tempLine.fromY, tempLine.toX, tempLine.toY, tc.cx2, tc.cy2)} fill="#6366F1" />
                                </>
                            );
                        })()}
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
                            zoomScaleRef={zoomScaleRef}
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
                            onResize={handleGroupResize}
                            setScrollEnabled={setScrollEnabled}
                            zoomScaleRef={zoomScaleRef}
                        />
                    ))}

                    {/* 实体卡片（分类白板模式） */}
                    {entityCards.map(ec => (
                        <EntityWhiteboardCard
                            key={`entity_${ec.id}`}
                            item={ec}
                            initialX={ec.board_x ?? 1000}
                            initialY={ec.board_y ?? 1400}
                            editMode={editMode}
                            selected={selectedCards.has(`entity_${ec.id}`)}
                            onDragEnd={handleEntityDragEnd}
                            onDragMove={handleEntityDragMove}
                            onPress={handleEntityPress}
                            onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            zoomScaleRef={zoomScaleRef}
                        />
                    ))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <Text style={styles.footerTxt}>
                    {cards.length + entityCards.length} 卡片 · {links.length} 关联{notes.length > 0 ? ` · ${notes.length} 便签` : ''}{groups.length > 0 ? ` · ${groups.length} 分组` : ''}{entityCards.length > 0 ? ` · ${entityCards.length} 实体` : ''}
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

            {/* radial menu (visual only, gesture in PanResponder) */}
            {radialMenu.visible && (
                <RadialMenu
                    x={radialMenu.x}
                    y={radialMenu.y}
                    anim={radialAnim}
                    highlightedKey={highlightedKey}
                />
            )}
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
                const anchor = { fromX: px, fromY: py, toX: px, toY: py };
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
// ===== radial menu (visual, gesture in PanResponder) =====
const RADIAL_ITEMS = [
    { icon: 'add-circle', label: '新建卡片', angle: -90, key: 'card' },
    { icon: 'document-text', label: '新建便签', angle: 30, key: 'note' },
    { icon: 'search', label: '导入卡片', angle: 150, key: 'import' },
];
const RADIAL_RADIUS = 72;
const ITEM_SIZE = 52;

const RadialMenu = React.memo(({ x, y, anim, highlightedKey }) => {
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Animated.View
                style={[{
                    position: 'absolute',
                    left: x - 18, top: y - 18,
                    width: 36, height: 36, borderRadius: 18,
                    backgroundColor: 'rgba(99,102,241,0.15)',
                }, { opacity: anim, transform: [{ scale: anim }] }]}
            />
            {RADIAL_ITEMS.map((item) => {
                const rad = (item.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * RADIAL_RADIUS;
                const ty = Math.sin(rad) * RADIAL_RADIUS;
                const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
                const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, tx] });
                const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, ty] });
                const isHi = highlightedKey === item.key;
                return (
                    <Animated.View
                        key={item.key}
                        style={[{
                            position: 'absolute',
                            left: x - ITEM_SIZE / 2, top: y - ITEM_SIZE / 2,
                            width: ITEM_SIZE, height: ITEM_SIZE,
                        }, {
                            opacity: anim,
                            transform: [{ translateX }, { translateY }, { scale }],
                        }]}
                    >
                        <View style={{
                            width: ITEM_SIZE, height: ITEM_SIZE,
                            borderRadius: ITEM_SIZE / 2,
                            backgroundColor: isHi ? '#6366F1' : '#FFF',
                            alignItems: 'center', justifyContent: 'center',
                            shadowColor: '#6366F1',
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: isHi ? 0.4 : 0.2,
                            shadowRadius: isHi ? 16 : 12,
                            elevation: 8,
                            transform: [{ scale: isHi ? 1.15 : 1 }],
                        }}>
                            <Ionicons name={item.icon} size={22} color={isHi ? '#FFF' : '#6366F1'} />
                            <Text style={{
                                fontSize: 9, fontWeight: '600',
                                color: isHi ? '#FFF' : '#6366F1',
                                marginTop: 2, letterSpacing: 0.2,
                            }}>{item.label}</Text>
                        </View>
                    </Animated.View>
                );
            })}
        </View>
    );
});

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#F2F2F7' },
    toolbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 12, paddingVertical: 8, zIndex: 100, overflow: 'visible',
    },
    btn: {
        width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
    },
    pill: {
        flexDirection: 'row', alignItems: 'center', flexShrink: 1,
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    },
    pillTxt: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 15, color: '#1C1C1E', flexShrink: 1 },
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
