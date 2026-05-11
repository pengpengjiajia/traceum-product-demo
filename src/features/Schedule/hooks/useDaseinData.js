/**
 * useDaseinData — DaseinView 的数据加载 + 计算逻辑
 *
 * 从 DaseinView.js 提取，负责：
 * - 6 个异步数据加载器（想法/阶段/钉选/专注/独立/日记）
 * - 5 个 useMemo 查找表（goals/childrenByParent/projectsByStage/goalColorMap/allTabsMemo）
 * - 辅助计算函数（getGoalStats/getActiveActions 等）
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { InteractionManager } from 'react-native';
import {
    getThoughtsLinkedToPlans,
    getPinnedPilesWithChildren,
    getAllNonDiaryPiles,
    toggleThoughtPin,
    getFocusStatsGlobalByDate,
    getFocusSessionsWithPlanByDate,
    getFocusMinutesByPlanForDate,
    getStandaloneProjects,
    getUnlinkedHabits,
    getDiaries,
    getTodayDiaryFromPile,
    getThoughtsAndDiariesByDate,
} from '@shared/database';
import { getStagesByGoal } from '@shared/database/plans/stages';
import { getSoulAttribute } from '@shared/theme/constants';
import { enrichActionForDisplay, sortActionsByTime } from '../utils/actionHelpers';

import { shouldShowActionOnDate } from '../utils/actionDateFilter';

// ── 活跃条目过滤 ──
const activeFilter = (p) => p.status !== 'done' && p.status !== 'farewell';

const useDaseinData = ({ plans, habitLogs, habitMoods, selectedDate, isCheckedToday, onRefresh }) => {
    // =============================================
    // 异步状态
    // =============================================
    const [linkedThoughts, setLinkedThoughts] = useState([]);
    const [pinnedPiles, setPinnedPiles] = useState([]);
    const [selectedPileIdx, setSelectedPileIdx] = useState(0);
    const [stagesMap, setStagesMap] = useState({});
    const [showPilePicker, setShowPilePicker] = useState(false);
    const [allPiles, setAllPiles] = useState([]);
    const [focusMinutes, setFocusMinutes] = useState(0);
    const [focusCount, setFocusCount] = useState(0);
    const [focusMinutesByPlan, setFocusMinutesByPlan] = useState({});
    const [todayFocusSessions, setTodayFocusSessions] = useState([]);
    const [todayDiary, setTodayDiary] = useState(null);
    const [standaloneProjects, setStandaloneProjects] = useState([]);
    const [standaloneHabits, setStandaloneHabits] = useState([]);
    const [todayThoughts, setTodayThoughts] = useState([]); // 当日想法（非日记）


    // =============================================
    // 数据加载器
    // =============================================
    const loadLinkedThoughts = useCallback(async () => {
        try {
            const groups = await getThoughtsLinkedToPlans();
            setLinkedThoughts(groups);
        } catch (e) {
            console.error('加载关联想法失败:', e);
        }
    }, []);

    const loadStages = useCallback(async () => {
        try {
            const goalItems = plans.filter(p => p.type === 'goal');
            const results = await Promise.allSettled(
                goalItems.map(async (goal) => {
                    const stages = await getStagesByGoal(goal.id);
                    return { goalId: goal.id, stages };
                })
            );
            const map = {};
            results.forEach((result) => {
                if (result.status !== 'fulfilled') {
                    return;
                }
                const { goalId, stages } = result.value;
                if (stages && stages.length > 0) map[goalId] = stages;
            });
            setStagesMap(map);
        } catch (e) {
            console.error('加载阶段失败:', e);
        }
    }, [plans]);

    const loadPinnedPiles = useCallback(async () => {
        try {
            const piles = await getPinnedPilesWithChildren();
            setPinnedPiles(piles);
            setSelectedPileIdx(prev => Math.min(prev, Math.max(0, piles.length - 1)));
        } catch (e) {
            console.error('加载固定想法堆失败:', e);
        }
    }, []);

    const loadAllPilesForPicker = useCallback(async () => {
        try {
            const piles = await getAllNonDiaryPiles();
            setAllPiles(piles);
        } catch (e) {
            console.error('加载全部想法堆失败:', e);
        }
    }, []);

    const handleTogglePilePin = useCallback(async (pileId, currentlyPinned) => {
        await toggleThoughtPin([pileId], !currentlyPinned);
        await Promise.all([loadAllPilesForPicker(), loadPinnedPiles()]);
    }, [loadAllPilesForPicker, loadPinnedPiles]);

    const loadSelectedDiary = useCallback(async () => {
        try {
            const pileDiary = await getTodayDiaryFromPile(selectedDate);
            if (pileDiary) { setTodayDiary(pileDiary); return; }
            const all = await getDiaries();
            const diary = all.find(d => d.date === selectedDate);
            setTodayDiary(diary || null);
        } catch (e) {
            console.error('加载日记失败:', e);
        }
    }, [selectedDate]);

    const loadTodayThoughts = useCallback(async () => {
        try {
            const { thoughts } = await getThoughtsAndDiariesByDate(selectedDate);
            setTodayThoughts(thoughts);
        } catch (e) {
            console.error('加载今日想法失败:', e);
        }
    }, [selectedDate]);

    const loadFocusStats = useCallback(async () => {
        try {
            const [stats, sessions, planMins] = await Promise.all([
                getFocusStatsGlobalByDate(selectedDate),
                getFocusSessionsWithPlanByDate(selectedDate),
                getFocusMinutesByPlanForDate(selectedDate),
            ]);
            setFocusMinutes(stats.totalMinutes);
            setFocusCount(stats.count);
            setTodayFocusSessions(sessions);
            setFocusMinutesByPlan(planMins);
        } catch {
            setFocusMinutes(0);
            setFocusCount(0);
            setTodayFocusSessions([]);
            setFocusMinutesByPlan({});
        }
    }, [selectedDate]);

    const loadStandalone = useCallback(async () => {
        try {
            const [sp, uh] = await Promise.all([
                getStandaloneProjects(),
                getUnlinkedHabits(),
            ]);
            setStandaloneProjects(sp);
            setStandaloneHabits(uh.filter(h => h.status !== 'done' && h.status !== 'farewell'));
        } catch (e) {
            console.error('加载独立数据失败:', e);
        }
    }, []);

    // =============================================
    // 生命周期
    // =============================================
    useEffect(() => {
        const handle = InteractionManager.runAfterInteractions(() => {
            loadLinkedThoughts();
            loadPinnedPiles();
            loadFocusStats();
            loadStandalone();
            loadSelectedDiary();
            loadStages();
        });
        return () => handle.cancel();
    }, [
        loadFocusStats,
        loadLinkedThoughts,
        loadPinnedPiles,
        loadSelectedDiary,
        loadStages,
        loadStandalone,
    ]);

    useEffect(() => {
        loadSelectedDiary();
        loadTodayThoughts();
    }, [loadSelectedDiary, loadTodayThoughts, selectedDate]);

    const handleFullRefresh = useCallback(async () => {
        await onRefresh?.();
        await Promise.all([
            loadLinkedThoughts(),
            loadPinnedPiles(),
            loadFocusStats(),
            loadStandalone(),
            loadSelectedDiary(),
            loadTodayThoughts(),
            loadStages(),
        ]);
    }, [onRefresh, loadLinkedThoughts, loadPinnedPiles, loadFocusStats, loadStandalone, loadSelectedDiary, loadTodayThoughts, loadStages]);

    // =============================================
    // 计算数据（useMemo）
    // =============================================
    const goals = useMemo(() =>
        plans.filter(p => p.type === 'goal').sort((a, b) => a.created_at - b.created_at),
        [plans]
    );

    const childrenByParent = useMemo(() => {
        const map = {};
        plans.forEach(p => {
            if (p.parent_id) {
                if (!map[p.parent_id]) map[p.parent_id] = [];
                map[p.parent_id].push(p);
            }
        });
        return map;
    }, [plans]);

    const projectsByStage = useMemo(() => {
        const map = {};
        plans.forEach(p => {
            if (p.type === 'project' && p.stage_id) {
                if (!map[p.stage_id]) map[p.stage_id] = [];
                map[p.stage_id].push(p);
            }
        });
        return map;
    }, [plans]);

    const getActiveProjects = useCallback((parentId, excludeStaged) => {
        const items = (childrenByParent[parentId] || []).filter(p => p.type === 'project' && activeFilter(p));
        return excludeStaged ? items.filter(p => !p.stage_id) : items;
    }, [childrenByParent]);

    const getActiveActions = useCallback((parentId) =>
        (childrenByParent[parentId] || []).filter(p => p.type === 'habit' && activeFilter(p)),
        [childrenByParent]
    );

    const goalColorMap = useMemo(() => {
        const map = {};
        goals.forEach(goal => {
            // 使用目标自身的 color_type，与 VisionDetailModal 保持一致
            map[goal.id] = getSoulAttribute(goal.color_type).color;
        });
        return map;
    }, [goals]);

    const allTabsMemo = useMemo(() => {
        const tabs = [];
        goals.forEach(goal => {
            const color = goalColorMap[goal.id] || '#007AFF';
            const goalStages = stagesMap[goal.id] || [];
            const children = [];

            goalStages.forEach(stage => {
                children.push({ type: 'stage', item: stage, breadcrumb: goal.title });
                // Show ALL projects (incl. done) — visual distinction handled in UI
                const sp = (projectsByStage[stage.id] || []);
                sp.forEach(proj => {
                    children.push({ type: 'project', item: proj, breadcrumb: `${goal.title} › ${stage.title}` });
                    getActiveActions(proj.id).forEach(action => {
                        children.push({ type: 'action', item: action, breadcrumb: `${stage.title} › ${proj.title}` });
                    });
                });
            });

            // Orphan projects: show ALL (incl. done), excluding staged ones
            const allOrphanProjects = (childrenByParent[goal.id] || [])
                .filter(p => p.type === 'project' && !p.stage_id);
            allOrphanProjects.forEach(proj => {
                children.push({ type: 'project', item: proj, breadcrumb: `${goal.title} › 项目` });
                getActiveActions(proj.id).forEach(action => {
                    children.push({ type: 'action', item: action, breadcrumb: `${goal.title} › ${proj.title}` });
                });
            });

            getActiveActions(goal.id).forEach(action => {
                children.push({ type: 'action', item: action, breadcrumb: `${goal.title} › 行动` });
            });

            if (children.length > 0) {
                tabs.push({ id: goal.id, label: goal.title, color, icon: 'flag', goalData: goal, children });
            }
        });
        return tabs;
    }, [goals, stagesMap, projectsByStage, childrenByParent, goalColorMap, getActiveActions]);

    const getGoalStats = useCallback((goalId) => {
        const projects = getActiveProjects(goalId, false);
        const directActions = getActiveActions(goalId);
        let totalActions = directActions.length;
        let checkedActions = directActions.filter(a => isCheckedToday(a.id)).length;
        projects.forEach(p => {
            const actions = getActiveActions(p.id);
            totalActions += actions.length;
            checkedActions += actions.filter(a => isCheckedToday(a.id)).length;
        });
        return { projects: projects.length, totalActions, checkedActions };
    }, [isCheckedToday, getActiveProjects, getActiveActions]);

    const selectedActions = useMemo(() => {
        const habits = plans.filter(p => shouldShowActionOnDate(p, selectedDate, habitLogs[p.id]));
        const mapped = habits.map(h => enrichActionForDisplay(h, plans, habitLogs, selectedDate, habitMoods));
        return sortActionsByTime(mapped);
    }, [plans, habitLogs, habitMoods, selectedDate]);

    const allCheckInLogs = useMemo(() => {
        const logs = [];
        Object.values(habitLogs).forEach(dateSet => {
            if (dateSet && dateSet.forEach) {
                dateSet.forEach(dateStr => { logs.push({ date: dateStr }); });
            }
        });
        return logs;
    }, [habitLogs]);

    const focusDisplay = useMemo(() => {
        const totalMinutes = Math.max(0, Math.round(focusMinutes || 0));
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        if (h === 0) return `${m}m`;
        if (m === 0) return `${h}h`;
        return `${h}h${String(m).padStart(2, "0")}m`;
    }, [focusMinutes]);

    // =============================================
    // 返回
    // =============================================
    return {
        // 异步数据
        linkedThoughts, pinnedPiles, selectedPileIdx, setSelectedPileIdx,
        stagesMap, showPilePicker, setShowPilePicker,
        allPiles, focusMinutes, focusCount, focusMinutesByPlan, todayFocusSessions,
        todayDiary, standaloneProjects, standaloneHabits,
        todayThoughts,
        // 计算数据
        goals, goalColorMap, allTabsMemo, selectedActions,
        allCheckInLogs, focusDisplay, childrenByParent,
        // 工具函数
        getGoalStats, getActiveActions, getActiveProjects,
        // 加载器
        handleFullRefresh, loadLinkedThoughts, loadFocusStats,
        loadAllPilesForPicker, handleTogglePilePin, loadPinnedPiles,
        loadSelectedDiary, loadTodayThoughts,
    };
};

export default useDaseinData;
