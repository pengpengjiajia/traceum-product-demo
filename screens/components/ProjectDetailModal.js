import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Dimensions, ActionSheetIOS, Platform, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getTasksByProject, setTaskStatus, postponeTask, deleteTask, updateTask, updateProjectStatus, getAllGoals, updateProjectStage, getHabitsByProject, checkInHabit, getPlanById, getStageById, updatePlanDetails, checkIsHabitDoneToday, getHabitLogs, getUnlinkedHabits, updatePlanParent } from '../../database';
import HabitItem from './HabitItem';
import TaskItem from './TaskItem';
import CustomCalendarModal from './CustomCalendarModal';
import { calculateStreak } from '../../src/modules/Schedule/utils';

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
    onAddHabit
}) => {
    // State
    const [actions, setActions] = useState([]);
    const [goal, setGoal] = useState(null);
    const [stage, setStage] = useState(null);
    const [stats, setStats] = useState({ total: 0, completed: 0, percent: 0 });
    const [allGoals, setAllGoals] = useState([]);
    const [isExpanded, setIsExpanded] = useState(false); // For Thoughts

    // Project Editing State (项目编辑)
    const [isEditingProject, setIsEditingProject] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');

    // Date Editing State (日期编辑)
    const [isEditingStartDate, setIsEditingStartDate] = useState(false);
    const [isEditingEndDate, setIsEditingEndDate] = useState(false);
    // 本地日期状态 - 用于立即更新UI
    const [localStartDate, setLocalStartDate] = useState(null);
    const [localEndDate, setLocalEndDate] = useState(null);

    // 关联现有行动状态
    const [isLinkActionModalVisible, setIsLinkActionModalVisible] = useState(false);
    const [unlinkedActions, setUnlinkedActions] = useState([]);

    useEffect(() => {
        if (project && visible) {
            loadDeepData();
            loadAllGoalsForSelection();
            // 初始化本地日期状态
            setLocalStartDate(project.start_date);
            setLocalEndDate(project.end_date);
        }
    }, [project, visible]);

    const loadAllGoalsForSelection = async () => {
        const goalsData = await getAllGoals();
        setAllGoals(goalsData);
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

        // 2. Fetch Actions
        const [tasksData, habitsData] = await Promise.all([
            getTasksByProject(project.id),
            getHabitsByProject(project.id)
        ]);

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

        const taggedTasks = tasksData.map(t => ({
            ...t, type: 'task', isCheckedToday: t.status === 'done' || t.status === 'overachieved'
        }));

        const allActions = [...taggedHabits, ...taggedTasks];
        setActions(allActions);

        // 3. Stats
        const total = allActions.length;
        const completed = allActions.filter(a => a.isCheckedToday).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        setStats({ total, completed, percent });
    };

    const handleGoalSelect = () => {
        if (Platform.OS === 'ios') {
            const options = ['无关联 (个人项目)', ...allGoals.map(g => g.title), '取消'];
            const cancelIndex = options.length - 1;
            ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: cancelIndex, title: '归属长期目标' },
                async (idx) => {
                    if (idx === cancelIndex) return;
                    let newGoalId = idx > 0 ? allGoals[idx - 1].id : null;
                    if (newGoalId !== project.parent_id) {
                        await updateProjectStage(project.id, newGoalId, null);
                        project.parent_id = newGoalId;
                        loadDeepData();
                        onUpdate && onUpdate();
                    }
                }
            );
        }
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
                    options: ['取消', '更改状态', '删除项目'],
                    destructiveButtonIndex: 2,
                    cancelButtonIndex: 0,
                    title: '项目设置'
                },
                async (idx) => {
                    if (idx === 1) handleStatusSelect();
                    else if (idx === 2) handleDeleteProject();
                }
            );
        }
    };

    const handleDeleteProject = () => {
        Alert.alert('删除项目', '确定删除该项目及其所有关联数据吗？此操作无法撤销。', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    Alert.alert('提示', '删除功能暂未开放 (防止误删)');
                }
            }
        ]);
    };

    // 保存项目编辑
    const handleSaveProject = async () => {
        if (!project) return;
        try {
            console.log('[handleSaveProject] Saving:', project.id, editTitle, editContent);
            await updatePlanDetails(project.id, editTitle, editContent, project.start_date, project.end_date);
            console.log('[handleSaveProject] Success');
            setIsEditingProject(false);
            onUpdate && onUpdate(); // 刷新父组件数据
        } catch (error) {
            console.error('[handleSaveProject] Error:', error);
        }
    };

    // 保存开始日期
    const handleSaveStartDate = async (dateStr) => {
        if (!project) return;
        try {
            console.log('[handleSaveStartDate] Saving:', dateStr);
            // 立即更新本地状态
            setLocalStartDate(dateStr);
            setIsEditingStartDate(false);
            // 保存到数据库
            await updatePlanDetails(project.id, project.title, project.content, dateStr, localEndDate);
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleSaveStartDate] Error:', error);
        }
    };

    // 保存结束日期
    const handleSaveEndDate = async (dateStr) => {
        if (!project) return;
        try {
            console.log('[handleSaveEndDate] Saving:', dateStr);
            // 立即更新本地状态
            setLocalEndDate(dateStr);
            setIsEditingEndDate(false);
            // 保存到数据库
            await updatePlanDetails(project.id, project.title, project.content, localStartDate, dateStr);
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleSaveEndDate] Error:', error);
        }
    };

    // 添加行动（新建或关联现有）
    const handleAddAction = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['取消', '新建行动', '关联现有行动'],
                    cancelButtonIndex: 0,
                    title: '添加行动'
                },
                async (idx) => {
                    if (idx === 1) {
                        // 新建行动
                        onAddHabit && onAddHabit(project.id);
                    } else if (idx === 2) {
                        // 关联现有行动
                        const unlinked = await getUnlinkedHabits();
                        if (unlinked.length === 0) {
                            Alert.alert('提示', '暂无未关联的行动可供选择');
                            return;
                        }
                        setUnlinkedActions(unlinked);
                        setIsLinkActionModalVisible(true);
                    }
                }
            );
        } else {
            // Android: 直接弹窗选择
            Alert.alert('添加行动', '请选择操作', [
                { text: '取消', style: 'cancel' },
                { text: '新建行动', onPress: () => onAddHabit && onAddHabit(project.id) },
                {
                    text: '关联现有行动',
                    onPress: async () => {
                        const unlinked = await getUnlinkedHabits();
                        if (unlinked.length === 0) {
                            Alert.alert('提示', '暂无未关联的行动可供选择');
                            return;
                        }
                        setUnlinkedActions(unlinked);
                        setIsLinkActionModalVisible(true);
                    }
                }
            ]);
        }
    };

    // 关联选中的行动到当前项目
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

    let remainingBadge = null;
    if (project.end_date) {
        const diff = Math.ceil((new Date(project.end_date) - new Date().setHours(0, 0, 0, 0)) / 86400000);
        if (diff < 0) remainingBadge = { text: '已逾期', bg: '#FFEBEE', color: '#D32F2F' };
        else if (diff === 0) remainingBadge = { text: '今天截止', bg: '#FFF3E0', color: '#F57C00' };
        else remainingBadge = { text: `剩 ${diff} 天`, bg: '#E3F2FD', color: '#007AFF' };
    }

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Minimalist Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="chevron-down" size={28} color="#C7C7CC" />
                        </TouchableOpacity>
                        {/* More Options */}
                        <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                            <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content}>

                        {/* Premium Card: Info Block */}
                        <View style={styles.card}>
                            {/* Breadcrumbs (Always Visible for Goal Linking) */}
                            <TouchableOpacity onPress={handleGoalSelect} style={styles.breadcrumbRow}>
                                <Ionicons name="flag-outline" size={13} color={(goal || stage) ? "#999" : "#007AFF"} />
                                <Text style={[styles.breadcrumbText, !(goal || stage) && { color: '#007AFF' }]} numberOfLines={1}>
                                    {(goal || stage) ? (
                                        <>
                                            {goal ? goal.title : '未命名目标'}
                                            {stage ? ` / ${stage.title}` : ''}
                                        </>
                                    ) : '关联长期目标 (独立项目)'}
                                </Text>
                                <Ionicons name="chevron-forward" size={12} color="#CCC" />
                            </TouchableOpacity>

                            {/* Title & Status */}
                            <View style={styles.titleRow}>
                                <Text style={styles.projectTitle}>{project.title}</Text>
                                {/* Only show status if NOT in_progress */}
                                {project.status !== 'in_progress' && (
                                    <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
                                        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                                    </View>
                                )}
                            </View>

                            {/* Collapsible Thoughts - 点击打开编辑 */}
                            <TouchableOpacity
                                onPress={() => {
                                    console.log('[ProjectDetailModal] Thoughts clicked, opening edit modal');
                                    setEditTitle(project.title);
                                    setEditContent(project.content || '');
                                    setIsEditingProject(true);
                                }}
                                style={styles.thoughtsContainer}
                            >
                                <View style={styles.thoughtsHeader}>
                                    <Ionicons name="sparkles" size={14} color="#FF9500" style={{ marginRight: 6 }} />
                                    <Text style={styles.thoughtsTitle}>思考与规划</Text>
                                    <Ionicons name="create-outline" size={14} color="#FFCC80" style={{ marginLeft: 'auto' }} />
                                </View>
                                <Text style={styles.thoughtsContent} numberOfLines={2}>
                                    {project.content || '点击编辑项目详情...'}
                                </Text>
                            </TouchableOpacity>

                            {/* Date Row (Redesigned - 可点击修改) */}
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

                            {/* Progress Ring / Bar */}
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
                        </View>

                        {/* Associated Actions */}
                        <View style={styles.sectionContainer}>
                            <View style={styles.planSectionHeader}>
                                <Ionicons name="bicycle-outline" size={20} color="#333" />
                                <Text style={styles.planSectionTitle}>关联行动 ({stats.completed}/{stats.total})</Text>
                                <TouchableOpacity onPress={handleAddAction} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                    <Ionicons name="add" size={20} color="#B0B0B0" />
                                </TouchableOpacity>
                            </View>

                            {/* Action List */}
                            {actions.length === 0 ? (
                                <View style={styles.emptyContainer}>
                                    <Text style={styles.emptyText}>暂无行动</Text>
                                </View>
                            ) : (
                                actions.map(item => {
                                    const isDone = item.isCheckedToday;
                                    const Component = item.type === 'habit' ? HabitItem : TaskItem;
                                    return (
                                        <Component
                                            key={item.id}
                                            habit={item} // HabitItem prop
                                            task={item}   // TaskItem prop
                                            onCheckIn={handleHabitCheckIn} // HabitItem prop
                                            isChecked={isDone} // TaskItem prop
                                            onToggle={() => handleTaskAction(item)} // TaskItem prop
                                            onPress={() => {
                                                // 根据类型调用不同的回调
                                                if (item.type === 'habit') {
                                                    onOpenHabit && onOpenHabit(item);
                                                } else {
                                                    onOpenPlan && onOpenPlan(item);
                                                }
                                            }}
                                        />
                                    );
                                })
                            )}
                        </View>
                        <View style={{ height: 100 }} />
                    </ScrollView>
                </View>
            </View>

            {/* Project Detail Editing Modal - 项目编辑模态框 (嵌套在主 Modal 内) */}
            <Modal visible={isEditingProject} transparent={true} animationType="slide">
                <View style={styles.editModalOverlay}>
                    <View style={styles.editModalContainer}>
                        {/* Header */}
                        <View style={styles.editModalHeader}>
                            <TouchableOpacity onPress={() => setIsEditingProject(false)}>
                                <Text style={{ fontSize: 16, color: '#666' }}>取消</Text>
                            </TouchableOpacity>
                            <Text style={{ fontSize: 16, fontWeight: '600' }}>编辑项目</Text>
                            <TouchableOpacity onPress={handleSaveProject}>
                                <Text style={{ fontSize: 16, fontWeight: '600', color: '#007AFF' }}>保存</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Content */}
                        <View style={styles.editModalContent}>
                            {/* Title Input */}
                            <TextInput
                                style={styles.editModalTitle}
                                placeholder="项目标题"
                                placeholderTextColor="#C7C7CC"
                                value={editTitle}
                                onChangeText={setEditTitle}
                            />

                            {/* Description Input */}
                            <TextInput
                                style={styles.editModalDescription}
                                placeholder="项目描述与思考..."
                                placeholderTextColor="#C7C7CC"
                                value={editContent}
                                onChangeText={setEditContent}
                                multiline
                                textAlignVertical="top"
                            />
                        </View>
                    </View>
                </View>
            </Modal>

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

            {/* Link Action Modal - 关联现有行动选择弹窗 */}
            <Modal visible={isLinkActionModalVisible} transparent={true} animationType="fade">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 16, maxHeight: '70%' }}>
                        {/* Header */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }}>
                            <Text style={{ fontSize: 17, fontWeight: '600' }}>选择要关联的行动</Text>
                            <TouchableOpacity onPress={() => setIsLinkActionModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#999" />
                            </TouchableOpacity>
                        </View>

                        {/* Action List */}
                        <ScrollView style={{ padding: 16 }}>
                            {unlinkedActions.map(action => (
                                <TouchableOpacity
                                    key={action.id}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        padding: 14,
                                        backgroundColor: '#F9F9F9',
                                        borderRadius: 12,
                                        marginBottom: 10
                                    }}
                                    onPress={() => handleLinkAction(action.id)}
                                >
                                    <Ionicons name="bicycle-outline" size={20} color="#007AFF" />
                                    <Text style={{ fontSize: 15, marginLeft: 10, flex: 1 }}>{action.title}</Text>
                                    <Ionicons name="add-circle-outline" size={22} color="#34C759" />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { backgroundColor: '#F9F9F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    // headerTitle: {fontSize: 17, fontWeight: '600', color: '#1C1C1E' }, // Removed as per new header design
    content: { flex: 1, paddingHorizontal: 20 }, // Increased padding for cleaner look

    // Premium Card - 统一与主页面卡片样式
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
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

    thoughtsContainer: { marginBottom: 24, backgroundColor: '#FFF9F0', borderRadius: 16, padding: 16 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, color: '#DC863B', fontWeight: '700' },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24 },

    // Date Section
    dateSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    iconBox: { width: 36, height: 36, backgroundColor: '#F2F2F7', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    dateTextMain: { fontSize: 15, color: '#333', fontWeight: '600', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }, // Monospace for dates alignment
    timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
    timeBadgeText: { fontSize: 12, fontWeight: '700' },

    divider: { height: 1, backgroundColor: '#F5F5F5', marginVertical: 24 },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600' },
    percentText: { fontSize: 18, color: '#333', fontWeight: '700' },
    progressBarBg: { height: 10, backgroundColor: '#F2F2F7', borderRadius: 5, overflow: 'hidden', marginTop: 4, marginBottom: 8 },
    progressBarFill: { height: '100%', borderRadius: 5 },
    progressDetailText: { fontSize: 12, color: '#CCC', textAlign: 'right' },

    sectionHeader: { fontSize: 20, fontWeight: '700', color: '#1C1C1E' },
    countBadge: { marginLeft: 8, backgroundColor: '#F2F2F7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
    countText: { fontSize: 12, fontWeight: '700', color: '#999' },
    sectionContainer: { marginTop: 10, paddingBottom: 40 },
    planSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    planSectionTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginLeft: 8 },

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

export default ProjectDetailModal;
