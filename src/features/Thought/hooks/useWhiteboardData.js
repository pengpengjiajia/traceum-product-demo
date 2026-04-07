/**
 * useWhiteboardData — 白板数据加载与状态管理
 *
 * 【职责】
 *   - 白板的全部数据 state（cards / entityCards / planCards / links / groups / notes）
 *   - 位置缓存 ref（cardPosMap / cardHeightMap）
 *   - 6 个数据加载器 + loadAll 统一刷新
 *   - resetAllState 供 lifecycle hook 在 board 切换时调用
 *
 * 从 WhiteboardScreen.js 提取，零逻辑改动。
 */

import { useState, useCallback, useRef } from 'react';
import {
    getBoardChildren,
    getBoardLinks,
    getBoardGroups,
    getBoardNotes,
    getCategoryBoardItems, getUncategorizedBoardItems,
    getLatestItemNotes,
    getBoardPlans,
    getGoalBoardGoal, getGoalBoardProjects, getGoalBoardHabits,
    getGoalBoardAutoLinks,
} from '@shared/database';
import {
    getPanoramaAllGoals, getPanoramaProjectActions,
    getPanoramaBoardLinks,
} from '@shared/database/goalBoardQueries';

export default function useWhiteboardData({ board, boardType, categoryId, goalId }) {
    // ═══ State ═══
    const [cards, setCards] = useState([]);          // thought cards
    const [entityCards, setEntityCards] = useState([]); // entity cards (warehouse)
    const [entityNotesMap, setEntityNotesMap] = useState({}); // { [itemId]: { content, created_at } }
    const [planCards, setPlanCards] = useState([]);   // plan cards (goal: projects+habits; thought: imported)
    const [panoramaActionsMap, setPanoramaActionsMap] = useState({}); // { [projectId]: action[] }
    const [links, setLinks] = useState([]);
    const [groups, setGroups] = useState([]);
    const [notes, setNotes] = useState([]);
    const [linksVersion, setLinksVersion] = useState(0);
    const [tempLine, setTempLine] = useState(null);

    // ═══ Refs ═══
    const cardPosMap = useRef({});
    const cardHeightMap = useRef({});
    const tempLineRef = useRef(null);

    // ═══ Data Loaders ═══
    const loadCards = useCallback(async () => {
        if (!board?.id || boardType === 'goal' || boardType === 'panorama') return;
        const data = await getBoardChildren(board.id);
        setCards(data);
        const existing = cardPosMap.current;
        data.forEach(c => { existing[c.id] = { x: c.board_x ?? 1000, y: c.board_y ?? 1000 }; });
    }, [board?.id, boardType]);

    const loadLinks = useCallback(async () => {
        if (!board?.id) return;
        if (boardType === 'panorama') {
            const allLinks = await getPanoramaBoardLinks();
            setLinks(allLinks);
        } else if (boardType === 'goal' && goalId) {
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
            // Panorama: load ALL goals + ALL projects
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

    // ═══ Reset（lifecycle hook 在 board 切换时调用） ═══
    const resetAllState = useCallback(() => {
        setCards([]);
        setEntityCards([]);
        setPlanCards([]);
        setLinks([]);
        setGroups([]);
        setNotes([]);
        cardPosMap.current = {};
        cardHeightMap.current = {};
    }, []);

    return {
        // State
        cards, setCards, entityCards, setEntityCards, entityNotesMap,
        planCards, setPlanCards, panoramaActionsMap,
        links, setLinks, groups, setGroups, notes, setNotes,
        linksVersion, setLinksVersion, tempLine, setTempLine,
        // Refs
        cardPosMap, cardHeightMap, tempLineRef,
        // Loaders
        loadAll, loadCards, loadLinks, loadGroups, loadNotes,
        // Reset
        resetAllState,
    };
}
