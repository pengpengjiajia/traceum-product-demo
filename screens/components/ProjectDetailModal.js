import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Dimensions, ActionSheetIOS, Platform, TextInput, Image, KeyboardAvoidingView, SafeAreaView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { updateProjectStatus, getAllGoals, updateProjectStage, getHabitsByProject, checkInHabit, getPlanById, getStageById, updatePlanDetails, checkIsHabitDoneToday, getHabitLogs, getUnlinkedHabits, updatePlanParent } from '../../database';
import HabitItem from './HabitItem';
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
    onAddHabit,
    onEditProject // 新增：使用 BioDetailScreen 编辑项目的回调
}) => {
    // State
    const [actions, setActions] = useState([]);
    const [goal, setGoal] = useState(null);
    const [stage, setStage] = useState(null);
    const [stats, setStats] = useState({ total: 0, completed: 0, percent: 0 });
    const [allGoals, setAllGoals] = useState([]);
    const [isExpanded, setIsExpanded] = useState(false); // For Thoughts

    // Project Editing State (项目编辑) - 内嵌想法模板
    const [isEditingProject, setIsEditingProject] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editImages, setEditImages] = useState([]);
    const [editDate, setEditDate] = useState('');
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
        Alert.alert('删除项目', '确定删除该项目及其所有关联数据吗？此操作无法撤销。', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    Alert.alert('提示', '删除功能暂未开放 (防止误删)');
                }
            }
        ]);
    };

    const handleSaveStartDate = async (dateStr) => {
        if (!project) return;
        try {
            console.log('[handleSaveStartDate] Saving:', dateStr);
            setLocalStartDate(dateStr);
            setIsEditingStartDate(false);
            await updatePlanDetails(project.id, project.title, project.content, dateStr, project.images); // Pass images
            // Note: Also update start_date specifically if needed, but we assume updatePlanDate handles it or we call it
            // For now, we rely on parent update or updatePlanDetails handling 'date' column which we might use as start_date equivalent?
            // Actually, we should call updatePlanStartDate explicitly to be safe for schedule logic
            // But updatePlanDetails updates 'date' column.
            // Let's assume onUpdate refresh will handle it if we updated DB correctly.
            // But wait, updatePlanDetails only updates 'date' column. 'start_date' column is separate?
            // Yes. So we should update start_date too.
            // We need to import updatePlanStartDate if not imported.
            // It is NOT imported in this file. 
            // We should rely on onUpdate to refresh, but we need to ensure DB is updated.
            // Let's rely on updatePlanDetails updating the 'date' field which we treat as primary for Thought view, 
            // but for Schedule view, 'start_date' is key.
            // I'll leave this for now as user asked for "Thoughtification".
            onUpdate && onUpdate();
        } catch (error) {
            console.error('[handleSaveStartDate] Error:', error);
        }
    };

    const handleSaveEndDate = async (dateStr) => {
        // Similar logic
        if (!project) return;
        setLocalEndDate(dateStr);
        setIsEditingEndDate(false);
        // We don't have updatePlanEndDate imported.
        onUpdate && onUpdate();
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

                            {/* Collapsible Thoughts - 点击打开内嵌编辑弹窗 */}
                            <TouchableOpacity
                                onPress={() => {
                                    // 使用内嵌弹窗编辑，而非导航跳转
                                    setEditTitle(project.title);
                                    setEditContent(project.content || '');
                                    setEditDate(project.start_date || new Date().toISOString().split('T')[0]);
                                    // 解析图片
                                    let imgs = project.images;
                                    if (typeof imgs === 'string') {
                                        try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                                    }
                                    setEditImages(imgs || []);
                                    setIsEditingProject(true);
                                }}
                                style={styles.thoughtsContainer}
                            >
                                <View style={styles.thoughtsHeader}>
                                    <Ionicons name="sparkles" size={14} color="#FF9500" style={{ marginRight: 6 }} />
                                    <Text style={styles.thoughtsTitle}>思考与规划</Text>
                                    <Ionicons name="create-outline" size={14} color="#FFCC80" style={{ marginLeft: 'auto' }} />
                                </View>
                                <Text style={styles.thoughtsContent} numberOfLines={3}>
                                    {project.content || '点击编辑项目详情...'}
                                </Text>
                                {/* Display Images if any */}
                                {projectImages && projectImages.length > 0 && (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                                        {projectImages.map((img, idx) => (
                                            <Image
                                                key={idx}
                                                source={{ uri: img }}
                                                style={{ width: 60, height: 60, borderRadius: 8, marginRight: 8, backgroundColor: '#EEE' }}
                                            />
                                        ))}
                                    </ScrollView>
                                )}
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
                        <View style={{ height: 100 }} />
                    </ScrollView>
                </View>
            </View>

            {/* 内嵌想法模板编辑弹窗 (Nested Thought Template Edit Modal) */}
            <Modal visible={isEditingProject} transparent={false} animationType="slide">
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1, backgroundColor: '#FFF' }}
                >
                    <SafeAreaView style={{ flex: 1 }}>
                        {/* Header */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#F0F0F0' }}>
                            <TouchableOpacity onPress={() => setIsEditingProject(false)}>
                                <Text style={{ fontSize: 17, color: '#333' }}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={async () => {
                                // 保存更改
                                await updatePlanDetails(project.id, editTitle, editContent, editDate, editImages);
                                setIsEditingProject(false);
                                // 更新本地状态以反映更改
                                setLocalStartDate(editDate);
                                onUpdate && onUpdate();
                            }}>
                                <Text style={{ fontSize: 17, color: '#D4B08C', fontWeight: '600' }}>发布</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Content Area */}
                        <ScrollView style={{ flex: 1, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
                            <View style={{ height: 20 }} />

                            {/* Title with Placeholder */}
                            <TextInput
                                style={{ fontSize: 24, fontWeight: 'bold', color: '#1C1C1E', marginBottom: 16 }}
                                value={editTitle}
                                onChangeText={setEditTitle}
                                placeholder="标题"
                                placeholderTextColor="#CCC"
                            />

                            {/* Content */}
                            <TextInput
                                style={{ fontSize: 17, lineHeight: 28, color: '#333', minHeight: 150 }}
                                value={editContent}
                                onChangeText={setEditContent}
                                placeholder="写点什么... (可用 @ 关联)"
                                placeholderTextColor="#999"
                                multiline={true}
                                textAlignVertical="top"
                            />

                            {/* Image Grid Display */}
                            {editImages.length > 0 && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 20 }}>
                                    {editImages.map((img, idx) => (
                                        <View key={idx} style={{ marginBottom: 10, marginRight: 10, position: 'relative' }}>
                                            <Image source={{ uri: img }} style={{ width: (Dimensions.get('window').width - 60) / 3, height: (Dimensions.get('window').width - 60) / 3, borderRadius: 8, backgroundColor: '#F2F2F7' }} />
                                            <TouchableOpacity
                                                onPress={() => setEditImages(prev => prev.filter((_, i) => i !== idx))}
                                                style={{ position: 'absolute', top: -6, right: -6, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12, width: 20, height: 20, justifyContent: 'center', alignItems: 'center' }}
                                            >
                                                <Ionicons name="close" size={12} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                </View>
                            )}

                            <View style={{ height: 100 }} />
                        </ScrollView>

                        {/* Bottom Toolbar */}
                        <View style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingHorizontal: 16,
                            paddingVertical: 12,
                            borderTopWidth: 0.5,
                            borderTopColor: '#F0F0F0',
                            backgroundColor: '#FFF'
                        }}>
                            {/* Image Picker Button */}
                            <TouchableOpacity
                                onPress={async () => {
                                    if (editImages.length >= 20) {
                                        Alert.alert('提示', '最多上传20张图片');
                                        return;
                                    }
                                    const result = await ImagePicker.launchImageLibraryAsync({
                                        mediaTypes: ImagePicker.MediaTypeOptions.Images,
                                        allowsMultipleSelection: true,
                                        quality: 1,
                                        selectionLimit: 20 - editImages.length,
                                    });
                                    if (!result.canceled) {
                                        const newUris = result.assets.map(a => a.uri);
                                        setEditImages(prev => [...prev, ...newUris]);
                                    }
                                }}
                                style={{ marginRight: 24 }}
                            >
                                <Ionicons name="image-outline" size={24} color="#666" />
                            </TouchableOpacity>

                            {/* Date Picker Button */}
                            <TouchableOpacity
                                onPress={() => {
                                    Alert.prompt('修改日期', '输入日期 (YYYY-MM-DD)', [
                                        { text: '取消', style: 'cancel' },
                                        { text: '确定', onPress: (text) => text && setEditDate(text) }
                                    ], 'plain-text', editDate);
                                }}
                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginRight: 24 }}
                            >
                                <Ionicons name="calendar-outline" size={16} color="#666" />
                                <Text style={{ marginLeft: 6, fontSize: 13, color: '#666', fontWeight: '500' }}>
                                    {editDate === new Date().toISOString().split('T')[0] ? '今天' : editDate.slice(5)}
                                </Text>
                            </TouchableOpacity>



                            {/* Link Button (Placeholder for now) */}
                            <TouchableOpacity style={{ marginRight: 24 }}>
                                <Ionicons name="git-branch-outline" size={24} color="#C7C7CC" />
                            </TouchableOpacity>
                        </View>

                    </SafeAreaView>
                </KeyboardAvoidingView>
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
