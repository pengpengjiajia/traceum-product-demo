/**
 * WhiteboardScreen — 无限画布白板（重写版）
 *
 * 支持三种白板类型：
 *   1. thought  — 想法堆白板（普通模式）
 *   2. goal     — 规划白板（阶段→分组框，项目+行动→卡片）
 *   3. warehouse — 仓库白板（子分类→分组框，实体→卡片）
 *
 * 模式：
 *   普通模式：ScrollView 缩放+平移，点击卡片打开，长按拖拽
 *   编辑模式：点击选中，端口拖拽连线，分组框
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    View, Text, StyleSheet,
    Alert, StatusBar, ScrollView, Animated, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import useWhiteboardRadialMenu from '../hooks/useWhiteboardRadialMenu';
import { GridLines, LinkEndpoint, RadialMenu, LinkCurve, TempLinkCurve } from './WhiteboardSubComponents';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import {
    getBoardChildren, updateBoardPosition, insertThought,
    getBoardLinks, createWhiteboardLink, deleteLink,
    getBoardGroups, createBoardGroup, deleteBoardGroup, assignCardsToGroup,
    unassignCardFromGroup,
    getBoardNotes, updateBoardNote, deleteBoardNote,
    updateBoardGroupPosition, updateBoardGroupSize,
    ensureBoardPositions,
    updateThought, syncMentionLinks, deleteThought,
    getCategoryBoardItems, getUncategorizedBoardItems, updateItemBoardPosition, ensureItemBoardPositions, ensureUncategorizedItemPositions, removeItemFromBoard,
    ensureSubcategoryGroups,
    getCategoryIdByBoardId,
    getBoardPlans, updatePlanBoardPosition, removePlanFromBoard,
    getGoalIdByBoardId, getGoalBoardGoal, getGoalBoardProjects, getGoalBoardHabits,
    ensureGoalBoardLayout, ensureStageGroups, getGoalBoardAutoLinks,
    updatePlanDetails,
    getLatestItemNotes,
    updateBoardGroupTitle,
} from '@shared/database';
import {
    ensurePanoramaBoardLayout, ensurePanoramaGoalLinks,
    getPanoramaAllGoals, getPanoramaProjectActions,
    getPanoramaBoardLinks,
} from '@shared/database/goalBoardQueries';
import useWhiteboardLinks from '../hooks/useWhiteboardLinks';
import WhiteboardCard, { CARD_W } from '../components/WhiteboardCard';
import EntityWhiteboardCard from '../components/EntityWhiteboardCard';
import BoardGroupFrame from '../components/BoardGroupFrame';
import PlanWhiteboardCard from '../components/PlanWhiteboardCard';
import ImportCardModal from '../components/ImportCardModal';
import StickyNote from '../components/StickyNote';
import Bounceable from '@shared/components/ui/Bounceable';
import EditModeButton from '@shared/components/ui/EditModeButton';
import { getSoulAttribute } from '@shared/theme/constants';

const CANVAS_SIZE = 3000;
const CARD_H = 90;

// ═══════════════════════════════════════════
// Board type detection
// ═══════════════════════════════════════════
function useBoardType(board, paramCategoryId, paramGoalId, paramBoardType) {
    // 如果有明确 params，类型立刻确定；否则需要异步检测
    const needsDetection = !paramBoardType && !paramGoalId && !paramCategoryId && !!board?.id;

    const [boardType, setBoardType] = useState(() => {
        if (paramBoardType === 'panorama') return 'panorama';
        if (paramGoalId) return 'goal';
        if (paramCategoryId) return 'warehouse';
        return 'thought';
    });
    const [categoryId, setCategoryId] = useState(paramCategoryId || null);
    const [goalId, setGoalId] = useState(paramGoalId || null);
    const [boardTypeReady, setBoardTypeReady] = useState(!needsDetection);

    useEffect(() => {
        if (!needsDetection) {
            setBoardTypeReady(true);
            return;
        }
        setBoardTypeReady(false);
        let cancelled = false;
        // Auto-detect board type from DB
        (async () => {
            // Check if this board belongs to a goal
            const gid = await getGoalIdByBoardId(board.id);
            if (cancelled) return;
            if (gid) {
                setGoalId(gid);
                setBoardType('goal');
                setBoardTypeReady(true);
                return;
            }
            // Check if this board belongs to a category
            const cid = await getCategoryIdByBoardId(board.id);
            if (cancelled) return;
            if (cid) {
                setCategoryId(cid);
                setBoardType('warehouse');
                setBoardTypeReady(true);
                return;
            }
            setBoardType('thought');
            setBoardTypeReady(true);
        })();
        return () => { cancelled = true; };
    }, [board?.id, needsDetection]);

    return { boardType, categoryId, goalId, boardTypeReady };
}

// ═══════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════
export default function WhiteboardScreen({ navigation, route }) {
    const insets = useSafeAreaInsets();
    const ac = useAdaptiveColors('thoughts');
    const board = route.params?.board;
    const paramCategoryId = route.params?.categoryId;
    const paramGoalId = route.params?.goalId;
    const paramBoardType = route.params?.boardType;

    const { boardType, categoryId, goalId, boardTypeReady } = useBoardType(board, paramCategoryId, paramGoalId, paramBoardType);

    // ═══ State ═══
    const [cards, setCards] = useState([]);          // thought cards
    const [entityCards, setEntityCards] = useState([]); // entity cards (warehouse)
    const [entityNotesMap, setEntityNotesMap] = useState({}); // { [itemId]: { content, created_at } }
    const [planCards, setPlanCards] = useState([]);   // plan cards (goal: projects+habits; thought: imported)
    const [panoramaActionsMap, setPanoramaActionsMap] = useState({}); // { [projectId]: action[] } — panorama mode only
    const [links, setLinks] = useState([]);
    const [groups, setGroups] = useState([]);
    const [notes, setNotes] = useState([]);
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const [editMode, setEditMode] = useState(false);
    const [selectedCards, setSelectedCards] = useState(new Set());
    const [importVisible, setImportVisible] = useState(false);
    const [linksVersion, setLinksVersion] = useState(0);
    const [tempLine, setTempLine] = useState(null);

    // Refs
    const scrollRef = useRef(null);
    const zoomScaleRef = useRef(1);
    const cardPosMap = useRef({});
    const cardHeightMap = useRef({});
    const tempLineRef = useRef(null);
    const lastScrollOffset = useRef({ x: 0, y: 0 });
    const userHasScrolled = useRef(false);

    // ═══════════════════════════════════════
    // Data Loading (per board type)
    // ═══════════════════════════════════════
    const loadCards = useCallback(async () => {
        if (!board?.id || boardType === 'goal' || boardType === 'panorama') return; // goal/panorama board doesn't use thought cards
        const data = await getBoardChildren(board.id);
        setCards(data);
        const existing = cardPosMap.current;
        data.forEach(c => { existing[c.id] = { x: c.board_x ?? 1000, y: c.board_y ?? 1000 }; });
    }, [board?.id, boardType]);

    const loadLinks = useCallback(async () => {
        if (!board?.id) return;
        if (boardType === 'panorama') {
            // Panorama: use dedicated query (not board_parent_id based)
            const allLinks = await getPanoramaBoardLinks();
            setLinks(allLinks);
        } else if (boardType === 'goal' && goalId) {
            // Goal board: auto-generate project→habit links + manual links
            const [autoLinks, manualLinks] = await Promise.all([
                getGoalBoardAutoLinks(goalId),
                getBoardLinks(board.id),
            ]);
            setLinks([...autoLinks, ...manualLinks]);
        } else {
            setLinks(await getBoardLinks(board.id));
        }
    }, [board?.id, boardType, goalId]);

    const loadGroups = useCallback(async () => {
        if (!board?.id) return;
        setGroups(await getBoardGroups(board.id));
    }, [board?.id]);

    const loadNotes = useCallback(async () => {
        if (!board?.id) return;
        setNotes(await getBoardNotes(board.id));
    }, [board?.id]);

    const loadEntityCards = useCallback(async () => {
        if (!categoryId || boardType !== 'warehouse') return;
        const items = categoryId === '__uncategorized__'
            ? await getUncategorizedBoardItems()
            : await getCategoryBoardItems(categoryId);
        setEntityCards(items);
        items.forEach(it => {
            // ★ 防御：(0,0) 是历史脏数据（旧版 bug 写入），跳过视为无效
            if (it.board_x != null && it.board_y != null && (it.board_x !== 0 || it.board_y !== 0)) {
                cardPosMap.current[`entity_${it.id}`] = { x: it.board_x, y: it.board_y };
            }
        });
        // 批量获取每个实体的最新小记预览
        const ids = items.map(it => String(it.id));
        const notesMap = await getLatestItemNotes(ids);
        setEntityNotesMap(notesMap);
    }, [categoryId, boardType]);

    const loadPlanCards = useCallback(async () => {
        if (!board?.id) return;
        if (boardType === 'panorama') {
            // Panorama: load ALL goals + ALL projects (no habits as independent cards)
            const goals = await getPanoramaAllGoals();
            const allPlans = [];
            for (const goal of goals) {
                goal.type = 'goal';
                if (goal.board_x == null) goal.board_x = 900;
                if (goal.board_y == null) goal.board_y = 900;
                allPlans.push(goal);
                const projects = await getGoalBoardProjects(goal.id);
                allPlans.push(...projects);
            }
            setPlanCards(allPlans);
            allPlans.forEach(p => {
                if (p.board_x != null && p.board_y != null) {
                    cardPosMap.current[`plan_${p.id}`] = { x: p.board_x, y: p.board_y };
                }
            });
            // 批量加载每个 project 的 actions
            const actMap = {};
            for (const p of allPlans) {
                if (p.type === 'project') {
                    actMap[p.id] = await getPanoramaProjectActions(p.id);
                }
            }
            setPanoramaActionsMap(actMap);
        } else if (boardType === 'goal' && goalId) {
            // Goal board: load goal itself + projects + habits
            const [goalData, projects, habits] = await Promise.all([
                getGoalBoardGoal(goalId),
                getGoalBoardProjects(goalId),
                getGoalBoardHabits(goalId),
            ]);
            const allPlans = [];
            if (goalData) {
                // 目标卡片默认放在白板中上位置
                if (goalData.board_x == null) goalData.board_x = 1100;
                if (goalData.board_y == null) goalData.board_y = 800;
                allPlans.push(goalData);
            }
            allPlans.push(...projects, ...habits);
            setPlanCards(allPlans);
            allPlans.forEach(p => {
                if (p.board_x != null && p.board_y != null) {
                    cardPosMap.current[`plan_${p.id}`] = { x: p.board_x, y: p.board_y };
                }
            });
        } else {
            // Thought board: load manually imported plan cards
            const plans = await getBoardPlans(board.id);
            setPlanCards(plans);
            plans.forEach(p => {
                if (p.board_x != null && p.board_y != null) {
                    cardPosMap.current[`plan_${p.id}`] = { x: p.board_x, y: p.board_y };
                }
            });
        }
    }, [board?.id, boardType, goalId]);

    const loadAll = useCallback(async () => {
        if (!board?.id) return;
        await Promise.all([loadCards(), loadLinks(), loadGroups(), loadNotes(), loadEntityCards(), loadPlanCards()]);
    }, [board?.id, loadCards, loadLinks, loadGroups, loadNotes, loadEntityCards, loadPlanCards]);

    // Radial menu (extracted to useWhiteboardRadialMenu)
    // NOTE: loadCards / loadNotes MUST be defined BEFORE this hook call (TDZ).
    const {
        radialMenu, highlightedKey, radialAnim,
        canvasPan, closeRadialMenu,
    } = useWhiteboardRadialMenu({
        boardId: board?.id,
        notesCount: notes.length,
        loadCards,
        loadNotes,
        setScrollEnabled,
        setImportVisible,
    });

    // ═══════════════════════════════════════
    // Initialization & Lifecycle
    // ═══════════════════════════════════════
    const hasMounted = useRef(false);
    const loadAllRef = useRef(loadAll);
    useEffect(() => { loadAllRef.current = loadAll; }, [loadAll]);

    const [canvasReady, setCanvasReady] = useState(false);
    const initialOffsetRef = useRef({ x: 0, y: 0 });
    const didInitScroll = useRef(false);
    const scrollRetryCount = useRef(0);

    // Board change reset (handles navigation reuse)
    const prevBoardId = useRef(board?.id);
    useEffect(() => {
        if (prevBoardId.current && prevBoardId.current !== board?.id) {
            setCanvasReady(false);
            didInitScroll.current = false;
            hasMounted.current = false;
            cardPosMap.current = {};
            cardHeightMap.current = {};
            setCards([]);
            setEntityCards([]);
            setPlanCards([]);
            setLinks([]);
            setGroups([]);
            setNotes([]);
        }
        prevBoardId.current = board?.id;
    }, [board?.id]);

    // Main initialization effect
    useEffect(() => {
        if (!board?.id || !boardTypeReady) return;  // 等待类型检测完成再初始化

        // ── Reset for fresh init (handles boardType async change & re-navigation) ──
        setCanvasReady(false);
        didInitScroll.current = false;
        cardPosMap.current = {};

        let cancelled = false;     // guard against stale async

        (async () => {
            // ── Per-type initialization ──
            if (boardType === 'thought') {
                await ensureBoardPositions(board.id);
            } else if (boardType === 'warehouse' && categoryId) {
                // 未分类白板跳过子分类分组
                const isUncategorized = categoryId === '__uncategorized__';
                await ensureBoardPositions(board.id);
                if (!isUncategorized) {
                    // 先创建分组框，再分配实体坐标到框内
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

            // ── Compute initial viewport ──
            const allPositions = Object.values(cardPosMap.current);
            try {
                const groupRows = await getBoardGroups(board.id);
                groupRows.forEach(g => {
                    if (g.x != null && g.y != null) {
                        allPositions.push({ x: g.x, y: g.y });
                    }
                });
            } catch (e) { /* ignore */ }

            if (allPositions.length === 0) {
                initialOffsetRef.current = { x: CANVAS_SIZE / 3, y: CANVAS_SIZE / 3 };
            } else {
                let minX = Infinity, minY = Infinity;
                for (const p of allPositions) {
                    if (p.x < minX) minX = p.x;
                    if (p.y < minY) minY = p.y;
                }
                initialOffsetRef.current = { x: Math.max(0, minX - 40), y: Math.max(0, minY - 40) };
            }

            if (cancelled) return;
            didInitScroll.current = false;
            scrollRetryCount.current = 0;
            setCanvasReady(true);

            // 多次重试 scrollTo — iOS ScrollView 缩放模式下首次 scrollTo 容易被吞掉
            userHasScrolled.current = false;
            const retryScroll = () => {
                if (cancelled || userHasScrolled.current) return;
                const off = initialOffsetRef.current;
                scrollRef.current?.scrollTo({ x: off.x, y: off.y, animated: false });
            };
            // 梯度重试: 0 / 50 / 150 / 300 / 500ms
            [0, 50, 150, 300, 500].forEach(ms => setTimeout(retryScroll, ms));

            // 视口健康检查 — 2500ms 后检测实际位置，偏差 >100px 则强制修复
            setTimeout(() => {
                if (cancelled || userHasScrolled.current) return;
                const off = initialOffsetRef.current;
                const z = zoomScaleRef.current || 1;
                const cur = lastScrollOffset.current;
                const drift = Math.abs(cur.x - off.x * z) + Math.abs(cur.y - off.y * z);
                if (drift > 100) {
                    scrollRef.current?.scrollTo({ x: off.x * z, y: off.y * z, animated: true });
                }
            }, 2500);
        })();

        return () => { cancelled = true; };
    }, [board?.id, boardType, categoryId, goalId, boardTypeReady]);

    // Focus re-entry
    useEffect(() => {
        const u = navigation.addListener('focus', async () => {
            if (!hasMounted.current) return;
            // Goal board: re-sync stages in case they changed
            if (boardType === 'goal' && goalId && board?.id) {
                await ensureStageGroups(board.id, goalId);
                await ensureGoalBoardLayout(goalId);
            } else if (boardType === 'panorama' && board?.id) {
                await ensurePanoramaBoardLayout(board.id);
                await ensurePanoramaGoalLinks(board.id);
            }
            await loadAllRef.current();
            const allPos = Object.values(cardPosMap.current);
            if (allPos.length > 0 && scrollRef.current) {
                let minX = Infinity, minY = Infinity;
                for (const p of allPos) {
                    if (p.x < minX) minX = p.x;
                    if (p.y < minY) minY = p.y;
                }
                scrollRef.current.scrollTo({ x: Math.max(0, minX - 40), y: Math.max(0, minY - 40), animated: false });
            }
        });
        return u;
    }, [navigation, boardType, goalId, board?.id]);

    // ═══════════════════════════════════════
    // Drag & Press Callbacks
    // ═══════════════════════════════════════

    // -- Thought card drag --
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
        // 拖拽结束后强制刷新连线（leading-edge 节流可能丢弃最后几帧）
        setLinksVersion(v => v + 1);
    }, [cards, groups]);

    const handleDragMove = useCallback((id, x, y) => {
        cardPosMap.current[id] = { x, y };
        // 拖拽期间不更新连线（连线在 handleDragEnd 时一次性吸附）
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

    // -- Entity card drag (warehouse) --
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

    // -- Plan card drag (goal + thought imported) --
    const handlePlanDragEnd = useCallback(async (cardId, x, y) => {
        const realId = String(cardId).replace('plan_', '');
        await updatePlanBoardPosition(realId, x, y);
        cardPosMap.current[cardId] = { x, y };
        setPlanCards(prev => prev.map(c => c.id === realId ? { ...c, board_x: x, board_y: y } : c));
        setLinksVersion(v => v + 1);
    }, []);

    const handlePlanDragMove = useCallback((cardId, x, y) => {
        cardPosMap.current[cardId] = { x, y };
        // 拖拽期间不更新连线（连线在 handlePlanDragEnd 时一次性吸附）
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
                // ★ Plan 卡片保存到 plans 表（而非 thoughts 表）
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

    // 长按 (250ms)：打开对应的详情弹窗
    const handlePlanLongPress = useCallback(async (item, planType) => {
        // 关闭白板回到规划页，再打开对应详情
        navigation.navigate('Main', { screen: 'Schedule' });
    }, [navigation]);

    // ═══════════════════════════════════════
    // Edit Mode Callbacks
    // ═══════════════════════════════════════
    const handleSelect = useCallback((cardId) => {
        setSelectedCards(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) next.delete(cardId);
            else next.add(cardId);
            return next;
        });
    }, []);

    // Port drag → temp line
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
            if (x >= pos.x - 25 && x <= pos.x + CARD_W + 25 && y >= pos.y - 25 && y <= pos.y + CARD_H + 25) {
                targetId = cid; break;
            }
        }
        if (targetId) {
            const getType = (id) => {
                if (id.startsWith('entity_')) return 'item';
                if (id.startsWith('plan_')) return 'plan';
                return 'thought';
            };
            // 源端口 = 拖拽起始端口，目标端口 = O(1) 方向判定
            const { tp } = bestPorts(fromId, targetId, cardPosMap, cardHeightMap);
            await createWhiteboardLink(fromId, getType(fromId), targetId, getType(targetId), fromSide, tp);
            await loadLinks();
        }
        tempLineRef.current = null;
        setTempLine(null);
    }, [loadLinks, bestPorts]);

    // ═══════════════════════════════════════
    // Groups
    // ═══════════════════════════════════════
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
                            // ★ 白板是投影层 — 从白板移除实体只清空坐标，不删除 items 表记录
                            //   分类列表中的实体仍然存在，可以重新导入白板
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

    // Group drag with member card sync
    const groupDragSnapshot = useRef(null);
    const entityDragSnapshot = useRef(null);
    const planDragSnapshot = useRef(null);

    const handleGroupDragEnd = useCallback(async (groupId, newX, newY, dx, dy) => {
        // 收集所有需要更新的位置操作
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
        // Plan cards (goal board: projects/habits within stage groups)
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
        loadAll();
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
            // Plan cards in goal board (projects whose stage_id matches group's stage_id)
            if (boardType === 'goal' && group?.stage_id) {
                planCards.forEach(pc => {
                    if (String(pc.stage_id) === String(group.stage_id) || String(pc.parent_id) === String(group.stage_id)) {
                        planDragSnapshot.current[pc.id] = { x: pc.board_x ?? 0, y: pc.board_y ?? 0 };
                    }
                });
                // Also move habits whose parent_id is a project in this stage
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
        // 拖拽期间不更新连线（连线在 handleGroupDragEnd 时一次性吸附）
    }, [cards, entityCards, planCards, groups, boardType]);


    // ═══════════════════════════════════════
    // Link Editing
    // ═══════════════════════════════════════
    // ═══ Link Computation (extracted to useWhiteboardLinks) ═══
    const {
        computedLinks, handleCardHeight,
        handleLinkReconnect, handleLinkDelete, handleEditLabel, getLinkType,
        bestPorts,
    } = useWhiteboardLinks({
        links, linksVersion, cardPosMap, cardHeightMap,
        loadLinks, setLinksVersion,
    });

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

    const handleCanvasLayout = useCallback(() => {
        // 用户已开始手动滑动则不再自动定位
        if (userHasScrolled.current) return;
        if (scrollRetryCount.current > 3) return;
        scrollRetryCount.current++;
        const off = initialOffsetRef.current;
        scrollRef.current?.scrollTo({ x: off.x, y: off.y, animated: false });
    }, []);

    const toggleEditMode = useCallback(() => {
        setEditMode(prev => { if (prev) setSelectedCards(new Set()); return !prev; });
    }, []);

    // ═══════════════════════════════════════
    // Board Type Label
    // ═══════════════════════════════════════
    const boardLabel = boardType === 'panorama' ? '规划空间' : boardType === 'goal' ? '规划空间' : boardType === 'warehouse' ? '仓库白板' : '白板';
    const boardIcon = boardType === 'panorama' ? 'map-outline' : boardType === 'goal' ? 'map-outline' : boardType === 'warehouse' ? 'grid-outline' : 'easel-outline';

    // Footer stats
    const totalCards = cards.length + entityCards.length + planCards.length;

    // ═══════════════════════════════════════
    // RENDER
    // ═══════════════════════════════════════
    return (
        <View style={[styles.root, { paddingTop: insets.top, backgroundColor: ac.pageBg }]}>
            <LinearGradient colors={[ac.pageBg, ac.cardBg, ac.pageBg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <StatusBar barStyle="dark-content" />

            {/* Toolbar */}
            <View style={styles.toolbar}>
                <Bounceable onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="chevron-back" size={26} color={ac.text1} />
                </Bounceable>
                <View style={[styles.pill]}>
                    <Ionicons name={boardIcon} size={14} color="#6366F1" style={{ marginRight: 4 }} />
                    <Text style={[styles.pillTxt, { color: ac.text1 }]} numberOfLines={1}>{boardType === 'goal' ? boardLabel : (board?.title || boardLabel)}</Text>
                </View>
                <View style={styles.toolbarActions}>
                    <EditModeButton isActive={editMode} onToggle={toggleEditMode} accentColor="#6366F1" inactiveColor={ac.text1} />
                    {editMode && selectedCards.size >= 2 && (
                        <Bounceable onPress={handleCreateGroup} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="albums-outline" size={24} color={ac.text1} />
                        </Bounceable>
                    )}
                    {editMode && selectedCards.size > 0 && (
                        <Bounceable onPress={handleDeleteSelected} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="trash-outline" size={24} color="#FF3B30" />
                        </Bounceable>
                    )}
                </View>
            </View>

            {/* Canvas area wrapper — editHint floats above, no layout shift */}
            <View style={styles.flex1}>
            {/* Canvas */}
            {canvasReady ? (
            <ScrollView
                ref={scrollRef}
                style={styles.flex1}
                contentContainerStyle={styles.canvasContainer}
                contentOffset={initialOffsetRef.current}
                onLayout={handleCanvasLayout}
                scrollEnabled={scrollEnabled}
                maximumZoomScale={3}
                minimumZoomScale={0.3}
                bouncesZoom bounces
                scrollEventThrottle={32}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                onScrollBeginDrag={() => { userHasScrolled.current = true; }}
                onScroll={(e) => {
                    zoomScaleRef.current = e.nativeEvent.zoomScale || 1;
                    lastScrollOffset.current = {
                        x: e.nativeEvent.contentOffset.x,
                        y: e.nativeEvent.contentOffset.y,
                    };
                }}
            >
                <View {...canvasPan.panHandlers} style={styles.canvas}>
                    <GridLines />

                    {/* 连线层：每条连线一个独立小 SVG，React.memo 防重渲染 */}
                    {computedLinks.map(cl => {
                        const srcCard = planCards.find(p => `plan_${p.id}` === cl.source_id);
                        const lineColor = srcCard ? (getSoulAttribute(srcCard.color_type)?.color || '#8E9AAF') : '#8E9AAF';
                        return (
                            <LinkCurve
                                key={`lc-${cl.source_id}-${cl.target_id}`}
                                cl={{ ...cl, lineColor }}
                            />
                        );
                    })}
                    {tempLine && (
                        <TempLinkCurve
                            fromX={tempLine.fromX} fromY={tempLine.fromY}
                            toX={tempLine.toX} toY={tempLine.toY}
                        />
                    )}

                    {/* Link endpoints (edit mode) */}
                    {editMode && computedLinks.map(cl => (
                        <React.Fragment key={`ep-${cl.source_id}-${cl.target_id}`}>
                            <Bounceable
                                onPress={() => handleEditLabel(cl)}
                                style={{
                                    position: 'absolute',
                                    left: (cl.pts.x1 + cl.pts.x2) / 2 - 16,
                                    top: (cl.pts.y1 + cl.pts.y2) / 2 - 16,
                                    width: 32, height: 32, borderRadius: 16,
                                    backgroundColor: 'rgba(99,102,241,0.08)',
                                    alignItems: 'center', justifyContent: 'center', zIndex: 999,
                                }}
                            >
                                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(99,102,241,0.5)' }} />
                            </Bounceable>
                            <LinkEndpoint x={cl.pts.x1} y={cl.pts.y1} link={cl} end="source"
                                cardPosMap={cardPosMap} cardHeightMap={cardHeightMap}
                                setScrollEnabled={setScrollEnabled} setTempLine={setTempLine}
                                tempLineRef={tempLineRef} onReconnect={handleLinkReconnect} onDelete={handleLinkDelete} />
                            <LinkEndpoint x={cl.pts.x2} y={cl.pts.y2} link={cl} end="target"
                                cardPosMap={cardPosMap} cardHeightMap={cardHeightMap}
                                setScrollEnabled={setScrollEnabled} setTempLine={setTempLine}
                                tempLineRef={tempLineRef} onReconnect={handleLinkReconnect} onDelete={handleLinkDelete} />
                        </React.Fragment>
                    ))}

                    {/* ── Thought Cards (thought + warehouse boards) ── */}
                    {boardType !== 'goal' && boardType !== 'panorama' && cards.map(card => (
                        <WhiteboardCard
                            key={card.id} item={card}
                            initialX={card.board_x ?? 1000} initialY={card.board_y ?? 1000}
                            editMode={editMode} selected={selectedCards.has(card.id)}
                            onDragEnd={handleDragEnd} onDragMove={handleDragMove}
                            onPress={handleCardPress} onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                            onHeightChange={handleCardHeight} zoomScaleRef={zoomScaleRef}
                        />
                    ))}

                    {/* ── Sticky Notes ── */}
                    {notes.map(n => (
                        <StickyNote key={n.id} note={n} onDragEnd={handleNoteDragEnd} onEdit={handleNoteEdit} setScrollEnabled={setScrollEnabled} />
                    ))}

                    {/* ── Group Frames ── */}
                    {groups.map(g => (
                        <BoardGroupFrame
                            key={g.id} group={g}
                            onDelete={handleDeleteGroup} onRename={handleGroupRename}
                            onDragEnd={handleGroupDragEnd}
                            onDragMove={handleGroupDragMove} onResize={handleGroupResize}
                            setScrollEnabled={setScrollEnabled} zoomScaleRef={zoomScaleRef}
                        />
                    ))}

                    {/* ── Entity Cards (warehouse board) ── */}
                    {boardType === 'warehouse' && entityCards.map(ec => (
                        <EntityWhiteboardCard
                            key={`entity_${ec.id}`} item={ec}
                            initialX={ec.board_x ?? 1000} initialY={ec.board_y ?? 1400}
                            editMode={editMode} selected={selectedCards.has(`entity_${ec.id}`)}
                            onDragEnd={handleEntityDragEnd} onDragMove={handleEntityDragMove}
                            onPress={handleEntityPress} onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                            onHeightChange={handleCardHeight} zoomScaleRef={zoomScaleRef}
                            latestNote={entityNotesMap[String(ec.id)] || null}
                        />
                    ))}

                    {/* ── Plan Cards (goal board: projects + habits; thought board: imported) ── */}
                    {planCards.map(pc => {
                        const planType = pc.type === 'goal' ? 'goal' : pc.type === 'project' ? 'project' : 'habit';
                        return (
                            <PlanWhiteboardCard
                                key={`plan_${pc.id}`} item={pc} planType={planType}
                                initialX={pc.board_x ?? 1200} initialY={pc.board_y ?? 1200}
                                editMode={editMode} selected={selectedCards.has(`plan_${pc.id}`)}
                                onDragEnd={handlePlanDragEnd} onDragMove={handlePlanDragMove}
                                onPress={handlePlanPress} onLongPress={handlePlanLongPress} onSelect={handleSelect}
                                setScrollEnabled={setScrollEnabled}
                                onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                                onHeightChange={handleCardHeight} zoomScaleRef={zoomScaleRef}
                                compactMode={boardType === 'panorama' && planType === 'project'}
                                actions={boardType === 'panorama' ? (panoramaActionsMap[pc.id] || []) : []}
                            />
                        );
                    })}
                </View>
            </ScrollView>
            ) : (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="rgba(99,102,241,0.4)" />
            </View>
            )}


            </View>

            {/* ── 定位按钮：自动滚动到内容中心 ── */}
            {totalCards > 0 && (
                <Bounceable
                    onPress={() => {
                        const allPos = Object.values(cardPosMap.current);
                        if (allPos.length === 0 || !scrollRef.current) return;
                        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                        for (const p of allPos) {
                            if (p.x < minX) minX = p.x;
                            if (p.y < minY) minY = p.y;
                            if (p.x + CARD_W > maxX) maxX = p.x + CARD_W;
                            if (p.y + CARD_H > maxY) maxY = p.y + CARD_H;
                        }
                        for (const g of groups) {
                            if (g.x < minX) minX = g.x;
                            if (g.y < minY) minY = g.y;
                            if (g.x + (g.width || 0) > maxX) maxX = g.x + (g.width || 0);
                            if (g.y + (g.height || 0) > maxY) maxY = g.y + (g.height || 0);
                        }
                        // iOS zoomable ScrollView: scrollTo 坐标 = 内容坐标 × zoomScale
                        const zoom = zoomScaleRef.current || 1;
                        const targetX = Math.max(0, (minX - 40) * zoom);
                        const targetY = Math.max(0, (minY - 40) * zoom);
                        scrollRef.current.scrollTo({ x: targetX, y: targetY, animated: true });
                    }}
                    style={styles.locateBtn}
                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                    haptic
                >
                    <Ionicons name="locate-outline" size={26} color={ac.text1} />
                </Bounceable>
            )}


            <ImportCardModal
                visible={importVisible}
                onClose={() => setImportVisible(false)}
                boardId={board?.id}
                existingCardIds={[
                    ...cards.map(c => c.id),
                    ...entityCards.map(ec => `entity_${ec.id}`),
                    ...planCards.map(pc => `plan_${pc.id}`),
                ]}
                onImported={loadAll}
            />

            {radialMenu.visible && (
                <RadialMenu x={radialMenu.x} y={radialMenu.y} anim={radialAnim} highlightedKey={highlightedKey} />
            )}
        </View>
    );
}



const styles = StyleSheet.create({
    root: { flex: 1 },
    toolbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12, zIndex: 100, overflow: 'visible',
    },
    toolbarActions: {
        flexDirection: 'row', alignItems: 'center', gap: 16,
    },
    pill: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    pillTxt: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 15, flexShrink: 1 },
    canvas: { width: CANVAS_SIZE, height: CANVAS_SIZE },
    editHint: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, backgroundColor: 'rgba(99,102,241,0.08)' },
    editHintTxt: { fontSize: 12, color: '#4F46E5', fontWeight: '500' },
    locateBtn: {
        position: 'absolute', bottom: 44, right: 20, zIndex: 50,
    },
    flex1: { flex: 1 },
    canvasContainer: { width: CANVAS_SIZE, height: CANVAS_SIZE },
    toolbarActions: { flexDirection: 'row', gap: 2, overflow: 'visible' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
