/**
 * useVisionDetail.js
 *
 * 从 VisionDetailModal 提取的状态 + 处理逻辑 hook
 * 使组件只负责渲染，逻辑全部集中在此处
 */
import { useState, useEffect, useCallback } from 'react';
import { Alert, ActionSheetIOS, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
    getGoalFocusDailyByRange, getGoalStreamDailyByRange,
    getStagesByGoal, addStage, updateStage, deleteStage,
    getProjectsByGoal, addProject, deleteProject,
    updatePlanTitle, syncMentionLinks, updatePlanPhase,
    getBacklinks, getGoalBoard, getOrCreateGoalBoard,
    getBoardChildren, getBoardGroups, getBoardPlans,
    getGoalBoardGoal, getGoalBoardProjects, getGoalBoardHabits,
    ensureStageGroups, ensureGoalBoardLayout,
} from '@shared/database';

export default function useVisionDetail({ goal, visible, onClose, onUpdate, onOpenPlan, onDelete }) {
    const navigation = useNavigation();

    // ── State ──
    const [title, setTitle] = useState('');
    const [stages, setStages] = useState([]);
    const [stageProjects, setStageProjects] = useState({});
    const [orphanProjects, setOrphanProjects] = useState([]);
    const [expandedStages, setExpandedStages] = useState({});
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [localColorType, setLocalColorType] = useState(goal?.color_type || 'pure');
    const [stageThoughts, setStageThoughts] = useState([]);
    const [goalBoard, setGoalBoard] = useState(null);
    const [boardCards, setBoardCards] = useState([]);
    const [boardGroups, setBoardGroups] = useState([]);
    const [goalFocusDaily, setGoalFocusDaily] = useState([]);
    const [goalStreamData, setGoalStreamData] = useState([]);

    // ── Data Loading ──
    const loadData = useCallback(async () => {
        if (!goal) return;
        const today = new Date();
        const end = today.toISOString().split('T')[0];
        const startD = new Date(today);
        startD.setDate(startD.getDate() - 27);
        const start = startD.toISOString().split('T')[0];

        const [stageData, allProjects, focusRows, streamRows] = await Promise.all([
            getStagesByGoal(goal.id),
            getProjectsByGoal(goal.id),
            getGoalFocusDailyByRange(goal.id, start, end),
            getGoalStreamDailyByRange(goal.id, start, end),
        ]);
        setStages(stageData);
        setGoalFocusDaily(focusRows);
        setGoalStreamData(streamRows);

        const grouped = {};
        const orphans = [];
        for (const proj of allProjects) {
            if (proj.stage_id && stageData.some(s => s.id === proj.stage_id)) {
                if (!grouped[proj.stage_id]) grouped[proj.stage_id] = [];
                grouped[proj.stage_id].push(proj);
            } else {
                orphans.push(proj);
            }
        }
        setStageProjects(grouped);
        setOrphanProjects(orphans);

        if (Object.keys(expandedStages).length === 0 && stageData.length > 0) {
            const expanded = {};
            stageData.forEach(s => { expanded[s.id] = true; });
            setExpandedStages(expanded);
        }

        // ── 加载每个项目关联的想法（按阶段分组）──
        const stageThoughtsArr = [];
        for (const stage of stageData) {
            const projects = grouped[stage.id] || [];
            const projectThoughts = [];
            for (const proj of projects) {
                const thoughts = await getBacklinks(String(proj.id));
                if (thoughts.length > 0) {
                    projectThoughts.push({ project: proj, thoughts });
                }
            }
            stageThoughtsArr.push({ stage, projectThoughts });
        }
        const orphanThoughts = [];
        for (const proj of orphans) {
            const thoughts = await getBacklinks(String(proj.id));
            if (thoughts.length > 0) {
                orphanThoughts.push({ project: proj, thoughts });
            }
        }
        if (orphanThoughts.length > 0) {
            stageThoughtsArr.push({ stage: { id: '__orphan__', title: '未分配项目' }, projectThoughts: orphanThoughts });
        }
        setStageThoughts(stageThoughtsArr);

        // ── 加载目标专属白板 ──
        try {
            const board = await getGoalBoard(goal.id);
            setGoalBoard(board);
            if (board) {
                await ensureStageGroups(board.id, goal.id);
                await ensureGoalBoardLayout(goal.id);

                const [goalData, projects, habits, thoughtCards, plans, grps] = await Promise.all([
                    getGoalBoardGoal(goal.id),
                    getGoalBoardProjects(goal.id),
                    getGoalBoardHabits(goal.id),
                    getBoardChildren(board.id),
                    getBoardPlans(board.id),
                    getBoardGroups(board.id),
                ]);
                const allCards = [];
                const planToCard = (p) => ({
                    id: p.id,
                    title: p.title || '无题',
                    content: p.content || '',
                    board_x: p.board_x,
                    board_y: p.board_y,
                    date: p.start_date,
                });
                if (goalData) {
                    if (goalData.board_x == null) goalData.board_x = 1100;
                    if (goalData.board_y == null) goalData.board_y = 800;
                    allCards.push(planToCard(goalData));
                }
                projects.forEach(p => allCards.push(planToCard(p)));
                habits.forEach(p => allCards.push(planToCard(p)));
                plans.forEach(p => allCards.push(planToCard(p)));
                thoughtCards.forEach(c => allCards.push(c));
                setBoardCards(allCards);
                setBoardGroups(grps || []);
            } else {
                setBoardCards([]);
                setBoardGroups([]);
            }
        } catch (e) {
            console.warn('loadGoalBoard failed:', e);
        }
    }, [goal]);

    useEffect(() => {
        if (goal && visible) {
            setTitle(goal.title);
            setLocalColorType(goal.color_type || 'pure');
            loadData();
        }
    }, [goal, visible]);

    // ── Handlers ──
    const toggleStage = useCallback((stageId) => {
        setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
    }, []);

    const handleAddStage = useCallback(() => {
        Alert.prompt('新建阶段', '输入阶段名称（如"系统学习期"）', async (text) => {
            if (text && text.trim()) {
                const today = new Date().toISOString().split('T')[0];
                await addStage(goal.id, text.trim(), '', today, null);
                loadData();
            }
        });
    }, [goal, loadData]);

    const handleStagePress = useCallback((stage) => {
        onClose && onClose();
        setTimeout(() => {
            navigation.navigate('BioDetail', {
                bioItem: {
                    id: `stage_${stage.id}`,
                    title: stage.title || '',
                    content: stage.description || '',
                    date: stage.start_date || new Date().toISOString().split('T')[0],
                    images: [],
                },
                onSave: async (newItem) => {
                    await updateStage(stage.id, newItem.title, newItem.content, stage.start_date, stage.end_date);
                    await syncMentionLinks(stage.id, 'stage', newItem.content || '');
                    onUpdate && onUpdate();
                },
                onDelete: null,
            });
        }, 350);
    }, [onClose, navigation, onUpdate]);

    const handleStageLongPress = useCallback((stage) => {
        if (Platform.OS !== 'ios') return;
        ActionSheetIOS.showActionSheetWithOptions(
            {
                options: ['取消', '设置开始日期', '设置结束日期', '编辑策略', '删除阶段'],
                destructiveButtonIndex: 4,
                cancelButtonIndex: 0,
            },
            async (idx) => {
                if (idx === 1) {
                    Alert.prompt('开始日期', '格式: YYYY-MM-DD', async (dateStr) => {
                        if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
                            await updateStage(stage.id, stage.title, stage.description, dateStr.trim(), stage.end_date);
                            loadData();
                        }
                    }, 'plain-text', stage.start_date || '');
                } else if (idx === 2) {
                    Alert.prompt('结束日期', '格式: YYYY-MM-DD（留空表示进行中）', async (dateStr) => {
                        const endDate = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim()) ? dateStr.trim() : null;
                        await updateStage(stage.id, stage.title, stage.description, stage.start_date, endDate);
                        loadData();
                    }, 'plain-text', stage.end_date || '');
                } else if (idx === 3) {
                    handleStagePress(stage);
                } else if (idx === 4) {
                    Alert.alert('删除阶段', `确定要删除「${stage.title}」吗？`, [
                        { text: '取消', style: 'cancel' },
                        { text: '删除', style: 'destructive', onPress: async () => { await deleteStage(stage.id); loadData(); } }
                    ]);
                }
            }
        );
    }, [loadData, handleStagePress]);

    const handleOpenWhiteboard = useCallback(async () => {
        let board = goalBoard;
        if (!board) {
            board = await getOrCreateGoalBoard(goal.id, goal.title);
            setGoalBoard(board);
        }
        if (board) {
            onClose();
            setTimeout(() => {
                navigation.navigate({ name: 'Whiteboard', params: { board, goalId: goal.id }, key: `wb_goal_${board.id}` });
            }, 350);
        }
    }, [goalBoard, goal, onClose, navigation]);

    const handleProjectPress = useCallback((proj) => {
        onClose();
        if (onOpenPlan) onOpenPlan(proj);
    }, [onClose, onOpenPlan]);

    const handleAddProjectToStage = useCallback((stageId) => {
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim() && goal?.id) {
                await addProject(goal.id, text.trim(), stageId, '', null, null);
                loadData();
                onUpdate && onUpdate();
            }
        });
    }, [goal, loadData, onUpdate]);

    const handleAddOrphanProject = useCallback(() => {
        Alert.prompt('新建独立项目', '输入项目名称', async (text) => {
            if (text && text.trim() && goal?.id) {
                await addProject(goal.id, text.trim(), null, '', null, null);
                loadData();
                onUpdate && onUpdate();
            }
        });
    }, [goal, loadData, onUpdate]);

    const handleDeleteProject = useCallback((projId, projTitle) => {
        Alert.alert('删除项目', `确定删除「${projTitle}」及其所有任务吗？`, [
            { text: '取消', style: 'cancel' },
            { text: '删除', style: 'destructive', onPress: async () => { await deleteProject(projId); loadData(); } }
        ]);
    }, [loadData]);

    const handleMoreOptions = useCallback(() => {
        if (Platform.OS !== 'ios') return;
        ActionSheetIOS.showActionSheetWithOptions(
            {
                options: ['取消', '编辑标题', '标记完成', '归档', '删除目标'],
                destructiveButtonIndex: 4,
                cancelButtonIndex: 0,
            },
            async (idx) => {
                if (idx === 1) {
                    Alert.prompt('编辑标题', null, async (txt) => {
                        if (txt && txt.trim()) {
                            setTitle(txt.trim());
                            await updatePlanTitle(goal.id, txt.trim());
                            onUpdate && onUpdate();
                        }
                    }, 'plain-text', title);
                } else if (idx === 2) {
                    await updatePlanPhase(goal.id, 'star');
                    onUpdate && onUpdate();
                    Alert.alert('🌟 已达成', '恭喜你实现了这个目标！');
                } else if (idx === 3) {
                    await updatePlanPhase(goal.id, 'archived');
                    onUpdate && onUpdate();
                    onClose();
                } else if (idx === 4) {
                    Alert.alert('删除', '确定删除该目标及其所有数据吗？', [
                        { text: '取消' },
                        { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(goal.id); onClose(); } }
                    ]);
                }
            }
        );
    }, [goal, title, onUpdate, onClose, onDelete]);

    const fmtDate = useCallback((d) => {
        if (!d) return '';
        const parts = d.split('-');
        if (parts.length === 3) return `${parseInt(parts[1])}月${parseInt(parts[2])}日`;
        return d;
    }, []);

    return {
        // State
        title, stages, stageProjects, orphanProjects,
        expandedStages, showColorPicker, setShowColorPicker,
        localColorType, setLocalColorType,
        stageThoughts, goalBoard, boardCards, boardGroups,
        goalFocusDaily, goalStreamData,
        // Handlers
        loadData, toggleStage,
        handleAddStage, handleStagePress, handleStageLongPress,
        handleOpenWhiteboard, handleProjectPress,
        handleAddProjectToStage, handleAddOrphanProject,
        handleDeleteProject, handleMoreOptions,
        fmtDate,
    };
}
