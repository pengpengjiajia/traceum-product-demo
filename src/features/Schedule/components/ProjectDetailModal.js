import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Dimensions, ActionSheetIOS, Platform, TextInput, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { updateProjectStatus, getAllGoals, updateProjectStage, getHabitsByProject, checkInHabit, getPlanById, getStageById, updatePlanDetails, checkIsHabitDoneToday, getHabitLogs, getUnlinkedHabits, updatePlanParent, updatePlanThinking, updatePlanTitle, updatePlanStartDate, updatePlanEndDate, syncMentionLinks, deleteProject, updatePlanColorType } from '@shared/database';
import HabitItem from '@shared/components/shared/HabitItem';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { calculateStreak } from '../utils/actionHelpers';
import { getSoulAttribute } from '@shared/theme/constants';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';

const STATUS_MAP = {
    'todo': { label: '待开始', color: '#8E8E93', bg: '#F2F2F7', icon: 'hourglass-outline' },
    'in_progress': { label: '进行中', color: '#007AFF', bg: '#E3F2FD', icon: 'play-circle-outline' },
    'done': { label: '已完成', color: '#34C759', bg: '#E8F5E9', icon: 'checkmark-circle-outline' }
};

const ProjectDetailModal = ({
    visible,
    onClose,
    project,
    themeColor = '#007AFF',
    onUpdate,
    onOpenPlan,
    onOpenHabit,  // 新增：打开行动详情页的回调
    onAddHabit,
    onEditProject // 新增：使用 BioDetailScreen 编辑项目的回调
}) => {
    // 导航 — 用于跳转到 BioDetailScreen
    const navigation = useNavigation();

    // State
    const [actions, setActions] = useState([]);
    const [goal, setGoal] = useState(null);
    const [stage, setStage] = useState(null);
    const [stats, setStats] = useState({ total: 0, completed: 0, percent: 0 });
    const [allGoals, setAllGoals] = useState([]);
    const [isExpanded, setIsExpanded] = useState(false); // For Thoughts

    // Date Editing State (日期编辑)
    const [isEditingStartDate, setIsEditingStartDate] = useState(false);
    const [isEditingEndDate, setIsEditingEndDate] = useState(false);
    // 本地日期状态 - 用于立即更新UI
    const [localStartDate, setLocalStartDate] = useState(null);
    const [localEndDate, setLocalEndDate] = useState(null);

    // 关联现有行动状态
    const [isLinkActionModalVisible, setIsLinkActionModalVisible] = useState(false);
    const [unlinkedActions, setUnlinkedActions] = useState([]);

    // Custom Parent Picker State
    const [showContextPicker, setShowContextPicker] = useState(false);
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [localColorType, setLocalColorType] = useState(project?.color_type || 'pure');

    useEffect(() => {
        if (project && visible) {
            loadDeepData();
            loadAllGoalsForSelection();
            setLocalStartDate(project.start_date);
            setLocalEndDate(project.end_date);
            setLocalColorType(project.color_type || 'pure');
        }
    }, [project, visible]);

    const loadAllGoalsForSelection = async () => {
        // Function no longer needed since ContextPicker fetches its own data
        // but keeping it empty or fetching just in case
    };

    const loadDeepData = async () => {
        if (!project) return;

        // 0. Auto-Sync Status based on Date (User Request)
        const today = new Date().toISOString().split('T')[0];
        let currentStatus = project.status;

        if (project.start_date && project.end_date) {
            let targetStatus = currentStatus;

            if (today < project.start_date) {
                targetStatus = 'todo';
            } else if (today >= project.start_date && today <= project.end_date) {
                targetStatus = 'in_progress';
            } else if (today > project.end_date) {
                // If it's effectively over, mark as done (User Logic: Time Period = Status)
                if (currentStatus !== 'overachieved') { // Preserve overachieved
                    targetStatus = 'done';
                }
            }

            if (targetStatus !== currentStatus) {
                await updateProjectStatus(project.id, targetStatus);
                project.status = targetStatus; // Update local ref
                currentStatus = targetStatus;
                onUpdate && onUpdate(); // Notify parent
            }
        }

        // 1. Fetch Hierarchy
        let goalData = null;
        let stageData = null;
        if (project.parent_id) goalData = await getPlanById(project.parent_id);
        if (project.stage_id) stageData = await getStageById(project.stage_id);
        setGoal(goalData);
        setStage(stageData);

        // 2. Fetch Actions (Habits only)
        const habitsData = await getHabitsByProject(project.id);

        const taggedHabits = await Promise.all(habitsData.map(async (h) => {
            const isChecked = await checkIsHabitDoneToday(h.id);
            // Calculate Streak
            const logs = await getHabitLogs(h.id);
            const logsMap = { [h.id]: new Set(logs) }; // calculateStreak expects map of sets
            const streak = calculateStreak(h.id, logsMap);

            return {
                ...h, type: 'habit', isCheckedToday: isChecked, streak: streak
            };
        }));

        setActions(taggedHabits);

        // 3. Stats
        const total = taggedHabits.length;
        const completed = taggedHabits.filter(a => a.isCheckedToday).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        setStats({ total, completed, percent });
    };

    const handleGoalSelect = () => {
        // Open the custom ContextPicker in 'project' targetType mode
        setShowContextPicker(true);
    };

    const handleStatusSelect = () => {
        if (Platform.OS === 'ios') {
            const options = ['待开始', '进行中', '✅ 已完成', '取消'];
            const values = ['todo', 'in_progress', 'done'];
            const cancelIndex = 3;

            ActionSheetIOS.showActionSheetWithOptions({
                options,
                cancelButtonIndex: cancelIndex,
                title: '项目状态',
                message: '请根据当前进度调整状态'
            },
                async (idx) => {
                    if (idx === cancelIndex) return;
                    const nextStatus = values[idx];

                    // Logic Check: Don't allow Done if percent < 100? (Optional, asking user preferred)
                    if (nextStatus === 'done' && stats.percent < 100) {
                        Alert.alert('确认完成？', '当前项目下还有未完成的行动，确定要标记为完成吗？', [
                            { text: '取消', style: 'cancel' },
                            {
                                text: '确认完成', onPress: async () => {
                                    await updateProjectStatus(project.id, nextStatus);
                                    project.status = nextStatus;
                                    onUpdate && onUpdate();
                                }
                            }
                        ]);
                    } else {
                        await updateProjectStatus(project.id, nextStatus);
                        project.status = nextStatus;
                        onUpdate && onUpdate();
                    }
                }
            );
        }
    };

    // Action Handlers
    const handleTaskAction = (task) => { /* ... existing logic ... */
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['取消', '标记完成', '🚀 超额完成', '📅 推迟到明天', '编辑', '删除'],
                    destructiveButtonIndex: 5,
                    cancelButtonIndex: 0,
                    title: task.title
                },
                async (idx) => {
                    if (idx === 1) await setTaskStatus(task.id, 'done');
                    else if (idx === 2) await setTaskStatus(task.id, 'overachieved');
                    else if (idx === 3) await postponeTask(task.id);
                    else if (idx === 4) handleEditTask(task);
                    else if (idx === 5) handleDeleteTask(task.id, task.title);
                    if (idx !== 0 && idx !== 4 && idx !== 5) { loadDeepData(); onUpdate && onUpdate(); }
                }
            );
        }
    };
    const handleHabitCheckIn = async (habitId) => {
        await checkInHabit(habitId, new Date().toISOString().split('T')[0]);
        loadDeepData(); onUpdate && onUpdate();
    };
    const handleDeleteTask = (id, title) => {
        Alert.alert('删除', `确定删除 ${title}？`, [{ text: '取消' }, { text: '删除', style: 'destructive', onPress: async () => { await deleteTask(id); loadDeepData(); onUpdate && onUpdate(); } }]);
    };
    const handleEditTask = (task) => {
        Alert.prompt('编辑', null, async (text) => { if (text && text !== task.title) { await updateTask(task.id, text, task.due_date, task.priority); loadDeepData(); } }, 'plain-text', task.title);
    };

    const handleMoreOptions = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['取消', '更改状态', '编辑详情', '删除项目'], // Added Edit Detail
                    destructiveButtonIndex: 3,
                    cancelButtonIndex: 0,
                    title: '项目设置'
                },
                async (idx) => {
                    if (idx === 1) handleStatusSelect();
                    else if (idx === 2) {
                        // 使用内嵌弹窗编辑
                        setEditTitle(project.title);
                        setEditContent(project.content || '');
                        setEditDate(project.start_date || new Date().toISOString().split('T')[0]);
                        let imgs = project.images;
                        if (typeof imgs === 'string') {
                            try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                        }
                        setEditImages(imgs || []);
                        setIsEditingProject(true);
                    }
                    else if (idx === 3) handleDeleteProject();
                }
            );
        }
    };

    const handleDeleteProject = () => {
        Alert.alert('删除项目', `确定删除「${project.title}」及其所有关联数据吗？此操作无法撤销。`, [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    try {
                        await deleteProject(project.id);
                        onUpdate && onUpdate();
                        onClose && onClose();
                    } catch (e) {
                        console.error('删除项目失败:', e);
                        Alert.alert('错误', '删除失败，请重试');
                    }
                }
            }
        ]);
    };

    const handleSaveStartDate = async (dateStr) => {
        if (!project) return;
        try {

            setLocalStartDate(dateStr);
            setIsEditingStartDate(false);
            await updatePlanStartDate(project.id, dateStr);
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleSaveStartDate] Error:', error);
        }
    };

    const handleSaveEndDate = async (dateStr) => {
        if (!project) return;
        try {
            setLocalEndDate(dateStr);
            setIsEditingEndDate(false);
            await updatePlanEndDate(project.id, dateStr);
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleSaveEndDate] Error:', error);
        }
    };

    // 添加行动（新建或关联现有）
    // 直接新建行动
    const handleCreateAction = () => {
        onAddHabit && onAddHabit(project.id);
    };

    // 关联现有行动
    const handleLinkExistingAction = async () => {
        const unlinked = await getUnlinkedHabits();
        if (unlinked.length === 0) {
            Alert.alert('提示', '暂无未关联的行动可供选择');
            return;
        }
        setUnlinkedActions(unlinked);
        setIsLinkActionModalVisible(true);
    };

    const handleLinkAction = async (actionId) => {
        try {
            await updatePlanParent(actionId, project.id);
            setIsLinkActionModalVisible(false);
            loadDeepData();
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleLinkAction] Error:', error);
            Alert.alert('错误', '关联失败，请重试');
        }
    };

    if (!project) return null;
    const status = STATUS_MAP[project.status] || STATUS_MAP['todo'];

    // Date & Remaining Logic
    const startStr = project.start_date ? project.start_date.replace(/-/g, '.') : '';
    const endStr = project.end_date ? project.end_date.replace(/-/g, '.') : '';
    const dateRange = (startStr && endStr) ? `${startStr} - ${endStr}` : startStr || endStr || '设定周期';

    // Parse Images
    let projectImages = [];
    try {
        if (project.images) {
            projectImages = typeof project.images === 'string' ? JSON.parse(project.images) : project.images;
        }
    } catch (e) {
        console.warn('Failed to parse project images', e);
    }


    let remainingBadge = null;
    if (project.end_date) {
        const diff = Math.ceil((new Date(project.end_date) - new Date().setHours(0, 0, 0, 0)) / 86400000);
        if (diff < 0) remainingBadge = { text: '已逾期', bg: '#FFEBEE', color: '#D32F2F' };
        else if (diff === 0) remainingBadge = { text: '今天截止', bg: '#FFF3E0', color: '#F57C00' };
        else remainingBadge = { text: `剩 ${diff} 天`, bg: '#E3F2FD', color: '#007AFF' };
    }

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={styles.container}>
                {/* Header with Badge */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="chevron-down" size={28} color="#C7C7CC" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setShowColorPicker(true)}
                        style={{
                            flexDirection: 'row', alignItems: 'center',
                            backgroundColor: getSoulAttribute(localColorType).color + '15',
                            paddingHorizontal: 12, paddingVertical: 5,
                            borderRadius: 20,
                            borderWidth: 1, borderColor: getSoulAttribute(localColorType).color + '30',
                        }}
                    >
                        <Ionicons name="folder-open" size={10} color={getSoulAttribute(localColorType).color} style={{ marginRight: 4 }} />
                        <Text style={{ fontSize: 11, fontWeight: '700', color: getSoulAttribute(localColorType).color, letterSpacing: 1.2 }}>
                            {getSoulAttribute(localColorType).label} · 项目
                        </Text>
                        <Ionicons name="chevron-down" size={12} color={getSoulAttribute(localColorType).color} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>
                    {/* More Options */}
                    <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                        <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                    </TouchableOpacity>
                </View>

                <ScrollView style={styles.content} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}>

                    {/* Title + Status */}
                    <View style={{ alignItems: 'center', marginBottom: 6 }}>
                        <Text style={{
                            fontSize: 24, fontWeight: '800', color: '#1C1C1E',
                            textAlign: 'center', letterSpacing: -0.3, lineHeight: 32,
                        }}>
                            {project.title}
                        </Text>
                        {project.status !== 'in_progress' && (
                            <View style={[styles.statusPill, { backgroundColor: status.bg, marginTop: 8 }]}>
                                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                            </View>
                        )}
                    </View>

                    {/* Breadcrumb (关联目标) */}
                    <TouchableOpacity
                        onPress={handleGoalSelect}
                        style={{
                            flexDirection: 'row', alignItems: 'center', alignSelf: 'center',
                            marginBottom: 16,
                        }}
                    >
                        <Ionicons name="flag-outline" size={13} color={(goal || stage) ? "#999" : "#007AFF"} />
                        <Text style={{ fontSize: 13, color: (goal || stage) ? '#999' : '#007AFF', marginLeft: 4 }} numberOfLines={1}>
                            {(goal || stage) ? (
                                <>
                                    {goal ? goal.title : '未命名目标'}
                                    {stage ? ` / ${stage.title}` : ''}
                                </>
                            ) : '关联长期目标 (独立项目)'}
                        </Text>
                        <Ionicons name="chevron-forward" size={12} color="#CCC" style={{ marginLeft: 2 }} />
                    </TouchableOpacity>

                    {/* ════ 一卡到底：所有章节合并在一张连续卡片中 ════ */}
                    <View style={styles.card}>

                        {/* ── 章节 1: 思考与规划 ── */}
                        <TouchableOpacity
                            onPress={() => {
                                onClose && onClose();
                                setTimeout(() => {
                                    navigation.navigate('ThoughtPile', {
                                        pile: {
                                            id: project.id,
                                            title: project.title,
                                            type: 'pile',
                                        },
                                    });
                                }, 350);
                            }}
                            style={styles.thoughtsContainer}
                        >
                            <View style={styles.thoughtsHeader}>
                                <Ionicons name="sparkles" size={14} color="#FF9500" style={{ marginRight: 6 }} />
                                <Text style={styles.thoughtsTitle}>思考与规划</Text>
                                <Ionicons name="chevron-forward" size={14} color="#FFCC80" style={{ marginLeft: 'auto' }} />
                            </View>
                            <Text style={styles.thoughtsContent} numberOfLines={2}>
                                {'点击进入项目想法空间 →'}
                            </Text>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        {/* ── 章节 2: 计划周期 ── */}
                        <View style={styles.dateSection}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={styles.iconBox}>
                                    <Ionicons name="calendar-clear-outline" size={18} color="#555" />
                                </View>
                                <View style={{ marginLeft: 10, flex: 1 }}>
                                    <Text style={{ fontSize: 11, color: '#999', marginBottom: 2 }}>计划周期</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        {/* 开始日期 - 可点击 */}
                                        <TouchableOpacity onPress={() => setIsEditingStartDate(true)}>
                                            <Text style={[styles.dateTextMain, { color: localStartDate ? '#1C1C1E' : '#999' }]}>
                                                {localStartDate ? localStartDate.replace(/-/g, '.') : '开始日期'}
                                            </Text>
                                        </TouchableOpacity>
                                        <Text style={styles.dateTextMain}> - </Text>
                                        {/* 结束日期 - 可点击 */}
                                        <TouchableOpacity onPress={() => setIsEditingEndDate(true)}>
                                            <Text style={[styles.dateTextMain, { color: localEndDate ? '#1C1C1E' : '#999' }]}>
                                                {localEndDate ? localEndDate.replace(/-/g, '.') : '结束日期'}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <Ionicons name="chevron-forward" size={16} color="#CCC" />
                            </View>
                        </View>

                        <View style={styles.divider} />

                        {/* ── 章节 3: 当前进度 ── */}
                        <View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'flex-end' }}>
                                <Text style={styles.sectionLabel}>当前进度</Text>
                                <Text style={styles.percentText}>{stats.percent}%</Text>
                            </View>
                            <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, { width: `${stats.percent}%`, backgroundColor: themeColor }]} />
                            </View>
                            <Text style={styles.progressDetailText}>{stats.completed}/{stats.total} 个行动已完成</Text>
                        </View>

                        <View style={styles.divider} />

                        {/* ── 章节 4: 关联行动 ── */}
                        <View style={styles.planSectionHeader}>
                            <Ionicons name="bicycle-outline" size={20} color="#333" />
                            <Text style={styles.planSectionTitle}>关联行动 ({stats.completed}/{stats.total})</Text>
                            <View style={{ flexDirection: 'row' }}>
                                <TouchableOpacity
                                    onPress={handleLinkExistingAction}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    style={{ marginRight: 16 }}
                                >
                                    <Ionicons name="link-outline" size={20} color="#B0B0B0" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={handleCreateAction}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <Ionicons name="add" size={20} color="#007AFF" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Action List */}
                        {actions.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>暂无行动</Text>
                            </View>
                        ) : (
                            actions.map(item => (
                                <HabitItem
                                    key={item.id}
                                    habit={item}
                                    onCheckIn={handleHabitCheckIn}
                                    onPress={() => onOpenHabit && onOpenHabit(item)}
                                />
                            ))
                        )}

                    </View>
                </ScrollView>

                {/* Start Date Calendar Modal */}
                <CustomCalendarModal
                    visible={isEditingStartDate}
                    onClose={() => setIsEditingStartDate(false)}
                    onDateSelect={handleSaveStartDate}
                    selectedDate={localStartDate}
                    title="选择开始日期"
                />

                {/* End Date Calendar Modal */}
                <CustomCalendarModal
                    visible={isEditingEndDate}
                    onClose={() => setIsEditingEndDate(false)}
                    onDateSelect={handleSaveEndDate}
                    selectedDate={localEndDate}
                    title="选择结束日期"
                />

                {/* Context Picker for Goal/Stage Parent Selection */}
                <ContextPicker
                    visible={showContextPicker}
                    onClose={() => setShowContextPicker(false)}
                    onSelect={async (ctx) => {
                        if (ctx) {
                            const newGoalId = ctx.type === 'vision' ? ctx.id : ctx.rootId;
                            const newStageId = ctx.type === 'stage' ? ctx.id : null;

                            if (newGoalId !== project.parent_id || newStageId !== project.stage_id) {
                                await updateProjectStage(project.id, newGoalId, newStageId);
                                project.parent_id = newGoalId;
                                project.stage_id = newStageId;
                                loadDeepData();
                                onUpdate && onUpdate();
                            }
                        } else {
                            if (project.parent_id || project.stage_id) {
                                await updateProjectStage(project.id, null, null);
                                project.parent_id = null;
                                project.stage_id = null;
                                loadDeepData();
                                onUpdate && onUpdate();
                            }
                        }
                    }}
                    mode="context"
                    targetType="project"
                    selectedId={project.stage_id || project.parent_id}
                />

                {/* Link Action Picker */}
                <ContextPicker
                    visible={isLinkActionModalVisible}
                    onClose={() => setIsLinkActionModalVisible(false)}
                    onSelect={(ctx) => {
                        if (ctx && ctx.type === 'action') {
                            handleLinkAction(ctx.id);
                        }
                    }}
                    mode="context"
                    targetType="link_action"
                    selectedId={null}
                    onAddNew={() => {
                        setIsLinkActionModalVisible(false);
                        setTimeout(() => {
                            onOpenHabit && onOpenHabit(null, project);
                        }, 350);
                    }}
                />

                <ColorLabelPicker
                    visible={showColorPicker}
                    onClose={() => setShowColorPicker(false)}
                    currentColorType={localColorType}
                    planId={project.id}
                    onSelect={(newType) => {
                        setLocalColorType(newType);
                        onUpdate && onUpdate();
                    }}
                />
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', justifyContent: 'flex-end' },
    container: { backgroundColor: '#F4F5F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    // headerTitle: {fontSize: 17, fontWeight: '600', color: '#1C1C1E' }, // Removed as per new header design
    content: { flex: 1, paddingHorizontal: 20 }, // Increased padding for cleaner look

    // Premium Card - 统一与主页面卡片样式
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F0F0F0'
    },

    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, opacity: 0.8 },
    breadcrumbText: { fontSize: 13, color: '#666', marginLeft: 6, fontWeight: '500', letterSpacing: 0.2 },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    projectTitle: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 10, letterSpacing: -0.5 },

    statusPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
    statusText: { fontSize: 12, fontWeight: '700' },

    thoughtsContainer: { backgroundColor: '#FFF9F0', borderRadius: 12, padding: 14 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, color: '#DC863B', fontWeight: '700' },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24 },

    // Date Section
    dateSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    iconBox: { width: 36, height: 36, backgroundColor: '#F2F2F7', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    dateTextMain: { fontSize: 15, color: '#333', fontWeight: '600' }, // Standard font
    timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
    timeBadgeText: { fontSize: 12, fontWeight: '700' },

    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 16 },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600' },
    percentText: { fontSize: 18, color: '#333', fontWeight: '700' },
    progressBarBg: { height: 10, backgroundColor: '#F2F2F7', borderRadius: 5, overflow: 'hidden', marginTop: 4, marginBottom: 8 },
    progressBarFill: { height: '100%', borderRadius: 5 },
    progressDetailText: { fontSize: 12, color: '#CCC', textAlign: 'right' },

    sectionHeader: { fontSize: 20, fontWeight: '700', color: '#1C1C1E' },
    countBadge: { marginLeft: 8, backgroundColor: '#F2F2F7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
    countText: { fontSize: 12, fontWeight: '700', color: '#999' },
    planSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    planSectionTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginLeft: 8 },

    emptyContainer: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { color: '#CCC', fontSize: 15, fontWeight: '500' },

    // Edit Modal Styles (项目编辑模态框样式)
    editModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    editModalContainer: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '90%',
    },
    editModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    editModalContent: {
        flex: 1,
        padding: 20,
    },
    editModalTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 16,
        paddingVertical: 10,
    },
    editModalDescription: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: '#4A4A4A',
        textAlignVertical: 'top',
    },
});

export default React.memo(ProjectDetailModal);
