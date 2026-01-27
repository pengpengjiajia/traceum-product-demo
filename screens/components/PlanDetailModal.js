import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { addGoalMilestone, getAllGoals, updateProjectStage } from '../../database';
import { ActionSheetIOS, Platform } from 'react-native';
import CustomCalendarModal from './CustomCalendarModal';
import TaskItem from './TaskItem';
import HabitItem from './HabitItem';
import { getSoulAttribute } from '../constants';
import CollapsibleTextEditor from './CollapsibleTextEditor';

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
    onHabitPress, // New callback for opening habit detail
    onAddMilestone,
    onEditMilestone, // New callback for editing milestone
    onToggleMilestone,
    onDeleteMilestone,
    isCreateMode = false, // 新增：是否为创建模式
    onCreate, // 新增：创建回调
    onUpgradeHabit // New: Upgrade Habit Callback
}) => {
    // Basic Plan State
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [startDate, setStartDate] = useState('');

    // Removed isContentExpanded state
    const [endDate, setEndDate] = useState('');

    // Edit & Calendar State
    const [isEditing, setIsEditing] = useState(false);

    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [calendarTitle, setCalendarTitle] = useState('');
    const [targetDateField, setTargetDateField] = useState(null); // 'start' or 'end'

    // Quick Task State
    const [newTaskTitle, setNewTaskTitle] = useState('');

    // Goal Selection State
    const [goals, setGoals] = useState([]);
    const [currentGoal, setCurrentGoal] = useState(null);



    useEffect(() => {
        if (plan) {
            setTitle(plan.title);
            setContent(plan.content || '');
            setStartDate(plan.start_date || '');
            setEndDate(plan.end_date || '');

            // 如果是创建模式，默认进入编辑状态
            setIsEditing(isCreateMode);

            // Generate initial state for thinking section
            if (plan.content && plan.content.length > 0) {
                setIsThinkingExpanded(true);
            }


            // Load goals if it is a project
            if (plan.type === 'project') {
                loadGoals();
            }
        }
    }, [plan, visible]);

    // State for Collapsible Thinking Section
    const [isThinkingExpanded, setIsThinkingExpanded] = useState(false);
    const [isHistoryVisible, setIsHistoryVisible] = useState(false); // History Toggle

    // Auto-save debouncer
    useEffect(() => {
        const timer = setTimeout(() => {
            if (plan && content !== plan.content) {
                // Determine if we strictly need to save (avoid initial load trigger)
                // But simple approach: just save if changed
                onUpdate(plan.id, title, content, startDate, endDate);
            }
        }, 1500); // 1.5s debounce
        return () => clearTimeout(timer);
    }, [content, title, startDate, endDate]); // Trigger on any field change actually

    const handleQuickSave = () => {
        onUpdate(plan.id, title, content, startDate, endDate);
        // Alert.alert('已保存', '方案内容已更新'); // Remove alert for auto-save
    };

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

    const handleGoalSelect = () => {
        if (Platform.OS === 'ios') {
            const options = ['无关联 (个人项目)', ...goals.map(g => g.title), '取消'];
            const cancelIndex = options.length - 1;

            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options,
                    cancelButtonIndex: cancelIndex,
                    title: '选择所属长期目标'
                },
                async (buttonIndex) => {
                    if (buttonIndex === cancelIndex) return;

                    let newGoalId = null;
                    if (buttonIndex > 0) {
                        newGoalId = goals[buttonIndex - 1].id;
                    }

                    if (newGoalId !== plan.parent_id) {
                        await updateProjectStage(plan.id, newGoalId, null);

                        // Update local state
                        if (newGoalId) {
                            setCurrentGoal(goals[buttonIndex - 1]);
                        } else {
                            setCurrentGoal(null);
                        }

                        // Refresh parent
                        onUpdate && onUpdate(plan.id, title, content, startDate, endDate);
                    }
                }
            );
        } else {
            Alert.alert('提示', 'Android 端暂未适配长期目标选择器');
        }
    };

    // 快速添加任务（自动关联当前项目和愿景）
    const handleAddQuickTask = async () => {
        if (!newTaskTitle.trim() || !plan) return;

        // 获取 root vision id（如果项目有 parent_id，那就是愿景ID）
        const rootVisionId = plan.parent_id || null;

        await addGoalMilestone(
            plan.id,           // planId - 关联到当前项目
            newTaskTitle,      // title
            null,              // targetDate
            null,              // startDate
            null,              // endDate
            'checklist',       // type - 任务类型
            rootVisionId       // rootVisionId - 继承愿景上下文
        );

        setNewTaskTitle('');

        // 通知父组件刷新节点列表
        if (onAddMilestone) {
            // 触发刷新（如果父组件支持的话）
        }
    };

    if (!plan) return null;

    const isProject = plan.type === 'project';

    // --- Statistics ---
    // SEGMENT DATA: Separate Quick Tasks (checklists) from Major Milestones
    const taskList = milestones.filter(m => m.type === 'checklist' && !m.is_completed); // Only show pending tasks (or valid tasks)
    const milestoneList = milestones.filter(m => m.type !== 'checklist');

    const totalMilestones = milestoneList.length;
    const completedMilestones = milestoneList.filter(m => m.is_completed).length;
    const milestoneProgress = totalMilestones > 0 ? (completedMilestones / totalMilestones) : 0;
    const progressPercent = Math.round(milestoneProgress * 100);

    const visibleHabits = linkedHabits.filter(h => h.status !== 'done');
    const archivedHabits = linkedHabits.filter(h => h.status === 'done');
    const activeHabits = visibleHabits.length;
    const checkedHabits = visibleHabits.filter(h => h.isCheckedToday).length;

    // Countdown
    let countdownDisplay = { text: '', color: '#999', days: null };
    if (endDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(0, 0, 0, 0);

        if (!isNaN(end.getTime())) {
            const diffTime = end - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays < 0) countdownDisplay = { text: `已逾期 ${Math.abs(diffDays)} 天`, color: '#FF3B30', days: diffDays };
            else if (diffDays === 0) countdownDisplay = { text: '今天截止', color: '#FF9500', days: 0 };
            else countdownDisplay = { text: `剩余 ${diffDays} 天`, color: '#34C759', days: diffDays };
        }
    }

    const handleSave = () => {
        if (isCreateMode) {
            onCreate && onCreate(title, content, startDate, endDate);
        } else {
            onUpdate(plan.id, title, content, startDate, endDate);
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

    const handleDelete = () => {
        Alert.alert(
            '删除项目',
            `确定要删除「${plan.title}」吗？\n这将同时删除所有关联的任务和习惯。`,
            [
                { text: '取消', style: 'cancel' },
                { text: '确认删除', style: 'destructive', onPress: () => onDelete(plan.id) }
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* 1. Status Pod (Header) */}
                    <View style={styles.statusPod}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                            {isEditing ? (
                                <TextInput
                                    style={styles.titleInput}
                                    value={title}
                                    onChangeText={setTitle}
                                    autoFocus
                                />
                            ) : (
                                <Text style={styles.projectTitle}>{plan.title}</Text>
                            )}
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <TouchableOpacity
                                    onPress={() => isEditing ? handleSave() : setIsEditing(true)}
                                    style={[styles.closeBtn, isEditing && { backgroundColor: '#E3F2FD' }]}
                                >
                                    <Ionicons
                                        name={isEditing ? "checkmark" : "create-outline"}
                                        size={22}
                                        color={isEditing ? '#007AFF' : '#666'}
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                                    <Ionicons name="close" size={24} color="#333" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Context Chips (Goal Selector) */}
                        {isProject && (
                            <View style={{ flexDirection: 'row', marginTop: 4, paddingBottom: 4 }}>
                                <TouchableOpacity
                                    onPress={handleGoalSelect}
                                    style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: currentGoal ? '#FFF9C4' : '#F2F2F7', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                                >
                                    <Ionicons name="flag" size={12} color={currentGoal ? "#FBC02D" : "#999"} style={{ marginRight: 4 }} />
                                    <Text style={{ fontSize: 12, color: currentGoal ? "#F57F17" : "#999", fontWeight: '500' }}>
                                        {currentGoal ? currentGoal.title : "关联长期目标"}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={12} color={currentGoal ? "#FBC02D" : "#CCC"} style={{ marginLeft: 2 }} />
                                </TouchableOpacity>
                            </View>
                        )}



                        {/* 2. Plan Overview Card (Merged Content + Status) */}
                        <View style={styles.sectionContainer}>


                            {/* Plan Content */}
                            <View style={{ marginBottom: 20 }}>
                                <CollapsibleTextEditor
                                    value={content}
                                    onChangeText={setContent}
                                    onEndEditing={handleQuickSave}
                                    placeholder="在此记录具体的执行方案..."
                                    minHeight={40}
                                />
                            </View>

                            <View style={{ height: 1, backgroundColor: '#F0F0F0', marginBottom: 16 }} />

                            {/* Status Row */}
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                {/* Deadline */}
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                                        <Ionicons name="hourglass-outline" size={18} color={countdownDisplay.color} />
                                    </View>
                                    <View>
                                        <Text style={{ fontSize: 11, color: '#999', marginBottom: 2 }}>DEADLINE</Text>
                                        <Text style={{ fontSize: 15, fontWeight: '600', color: countdownDisplay.color }}>
                                            {countdownDisplay.text || '无截止日期'}
                                        </Text>
                                    </View>
                                </View>

                                {/* Progress */}
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ alignItems: 'flex-end', marginRight: 10 }}>
                                        <Text style={{ fontSize: 11, color: '#999', marginBottom: 2 }}>PROGRESS</Text>
                                        <Text style={{ fontSize: 18, fontWeight: '800', color: '#007AFF' }}>{progressPercent}%</Text>
                                    </View>
                                    <View style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }}>
                                        {/* Circular Progress Placeholder */}
                                        <View style={{ position: 'absolute', width: 40, height: 40, borderRadius: 20, borderWidth: 4, borderColor: '#E5E5EA' }} />
                                        <View style={{ position: 'absolute', width: 40, height: 40, borderRadius: 20, borderWidth: 4, borderColor: '#007AFF', borderLeftColor: 'transparent', borderBottomColor: 'transparent', transform: [{ rotate: '45deg' }] }} />
                                    </View>
                                </View>
                            </View>
                        </View>



                    </View>

                    {/* Content Area (Simplified: Always show Process) */}
                    <ScrollView style={styles.contentArea} contentContainerStyle={{ paddingBottom: 40 }}>
                        {/* Description & Date Editing - Only in Edit Mode */}
                        {isEditing && (
                            <View>
                                <TextInput
                                    style={styles.descInput}
                                    multiline
                                    value={content}
                                    onChangeText={setContent}
                                    placeholder="输入项目描述..."
                                />

                                {/* Date Pickers */}
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
                                    <TouchableOpacity style={styles.datePickerBtn} onPress={() => openCalendar('start')}>
                                        <Text style={styles.dateLabel}>开始日期</Text>
                                        <Text style={styles.dateValue}>{startDate || '未设置'}</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity style={styles.datePickerBtn} onPress={() => openCalendar('end')}>
                                        <Text style={styles.dateLabel}>截止日期</Text>
                                        <Text style={[styles.dateValue, { color: endDate ? '#333' : '#999' }]}>{endDate || '未设置'}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* 描述文本 (非编辑模式下显示) */}


                        {/* Habits Section */}
                        <View style={styles.sectionContainer}>
                            <View style={styles.sectionHeaderRow}>
                                <Text style={styles.sectionHeaderTitle}>关联行动 ({checkedHabits}/{activeHabits})</Text>
                                <TouchableOpacity onPress={() => onAddHabit(plan.id)}>
                                    <Ionicons name="add-circle" size={24} color="#007AFF" />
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

                            {/* History / Settled Habits */}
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
                                            <View style={{ flex: 1 }}>
                                                <Text style={[styles.habitTitle, { color: '#666', textDecorationLine: 'line-through' }]}>
                                                    {h.title}
                                                </Text>
                                                <Text style={{ fontSize: 11, color: '#8E8E93', marginTop: 2 }}>
                                                    {h.totalLogs ? `🏆 累计打卡 ${h.totalLogs} 次` : '已结算'}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>






                        {isEditing && (
                            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                                <Text style={styles.deleteBtnText}>删除项目</Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>

                    {/* Calendar Modal */}
                    <CustomCalendarModal
                        visible={isCalendarVisible}
                        onClose={() => setIsCalendarVisible(false)}
                        onDateSelect={handleDateSelect}
                        selectedDate={targetDateField === 'start' ? startDate : endDate}
                        title={calendarTitle}
                    />
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#F2F2F7',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '90%',
        paddingTop: 12, // Reduced from 16
    },
    // Status Pod
    statusPod: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginHorizontal: 16,
        padding: 16, // Reduced from 20
        marginBottom: 12, // Reduced from 16
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 }, // Reduced depth
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    projectTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1C1C1E',
        maxWidth: '85%',
        lineHeight: 28,
    },
    titleInput: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1C1C1E',
        borderBottomWidth: 1,
        borderBottomColor: '#007AFF',
        minWidth: 200,
    },
    closeBtn: {
        padding: 4,
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
    },
    statusLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#8E8E93',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    statusValue: {
        fontSize: 15,
        fontWeight: '600',
    },
    progressBigText: {
        fontSize: 24,
        fontWeight: '900',
        color: '#007AFF',
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#F2F2F7',
        borderRadius: 3,
        marginTop: 8, // Reduced from 12
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#007AFF',
        borderRadius: 3,
    },

    // Content Area
    contentArea: {
        flex: 1,
        paddingHorizontal: 16,
    },
    descText: {
        fontSize: 15,
        color: '#666',
        marginBottom: 20,
        lineHeight: 22,
    },
    descInput: {
        fontSize: 15,
        color: '#333',
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 12,
        marginBottom: 20,
        minHeight: 60,
    },
    sectionContainer: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 16,
        marginBottom: 12, // Reduced from 16
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12, // Reduced from 16
    },
    sectionHeaderTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1C1C1E',
    },

    // Habits
    habitCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9F9F9',
        borderRadius: 16,
        padding: 12,
        marginBottom: 10,
    },
    checkBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: '#E5E5EA',
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkBtnChecked: {
        backgroundColor: '#34C759',
        borderColor: '#34C759',
    },
    habitTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1C1C1E',
    },
    habitStreak: {
        fontSize: 13,
        color: '#FF9500',
        marginTop: 2,
    },

    // Milestones
    milestoneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F9F9F9',
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#C7C7CC',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioChecked: {
        borderColor: '#007AFF',
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#007AFF',
    },
    milestoneText: {
        flex: 1,
        fontSize: 15,
        color: '#333',
    },
    milestoneTextDone: {
        color: '#999',
        textDecorationLine: 'line-through',
    },

    // Empty State
    emptyState: {
        alignItems: 'center',
        padding: 20,
    },
    emptyText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#999',
        marginBottom: 4,
    },
    emptySubText: {
        fontSize: 13,
        color: '#C7C7CC',
    },

    // Neural Links
    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#C7C7CC',
        letterSpacing: 1,
    },
    linkPlaceholder: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E5EA',
    },
    linkText: {
        fontSize: 13,
        color: '#999',
        marginLeft: 6,
    },
    deleteBtn: {
        marginTop: 20,
        marginBottom: 40,
        alignSelf: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        backgroundColor: '#FFF0F0',
        borderRadius: 20,
    },
    deleteBtnText: {
        color: '#FF3B30',
        fontSize: 14,
        fontWeight: '500',
    },
    datePickerBtn: {
        flex: 0.48,
        backgroundColor: '#FFF',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E5EA',
    },
    dateLabel: {
        fontSize: 11,
        color: '#999',
        marginBottom: 4,
        fontWeight: '600',
        marginBottom: 4,
        marginTop: 6,
    },
    dateValue: {
        fontSize: 15,
        color: '#333',
        fontWeight: '500',
    },

    // Evolution / Timeline Styles
    evolutionInputBox: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginBottom: 20,
        alignItems: 'flex-end',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    evolutionInput: {
        flex: 1,
        fontSize: 15,
        color: '#333',
        maxHeight: 100,
        paddingTop: 0, // Align text with button
    },
    evolutionSendBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 12,
    },
    timelineContainer: {
        paddingHorizontal: 8,
    },
    timelineItem: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    timelineLeft: {
        width: 24,
        alignItems: 'center',
        marginRight: 12,
    },
    timelineDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#007AFF',
        marginBottom: 4,
        marginTop: 6,
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#E5E5EA',
        borderRadius: 1,
    },
    timelineContent: {
        flex: 1,
    },
    timelineDate: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 6,
        fontWeight: '600',
    },
    timelineBubble: {
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 16,
        borderTopLeftRadius: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
    },
    timelineText: {
        fontSize: 15,
        color: '#1C1C1E',
        lineHeight: 22,
    },
    // Quick Task Input Styles
    quickTaskInputBox: {
        flexDirection: 'row',
        padding: 12,
        backgroundColor: '#FFF',
        borderRadius: 16,
        marginBottom: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E5EA',
        borderStyle: 'dashed',
    },
    quickTaskInput: {
        flex: 1,
        fontSize: 15,
        color: '#333',
        paddingVertical: 4,
    },
    quickTaskSendBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#34C759',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
});

export default PlanDetailModal;
