import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, TextInput, Dimensions, ActionSheetIOS, Platform, LayoutAnimation, UIManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getTasksByProject, addTask, setTaskStatus, postponeTask, deleteTask, updateTask, updateProjectStatus, getAllGoals, updateProjectStage } from '../../database';

const { width } = Dimensions.get('window');

// 项目状态
const STATUS_MAP = {
    'todo': { label: '待开始', color: '#8E8E93', bg: '#F2F2F7' },
    'in_progress': { label: '进行中', color: '#007AFF', bg: '#E3F2FD' },
    'done': { label: '已完成', color: '#34C759', bg: '#E8F5E9' }
};

const ProjectDetailModal = ({
    visible,
    onClose,
    project,
    themeColor = '#007AFF',
    onUpdate // 回调，通知父组件刷新
}) => {
    // 任务列表
    const [tasks, setTasks] = useState([]);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [activeSection, setActiveSection] = useState('focus'); // focus (今日) | backlog (待办)

    // 切换 Tab 动画
    const switchSection = (section) => {
        if (section !== activeSection) {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setActiveSection(section);
        }
    };

    // 关联愿景
    const [goals, setGoals] = useState([]);
    const [currentGoal, setCurrentGoal] = useState(null);

    // 加载任务和愿景
    useEffect(() => {
        if (project && visible) {
            loadTasks();
            loadGoals();
        }
    }, [project, visible]);

    const loadGoals = async () => {
        const allGoals = await getAllGoals();
        setGoals(allGoals);
        if (project.parent_id) {
            const found = allGoals.find(g => g.id === project.parent_id);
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

                    if (newGoalId !== project.parent_id) {
                        // 更新关联 (stage_id 置空，交由 VisionDetail 自动修复或手动分配)
                        await updateProjectStage(project.id, newGoalId, null);

                        // Update local state
                        if (newGoalId) {
                            setCurrentGoal(goals[buttonIndex - 1]);
                        } else {
                            setCurrentGoal(null);
                        }

                        // Notify parent to refresh
                        onUpdate && onUpdate();
                    }
                }
            );
        } else {
            // Android fallback (Simple Alert for demo, ideally a picker)
            Alert.alert('提示', 'Android 端暂未适配长期目标选择器');
        }
    };

    const loadTasks = async () => {
        if (!project) return;
        const data = await getTasksByProject(project.id);
        setTasks(data);
    };

    // 添加任务
    const handleAddTask = async () => {
        if (!newTaskTitle.trim()) return;
        // 默认添加到今天
        const today = new Date().toISOString().split('T')[0];
        await addTask(project.id, newTaskTitle.trim(), today);
        setNewTaskTitle('');
        loadTasks();
        onUpdate && onUpdate();
    };

    // 处理任务点击（探索机制的核心）
    const handleTaskAction = (task) => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['取消', '标记完成', '🚀 超额完成 (Nice!)', '📅 推迟到明天', '编辑', '删除'],
                    destructiveButtonIndex: 5,
                    cancelButtonIndex: 0,
                    title: task.title,
                    message: `当前状态: ${task.status === 'overachieved' ? '超额完成' : task.status === 'done' ? '已完成' : '待办'}`
                },
                async (buttonIndex) => {
                    if (buttonIndex === 1) { // 完成
                        await setTaskStatus(task.id, 'done');
                    } else if (buttonIndex === 2) { // 超额完成
                        await setTaskStatus(task.id, 'overachieved');
                    } else if (buttonIndex === 3) { // 推迟
                        await postponeTask(task.id);
                    } else if (buttonIndex === 4) { // 编辑
                        handleEditTask(task);
                    } else if (buttonIndex === 5) { // 删除
                        handleDeleteTask(task.id, task.title);
                    }

                    if (buttonIndex !== 0 && buttonIndex !== 4 && buttonIndex !== 5) {
                        loadTasks();
                        onUpdate && onUpdate();
                    }
                }
            );
        } else {
            // Android fallback (simplified)
            Alert.alert(task.title, '选择操作', [
                { text: '完成', onPress: async () => { await setTaskStatus(task.id, 'done'); loadTasks(); onUpdate && onUpdate(); } },
                { text: '推迟', onPress: async () => { await postponeTask(task.id); loadTasks(); onUpdate && onUpdate(); } },
                { text: '取消', style: 'cancel' }
            ]);
        }
    };

    // 删除任务
    const handleDeleteTask = (taskId, taskTitle) => {
        Alert.alert('删除行动', `确定删除「${taskTitle}」吗？`, [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    await deleteTask(taskId);
                    loadTasks();
                    onUpdate && onUpdate();
                }
            }
        ]);
    };

    // 编辑任务
    const handleEditTask = (task) => {
        Alert.prompt('编辑行动', '修改行动名称', async (text) => {
            if (text && text.trim() && text !== task.title) {
                await updateTask(task.id, text.trim(), task.due_date, task.priority);
                loadTasks();
            }
        }, 'plain-text', task.title);
    };

    // 切换项目状态
    const handleStatusChange = async () => {
        const statuses = ['todo', 'in_progress', 'done'];
        const currentIndex = statuses.indexOf(project.status || 'todo');
        const nextStatus = statuses[(currentIndex + 1) % statuses.length];
        await updateProjectStatus(project.id, nextStatus);
        onUpdate && onUpdate();
    };

    if (!project) return null;

    const status = STATUS_MAP[project.status] || STATUS_MAP['todo'];

    // 任务分组逻辑
    const today = new Date().toISOString().split('T')[0];
    const focusTasks = tasks.filter(t => !t.due_date || t.due_date <= today); // 今天及以前（含无日期）
    const backlogTasks = tasks.filter(t => t.due_date > today); // 明天及以后

    // 统计
    const completedCount = tasks.filter(t => t.status === 'done' || t.status === 'overachieved' || t.is_completed).length;
    const totalCount = tasks.length;
    const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const renderTaskItem = (task) => {
        const isDone = task.status === 'done' || task.is_completed;
        const isOver = task.status === 'overachieved';
        const isPostponed = (task.postponed_count || 0) > 0;

        return (
            <TouchableOpacity
                key={task.id}
                style={[styles.taskItem, isOver && styles.taskItemOver]}
                onPress={() => handleTaskAction(task)}
            >
                <View style={[
                    styles.checkbox,
                    (isDone || isOver) && { backgroundColor: isOver ? '#FFD700' : themeColor, borderColor: isOver ? '#FFD700' : themeColor }
                ]}>
                    {(isDone || isOver) && (
                        <Ionicons name={isOver ? "flash" : "checkmark"} size={14} color="#FFF" />
                    )}
                </View>
                <View style={styles.taskContent}>
                    <Text style={[
                        styles.taskTitle,
                        (isDone || isOver) && styles.taskTitleCompleted
                    ]}>
                        {task.title}
                    </Text>
                    <View style={styles.taskMetaRow}>
                        {task.due_date && (
                            <Text style={styles.taskDue}>
                                {task.due_date === today ? '今天' : task.due_date}
                            </Text>
                        )}
                        {isPostponed && !isDone && !isOver && (
                            <Text style={styles.postponedTag}>已推迟 {task.postponed_count} 次</Text>
                        )}
                    </View>
                </View>
                <Ionicons name="ellipsis-horizontal" size={16} color="#CCC" />
            </TouchableOpacity>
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
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.backBtn}>
                            <Ionicons name="chevron-back" size={24} color="#333" />
                            <Text style={styles.backText}>返回</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    {/* Project Info */}
                    <View style={styles.projectInfo}>
                        <View style={styles.projectHeader}>
                            <Ionicons name="folder" size={24} color={themeColor} />
                            <Text style={styles.projectTitle}>{project.title}</Text>
                        </View>

                        {/* Goal Selector */}
                        <TouchableOpacity
                            style={{
                                flexDirection: 'row', alignItems: 'center',
                                backgroundColor: '#F5F5F7', paddingHorizontal: 10, paddingVertical: 6,
                                borderRadius: 8, marginBottom: 12, alignSelf: 'flex-start'
                            }}
                            onPress={handleGoalSelect}
                        >
                            <Ionicons name="flag-outline" size={14} color="#666" style={{ marginRight: 6 }} />
                            <Text style={{ fontSize: 13, color: '#666', marginRight: 4 }}>
                                {currentGoal ? `所属长期目标：${currentGoal.title}` : '关联长期目标...'}
                            </Text>
                            <Ionicons name="chevron-down" size={12} color="#999" />
                        </TouchableOpacity>

                        <View style={styles.projectMeta}>
                            <TouchableOpacity
                                style={[styles.statusBadge, { backgroundColor: status.bg }]}
                                onPress={handleStatusChange}
                            >
                                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                            </TouchableOpacity>
                            <Text style={styles.progressLabel}>
                                {completedCount}/{totalCount} 行动 · {progress}%
                            </Text>
                        </View>
                        {/* 进度条 */}
                        {totalCount > 0 && (
                            <View style={styles.progressBar}>
                                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: themeColor }]} />
                            </View>
                        )}
                    </View>

                    {/* Task Input (Fixed at top of list) */}
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={styles.input}
                            placeholder="添加今日行动..."
                            value={newTaskTitle}
                            onChangeText={setNewTaskTitle}
                            onSubmitEditing={handleAddTask}
                            returnKeyType="done"
                        />
                        <TouchableOpacity
                            style={[styles.addBtn, { backgroundColor: themeColor }]}
                            onPress={handleAddTask}
                        >
                            <Ionicons name="add" size={20} color="#FFF" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.taskTabs}>
                        <TouchableOpacity
                            style={[styles.taskTab, activeSection === 'focus' && styles.taskTabActive]}
                            onPress={() => switchSection('focus')}
                        >
                            <Text style={[styles.taskTabText, activeSection === 'focus' && { color: themeColor, fontWeight: '600' }]}>
                                今日行动 ({focusTasks.length})
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.taskTab, activeSection === 'backlog' && styles.taskTabActive]}
                            onPress={() => switchSection('backlog')}
                        >
                            <Text style={[styles.taskTabText, activeSection === 'backlog' && { color: themeColor, fontWeight: '600' }]}>
                                待办池 ({backlogTasks.length})
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Task List */}
                    <ScrollView style={styles.taskList}>
                        {activeSection === 'focus' ? (
                            focusTasks.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Ionicons name="sunny-outline" size={48} color="#DDD" />
                                    <Text style={styles.emptyText}>今天没有安排</Text>
                                    <Text style={styles.emptySubText}>享受当下，或从待办池中挑选行动</Text>
                                </View>
                            ) : (
                                focusTasks.map(renderTaskItem)
                            )
                        ) : (
                            backlogTasks.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Ionicons name="library-outline" size={48} color="#DDD" />
                                    <Text style={styles.emptyText}>待办池是空的</Text>
                                    <Text style={styles.emptySubText}>未来的计划会出现在这里</Text>
                                </View>
                            ) : (
                                backlogTasks.map(renderTaskItem)
                            )
                        )}
                        <View style={{ height: 40 }} />
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#F2F2F7', // Slightly gray background for modal content
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '92%',
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backText: {
        fontSize: 16,
        color: '#333',
        marginLeft: 4,
    },
    projectInfo: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    projectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    projectTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1C1C1E',
        marginLeft: 10,
    },
    projectMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    progressLabel: {
        fontSize: 13,
        color: '#999',
    },
    progressBar: {
        height: 4,
        backgroundColor: '#F0F0F0',
        borderRadius: 2,
        marginTop: 12,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    input: {
        flex: 1,
        backgroundColor: '#F5F5F5',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 15,
        marginRight: 10,
    },
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    taskList: {
        flex: 1,
        padding: 16,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
        marginTop: 12,
    },
    emptySubText: {
        fontSize: 13,
        color: '#BBB',
        marginTop: 4,
    },
    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 16,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#D1D1D6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    taskContent: {
        flex: 1,
    },
    taskTitle: {
        fontSize: 15,
        color: '#1C1C1E',
    },
    taskTitleCompleted: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    taskDue: {
        fontSize: 11,
        color: '#999',
    },
    taskTabs: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingTop: 16,
        gap: 20,
    },
    taskTab: {
        paddingBottom: 8,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    taskTabActive: {
        // Handled inline via themeColor
        borderBottomWidth: 2,
    },
    taskTabText: {
        fontSize: 15,
        color: '#999',
    },
    taskItemOver: {
        backgroundColor: '#FFF9C4', // Very light amber
        borderColor: '#FFD54F',
        borderWidth: 1,
    },
    taskMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 8,
    },
    postponedTag: {
        fontSize: 10,
        color: '#E65100',
        backgroundColor: '#FFE0B2',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        overflow: 'hidden',
    },
});

export default ProjectDetailModal;
