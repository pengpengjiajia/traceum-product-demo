import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, TextInput, Platform, ActionSheetIOS } from 'react-native';


import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllGoals, updateProjectStage, getOrCreateGoalBoard, getRootThought } from '@shared/database';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import ContextPicker from '@shared/components/shared/ContextPicker';
import HabitItem from '@shared/components/shared/HabitItem';
import { getSoulAttribute } from '@shared/theme/constants';
// CollapsibleTextEditor 已被统一想法模板替代
// CalendarHeatmap removed — heatmap replaced by goal-scoped energy arc
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';

const { width } = Dimensions.get('window');

const PlanDetailModal = ({
    visible,
    onClose,
    plan,
    linkedHabits = [],
    linkedProjects = [],
    milestones = [],
    onUpdate,
    onDelete,
    onAddHabit,
    onAddProject,
    onCheckInHabit,
    onHabitPress,
    onAddMilestone,
    onEditMilestone,
    onToggleMilestone,
    onDeleteMilestone,
    isCreateMode = false,
    onCreate,
    onUpgradeHabit
}) => {
    // 导航 — 用于跳转到 BioDetailScreen
    const navigation = useNavigation();

    // Basic Plan State
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [colorType, setColorType] = useState('pure');

    // Edit & Calendar State
    const [isEditing, setIsEditing] = useState(false);
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [calendarTitle, setCalendarTitle] = useState('');
    const [targetDateField, setTargetDateField] = useState(null);

    // Quick Task State
    const [newTaskTitle, setNewTaskTitle] = useState('');

    // Goal Selection State
    const [goals, setGoals] = useState([]);
    const [currentGoal, setCurrentGoal] = useState(null);
    const [showContextPicker, setShowContextPicker] = useState(false);



    const [isHistoryVisible, setIsHistoryVisible] = useState(false);
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [localColorType, setLocalColorType] = useState(plan?.color_type || 'pure');
    const [rootThought, setRootThought] = useState(null);

    useEffect(() => {
        if (plan) {
            setTitle(plan.title);
            setContent(plan.content || '');
            setStartDate(plan.start_date || '');
            setEndDate(plan.end_date || '');
            setColorType(plan.color_type || 'pure');
            setLocalColorType(plan.color_type || 'pure');
            setIsEditing(isCreateMode);


            if (plan.type === 'project') {
                loadGoals();
            }
            // 加载根想法
            if (plan.root_thought_id) {
                getRootThought(plan.id).then(t => setRootThought(t));
            } else {
                setRootThought(null);
            }

        }
    }, [plan, visible]);



    const loadGoals = async () => {
        const allGoals = await getAllGoals();
        setGoals(allGoals);
        if (plan.parent_id) {
            const found = allGoals.find(g => g.id === plan.parent_id);
            setCurrentGoal(found);
        } else {
            setCurrentGoal(null);
        }
    };

    const handleQuickSave = () => {
        if (isCreateMode || !onUpdate) return;
        onUpdate(plan.id, title, content, startDate, endDate, colorType);
    };

    const handleGoalSelect = () => {
        setShowContextPicker(true);
    };

    // More Options Menu
    const handleMoreOptions = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['取消', '更改状态', '编辑项目', '删除项目'],
                    destructiveButtonIndex: 3,
                    cancelButtonIndex: 0,
                    title: '项目设置'
                },
                async (idx) => {
                    if (idx === 1) { /* To Implement Status Picker */ Alert.alert('提示', '状态更改功能待统一'); }
                    else if (idx === 2) setIsEditing(true);
                    else if (idx === 3) handleDelete();
                }
            );
        }
    };

    const handleDelete = () => {
        Alert.alert('删除项目', `确定要删除「${plan.title}」吗？\n这将同时删除所有关联的任务和行动。`, [
            { text: '取消', style: 'cancel' },
            { text: '确认删除', style: 'destructive', onPress: () => { onDelete && onDelete(plan.id); onClose(); } }
        ]);
    };

    const handleSave = () => {
        if (isCreateMode) {
            onCreate && onCreate(title, content, startDate, endDate, colorType);
        } else {
            onUpdate(plan.id, title, content, startDate, endDate, colorType);
            setIsEditing(false);
        }
    };

    const openCalendar = (field) => {
        setTargetDateField(field);
        setCalendarTitle(field === 'start' ? '选择开始日期' : '选择截止日期');
        setIsCalendarVisible(true);
    };
    const handleDateSelect = (dateStr) => {
        if (targetDateField === 'start') setStartDate(dateStr);
        else setEndDate(dateStr);
        setIsCalendarVisible(false);
    };


    if (!plan) return null;
    const isProject = plan.type === 'project';

    // Stats
    const milestoneList = milestones.filter(m => m.type !== 'checklist');
    const totalMilestones = milestoneList.length;
    const completedMilestones = milestoneList.filter(m => m.is_completed).length;
    const progressPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) / 100 * 100 : 0;

    const visibleHabits = linkedHabits.filter(h => h.status !== 'done');
    const archivedHabits = linkedHabits.filter(h => h.status === 'done');
    const activeHabits = visibleHabits.length;
    const checkedHabits = visibleHabits.filter(h => h.isCheckedToday).length;

    // Date Range String
    const startStr = startDate ? startDate.replace(/-/g, '.') : '';
    const endStr = endDate ? endDate.replace(/-/g, '.') : '';
    const dateRange = (startStr && endStr) ? `${startStr} - ${endStr}` : startStr || endStr || '设定周期';

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={styles.container}>
                {/* Header */}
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
                    <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                        <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}
                >


                    {/* Title */}
                    {isEditing ? (
                        <TextInput
                            style={{
                                fontSize: 24, fontWeight: '800', color: '#1C1C1E',
                                textAlign: 'center', letterSpacing: -0.3, lineHeight: 32,
                                marginBottom: 12, padding: 0,
                            }}
                            value={title} onChangeText={setTitle} autoFocus
                            onBlur={handleSave} onSubmitEditing={handleSave} returnKeyType="done"
                        />
                    ) : (
                        <Text style={{
                            fontSize: 24, fontWeight: '800', color: '#1C1C1E',
                            textAlign: 'center', letterSpacing: -0.3, lineHeight: 32,
                            marginBottom: 12,
                        }}>
                            {title}
                        </Text>
                    )}

                    {/* Breadcrumb (关联目标) */}
                    <TouchableOpacity
                        onPress={handleGoalSelect}
                        style={{
                            flexDirection: 'row', alignItems: 'center', alignSelf: 'center',
                            marginBottom: 16,
                        }}
                    >
                        <Ionicons name="flag-outline" size={13} color={currentGoal ? "#999" : "#007AFF"} />
                        <Text style={{ fontSize: 13, color: currentGoal ? '#999' : '#007AFF', marginLeft: 4 }} numberOfLines={1}>
                            {currentGoal ? currentGoal.title : '关联长期目标 (独立项目)'}
                        </Text>
                        <Ionicons name="chevron-forward" size={12} color="#CCC" style={{ marginLeft: 2 }} />
                    </TouchableOpacity>

                    {/* 🌱 根（来自哪条想法） */}
                    {rootThought && (
                        <TouchableOpacity
                            onPress={() => {
                                onClose && onClose();
                                setTimeout(() => {
                                    navigation.navigate('BioDetail', { bioItem: rootThought });
                                }, 350);
                            }}
                            style={{
                                flexDirection: 'row', alignItems: 'center', alignSelf: 'center',
                                marginBottom: 16, paddingHorizontal: 12, paddingVertical: 6,
                                backgroundColor: '#F0FFF0', borderRadius: 12,
                                borderWidth: 1, borderColor: 'rgba(76,175,80,0.15)',
                            }}
                        >
                            <Text style={{ fontSize: 13, marginRight: 4 }}>🌱</Text>
                            <Text style={{ fontSize: 13, color: '#4CAF50', fontWeight: '600' }}>根</Text>
                            <Text style={{ fontSize: 13, color: '#666', marginLeft: 4 }} numberOfLines={1}>
                                {rootThought.title || '未命名想法'}
                            </Text>
                            <Ionicons name="chevron-forward" size={12} color="#CCC" style={{ marginLeft: 6 }} />
                        </TouchableOpacity>
                    )}

                    {/* ════ 一卡到底：所有章节合并在一张连续卡片中 ════ */}
                    <View style={styles.card}>

                        {/* ── 章节 1: 思考与规划 ── */}
                        <TouchableOpacity
                            onPress={() => {
                                onClose && onClose();
                                setTimeout(() => {
                                    navigation.navigate('ThoughtPile', {
                                        pile: { id: plan.id, title: title, type: 'pile' },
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
                                {'点击进入目标想法空间 →'}
                            </Text>
                        </TouchableOpacity>

                        {/* ── 规划空间（进入父目标白板） ── */}
                        {plan.parent_id && (
                            <>
                                <View style={styles.divider} />
                                <TouchableOpacity
                                    onPress={async () => {
                                        const goalId = plan.parent_id;
                                        const goalTitle = currentGoal?.title || plan.title;
                                        const board = await getOrCreateGoalBoard(goalId, goalTitle);
                                        if (board) {
                                            onClose && onClose();
                                            setTimeout(() => {
                                                navigation.navigate({ name: 'Whiteboard', params: { board, goalId }, key: `wb_goal_${board.id}` });
                                            }, 350);
                                        }
                                    }}
                                    style={styles.thoughtsContainer}
                                >
                                    <View style={styles.thoughtsHeader}>
                                        <Ionicons name="map-outline" size={14} color="#6366F1" style={{ marginRight: 6 }} />
                                        <Text style={[styles.thoughtsTitle, { color: '#6366F1' }]}>规划空间</Text>
                                        <Ionicons name="chevron-forward" size={14} color="rgba(99,102,241,0.4)" style={{ marginLeft: 'auto' }} />
                                    </View>
                                    <Text style={[styles.thoughtsContent, { color: '#6366F1', opacity: 0.6 }]} numberOfLines={1}>
                                        查看目标全景：阶段·项目·行动 →
                                    </Text>
                                </TouchableOpacity>
                            </>
                        )}

                        <View style={styles.divider} />

                        {/* ── 章节 2: 计划周期 ── */}
                        <View style={styles.dateSection}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <TouchableOpacity style={styles.iconBox} onPress={() => isEditing && openCalendar('start')}>
                                    <Ionicons name="calendar-clear-outline" size={18} color="#555" />
                                </TouchableOpacity>
                                <View style={{ marginLeft: 10 }}>
                                    <Text style={{ fontSize: 11, color: '#999', marginBottom: 2 }}>计划周期</Text>
                                    <Text style={styles.dateTextMain}>{dateRange}</Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={() => isEditing && openCalendar('end')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="chevron-forward" size={16} color="#CCC" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.divider} />

                        {/* ── 章节 3: 当前进度 ── */}
                        <View style={styles.progressSection}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                <Text style={{ fontSize: 13, color: '#999' }}>当前进度</Text>
                                <Text style={{ fontSize: 18, fontWeight: '700', color: '#333' }}>{progressPercent}%</Text>
                            </View>
                            <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
                            </View>
                            <Text style={{ fontSize: 11, color: '#CCC', marginTop: 8, textAlign: 'right' }}>
                                {checkedHabits}/{activeHabits} 个行动已完成
                            </Text>
                        </View>

                        <View style={styles.divider} />

                        {/* ── 章节 4: 关联行动 ── */}
                        <View style={styles.planSectionHeader}>
                            <Ionicons name="bicycle-outline" size={20} color="#333" />
                            <Text style={styles.planSectionTitle}>关联行动 ({checkedHabits}/{activeHabits})</Text>
                            <TouchableOpacity onPress={() => onAddHabit(plan.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="add" size={20} color="#B0B0B0" />
                            </TouchableOpacity>
                        </View>

                        {visibleHabits.length === 0 && archivedHabits.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>暂无日常行动</Text>
                                <Text style={styles.emptySubText}>好的过程决定好的结果</Text>
                            </View>
                        ) : (
                            visibleHabits.map(habit => (
                                <HabitItem
                                    key={habit.id}
                                    habit={habit}
                                    onUpgrade={onUpgradeHabit}
                                    onCheckIn={onCheckInHabit}
                                    onPress={onHabitPress}
                                />
                            ))
                        )}

                        {/* History */}
                        {archivedHabits.length > 0 && (
                            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F2F2F7' }}>
                                <TouchableOpacity
                                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}
                                    onPress={() => setIsHistoryVisible(!isHistoryVisible)}
                                >
                                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#8E8E93' }}>
                                        已完结 ({archivedHabits.length})
                                    </Text>
                                    <Ionicons name={isHistoryVisible ? "chevron-up" : "chevron-down"} size={16} color="#C7C7CC" />
                                </TouchableOpacity>
                                {isHistoryVisible && archivedHabits.map(h => (
                                    <TouchableOpacity
                                        key={h.id}
                                        style={[styles.habitCard, { backgroundColor: '#F2F2F7', opacity: 0.8 }]}
                                        onPress={() => onHabitPress && onHabitPress(h)}
                                    >
                                        <Ionicons name="checkmark-circle" size={24} color="#8E8E93" style={{ marginRight: 12 }} />
                                        <Text style={[styles.habitTitle, { color: '#666', textDecorationLine: 'line-through' }]}>
                                            {h.title}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}


                    </View>

                </ScrollView>

                {/* 统一想法模板编辑弹窗 */}
                {/* 内嵌编辑 Modal 已移除 — 现在直接导航到 BioDetailScreen */}

                {/* Calendar Modal */}
                <CustomCalendarModal
                    visible={isCalendarVisible}
                    onClose={() => setIsCalendarVisible(false)}
                    onDateSelect={handleDateSelect}
                    selectedDate={targetDateField === 'start' ? startDate : endDate}
                    title={calendarTitle}
                />

                {/* Context Picker for Goal/Stage Parent Selection */}
                <ContextPicker
                    visible={showContextPicker}
                    onClose={() => setShowContextPicker(false)}
                    onSelect={async (ctx) => {
                        if (ctx) {
                            const newGoalId = ctx.type === 'vision' ? ctx.id : ctx.rootId;
                            const newStageId = ctx.type === 'stage' ? ctx.id : null;

                            if (newGoalId !== plan.parent_id || newStageId !== plan.stage_id) {
                                await updateProjectStage(plan.id, newGoalId, newStageId);
                                // Set currentGoal just to update the UI text locally
                                setCurrentGoal({ title: ctx.title, id: ctx.id });
                                onUpdate && onUpdate(plan.id, title, content, startDate, endDate, colorType);
                            }
                        } else {
                            // "无关联"
                            if (plan.parent_id || plan.stage_id) {
                                await updateProjectStage(plan.id, null, null);
                                setCurrentGoal(null);
                                onUpdate && onUpdate(plan.id, title, content, startDate, endDate, colorType);
                            }
                        }
                    }}
                    mode="context"
                    targetType="project"
                    selectedId={plan.stage_id || plan.parent_id}
                />
                <ColorLabelPicker
                    visible={showColorPicker}
                    onClose={() => setShowColorPicker(false)}
                    currentColorType={localColorType}
                    planId={plan.id}
                    onSelect={(newType) => {
                        setLocalColorType(newType);
                        setColorType(newType);
                        onUpdate && onUpdate(plan.id, title, content, startDate, endDate, newType);
                    }}
                />
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    container: { backgroundColor: '#F4F5F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

    // Premium Card
    card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 20, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },

    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, opacity: 0.8 },
    breadcrumbText: { fontSize: 13, color: '#666', marginLeft: 6, fontWeight: '500', letterSpacing: 0.2 },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    projectTitle: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 10, letterSpacing: -0.5 },
    inputTitle: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', flex: 1, borderBottomWidth: 1, borderBottomColor: '#CCC' },

    // Thoughts Section (inside card)
    thoughtsContainer: { backgroundColor: '#FFF9F0', borderRadius: 12, padding: 14 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, fontWeight: '700', color: '#D97706' },
    thoughtsContent: { fontSize: 15, color: '#5D4037', lineHeight: 24, fontWeight: '400' },

    // Date Section
    dateSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    iconBox: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F5F5F7', alignItems: 'center', justifyContent: 'center' },
    dateTextMain: { fontSize: 16, fontWeight: '600', color: '#1C1C1E', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', letterSpacing: -0.5 },

    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 16 },

    // Progress Section
    progressSection: {},
    progressBarBg: { height: 8, backgroundColor: '#F2F2F7', borderRadius: 4, overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#333', borderRadius: 4 },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600', marginBottom: 8 },
    planSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    planSectionTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginLeft: 8 },

    habitCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 16, padding: 12, marginBottom: 10 },
    habitTitle: { fontSize: 16, fontWeight: '600', color: '#1C1C1E' },

    emptyState: { alignItems: 'center', padding: 20 },
    emptyText: { fontSize: 15, fontWeight: '600', color: '#999', marginBottom: 4 },
    emptySubText: { fontSize: 13, color: '#C7C7CC' },
});

export default React.memo(PlanDetailModal);
