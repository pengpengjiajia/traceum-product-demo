import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, TextInput, Animated, ActionSheetIOS, Platform, LayoutAnimation, UIManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPlanLogs, addPlanLog, updateThoughtStatus, updatePlanPhase, getProjectsByGoal, addProject, deleteProject, getProjectTaskStats, getStagesByGoal, addStage, updateStage, deleteStage, updateProjectStage, ensureProjectConsistency, getAllProjectPlans, getGoalActivityDates } from '../../database';
import EnergyHeatmap from './EnergyHeatmap';
import MilestoneAddModal from './MilestoneAddModal';

import PlanDetailModal from './PlanDetailModal';
import StageTimelineItem from './StageTimelineItem';


const { width } = Dimensions.get('window');

// 纯中文状态体系 (4 states: 探索中、聚焦中、已达成、已归档)
const THEME = {
    exploring: { color: '#8E8E93', bg: '#F2F2F7', label: '探索中', icon: 'compass-outline', desc: '还在思考和摸索' },
    focused: { color: '#007AFF', bg: '#E3F2FD', label: '聚焦中', icon: 'flash-outline', desc: '已有明确方向' },
    achieved: { color: '#FF9500', bg: '#FFF3E0', label: '已达成', icon: 'star', desc: '目标已实现' },
    archived: { color: '#C7C7CC', bg: '#F9F9F9', label: '已归档', icon: 'archive-outline', desc: '暂时搁置' }
};

const VisionDetailModal = ({
    visible,
    onClose,
    plan, // This is the Vision Object
    linkedHabits = [],
    milestones = [], // These are now "Beacons"
    onUpdate,
    onDelete,
    onAddHabit,
    onAddMilestone, // Add Beacon
    onToggleMilestone, // Ignite Beacon

    onProjectPress, // New Callback
    onDeleteMilestone
}) => {
    // Basic State
    const [title, setTitle] = useState('');
    const [phase, setPhase] = useState('exploring');
    const [isEditingTitle, setIsEditingTitle] = useState(false);

    // Heatmap Data State
    const [activityLogs, setActivityLogs] = useState([]);

    // Stage State (New Core)
    const [stages, setStages] = useState([]);
    const [currentStage, setCurrentStage] = useState(null); // 用于加载项目
    const [expandedStageIds, setExpandedStageIds] = useState(new Set()); // 支持多阶段展开

    // 内容编辑状态 (Edits Current Stage)
    const [isEditingContent, setIsEditingContent] = useState(false);
    const [tempContent, setTempContent] = useState('');
    const [tempTitle, setTempTitle] = useState('');
    const [tempStartDate, setTempStartDate] = useState('');
    const [tempEndDate, setTempEndDate] = useState('');



    // 项目相关状态 - 改为按阶段存储
    const [allProjects, setAllProjects] = useState({}); // { stageId: [projects] }
    const [projectStats, setProjectStats] = useState({}); // { projectId: { total, completed } }
    // Logs removed from state

    // Link Project State
    const [isLinkProjectModalVisible, setIsLinkProjectModalVisible] = useState(false);
    const [standaloneProjects, setStandaloneProjects] = useState([]);

    // 计算阶段状态：past（已完成）、current（进行中）、future（未开始）
    const getStageStatus = (stage) => {
        const today = new Date().toISOString().split('T')[0];
        if (stage.end_date && stage.end_date < today) return 'past';
        if (stage.start_date && stage.start_date <= today) {
            if (!stage.end_date || stage.end_date >= today) return 'current';
        }
        if (stage.start_date && stage.start_date > today) return 'future';
        // 没有日期时，根据阶段顺序推断
        const idx = stages.findIndex(s => s.id === stage.id);
        if (idx === 0) return 'current'; // 第一个默认进行中
        return 'future';
    };

    // 切换阶段展开/折叠
    const toggleStageExpand = (stageId) => {
        setExpandedStageIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(stageId)) {
                newSet.delete(stageId);
            } else {
                newSet.add(stageId);
            }
            return newSet;
        });
    };

    useEffect(() => {
        if (plan && visible) {
            setTitle(plan.title);
            const phaseMap = { 'haze': 'exploring', 'crystal': 'focused', 'star': 'achieved' };
            const mappedPhase = phaseMap[plan.phase] || plan.phase || 'exploring';
            setPhase(mappedPhase);
            setIsEditingTitle(false);
            loadStages(); // Load stages first, then select active one
            loadActivityData(); // Load Heatmap Data
        }
    }, [plan, visible]);

    const loadActivityData = async () => {
        if (!plan) return;
        const logs = await getGoalActivityDates(plan.id);
        setActivityLogs(logs);
    };

    // Create Project State
    const [isCreateProjectModalVisible, setIsCreateProjectModalVisible] = useState(false);

    // Stage Thinking & Logs


    // Target Stage for Linking/Creating
    const [linkTargetStage, setLinkTargetStage] = useState(null);



    const handleProjectPress = (proj) => {
        onClose();
        if (onProjectPress) onProjectPress(proj);
    };

    const loadStages = async () => {
        if (!plan) return;
        let data = await getStagesByGoal(plan.id);

        // Auto-Create "Stage 1" if none exists to ensure consistency
        if (data.length === 0) {
            await addStage(plan.id, '第一阶段：起步', '万事开头难，迈出第一步。', new Date().toISOString().split('T')[0], null);
            data = await getStagesByGoal(plan.id);
        }

        setStages(data);
        if (data.length > 0) {
            const active = data.find(s => s.status === 'active') || data[0];
            setCurrentStage(active);
            // 自动展开当前阶段
            setExpandedStageIds(new Set([active.id]));

            // Automatic Fix: Ensure Project Consistency
            // Link orphan or misplaced projects to the first stage
            await ensureProjectConsistency(plan.id, data[0].id);
        }
        // 加载所有阶段的项目
        await loadAllProjects(data);
    };

    const loadAllProjects = async (stageList) => {
        try {
            // Improved Optimization: Batch fetch all projects for this goal
            const allProjs = await getProjectsByGoal(plan.id);

            const projectsMap = {};
            const stats = {};


            // Initialize map for all stages
            stageList.forEach(s => projectsMap[String(s.id)] = []);

            // Group projects by stage
            allProjs.forEach(p => {
                const sKey = String(p.stage_id);
                if (projectsMap[sKey]) {
                    projectsMap[sKey].push(p);
                } else if (stageList.length > 0) {
                    // Fallback: If stage_id is valid but not in current list (rare), or null
                    projectsMap[String(stageList[0].id)].push(p);
                }
            });

            // Parallel Fetch: Logs for all stages (Stats now included in projects)
            /* 
            await Promise.all(stageList.map(async (s) => {
                newStageLogs[s.id] = await getPlanLogs(s.id);
            }));
            */

            // Map Stats from Project Objects directly
            allProjs.forEach(p => {
                stats[p.id] = {
                    total: p.total_tasks || 0,
                    completed: p.completed_tasks || 0
                };
            });

            setAllProjects(projectsMap);
            setProjectStats(stats);
            // setStageLogs(newStageLogs); // Removed
        } catch (error) {
            console.error("loadAllProjects Failed", error);
        }
    };



    useEffect(() => {
        if (currentStage) {
            // 保留兼容性：currentStage 变化时无需额外加载
        }
    }, [currentStage]);







    const handleAddProjectAction = (stage) => {
        if (!stage) return;
        setLinkTargetStage(stage);
        Alert.alert(
            '添加项目',
            '选择操作方式',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '关联现有项目',
                    onPress: async () => {
                        const projs = await getAllProjectPlans();
                        if (projs.length === 0) {
                            Alert.alert('提示', '暂无其他项目可关联');
                            return;
                        }
                        setStandaloneProjects(projs);
                        setIsLinkProjectModalVisible(true);
                    }
                },
                {
                    text: '新建项目',
                    onPress: () => {
                        setIsCreateProjectModalVisible(true);
                    }
                }
            ]
        );
    };

    const handleCreateProject = async (title, content, startDate, endDate) => {
        if (title && title.trim()) {
            await addProject(plan.id, title.trim(), linkTargetStage ? linkTargetStage.id : null, content, endDate, startDate);
            loadStages();
            setIsCreateProjectModalVisible(false);
        }
    };

    const handleDeleteProject = (projId, projTitle) => {
        Alert.alert('删除项目', `确定删除「${projTitle}」及其所有任务吗？`, [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    await deleteProject(projId);
                    loadAllProjects(stages);
                }
            }
        ]);
    };

    const handleAddStage = () => {
        Alert.prompt('新建阶段', '例如：第二阶段：全面爆发', async (text) => {
            if (text && text.trim()) {
                await addStage(plan.id, text.trim());
                loadStages();
            }
        });
    };

    const handleEditStage = (stage) => {
        setCurrentStage(stage);
        setTempTitle(stage.title);
        setTempContent(stage.description || '');
        setTempStartDate(stage.start_date || '');
        setTempEndDate(stage.end_date || '');
        setIsEditingContent(true);
    };

    const handleDeleteStage = (stage) => {
        Alert.alert(
            '删除阶段',
            `确定要删除「${stage.title}」吗？\n关联的项目将变为“未分配”状态。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteStage(stage.id);
                        loadStages();
                    }
                }
            ]
        );
    };

    const showStatusPicker = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options: ['取消', '探索中', '聚焦中', '已达成', '已归档'], cancelButtonIndex: 0 },
                async (buttonIndex) => {
                    const phases = ['exploring', 'focused', 'achieved', 'archived'];
                    if (buttonIndex > 0) {
                        const newPhase = phases[buttonIndex - 1];
                        if (newPhase !== phase) {
                            setPhase(newPhase);
                            await updatePlanPhase(plan.id, newPhase);
                            const oldLabel = THEME[phase]?.label || phase;
                            const newLabel = THEME[newPhase]?.label || newPhase;
                            await addPlanLog(plan.id, `状态变更：${oldLabel} → ${newLabel}`, new Date().toISOString().split('T')[0], [], 'system');
                            loadLogs();
                            onUpdate && onUpdate();
                        }
                    }
                }
            );
        } else {
            setIsStatusPickerVisible(true);
        }
    };

    const handleTitleSave = async () => {
        if (title.trim() && title !== plan.title) {
            onUpdate(plan.id, title, '', plan.start_date, plan.end_date); // Note: content is handled by stage now
        }
        setIsEditingTitle(false);
    };

    const theme = THEME[phase] || THEME.exploring;

    if (!plan) return null;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={[styles.visionHeader, { borderBottomColor: theme.color, borderBottomWidth: 3 }]}>
                        <View style={styles.headerTopRow}>
                            <TouchableOpacity onPress={showStatusPicker} style={[styles.phaseBadge, { backgroundColor: theme.bg }]}>
                                <Ionicons name={theme.icon} size={14} color={theme.color} style={{ marginRight: 4 }} />
                                <Text style={[styles.phaseText, { color: theme.color }]}>{theme.label}</Text>
                                <Ionicons name="chevron-down" size={12} color={theme.color} style={{ marginLeft: 2 }} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={onClose}>
                                <Ionicons name="close" size={24} color="#999" />
                            </TouchableOpacity>
                        </View>

                        {isEditingTitle ? (
                            <TextInput
                                style={styles.titleInput}
                                value={title}
                                onChangeText={setTitle}
                                autoFocus
                                onBlur={handleTitleSave}
                                onSubmitEditing={handleTitleSave}
                            />
                        ) : (
                            <TouchableOpacity onPress={() => setIsEditingTitle(true)}>
                                <Text style={styles.titleText}>{title}</Text>
                            </TouchableOpacity>
                        )}

                        {/* Energy Heatmap */}
                        <View style={styles.heatmapContainer}>
                            <EnergyHeatmap logs={activityLogs} color={theme.color} />
                        </View>


                    </View>

                    {/* Tabs / Logs Removed - Direct Content */}

                    {/* Main Content */}
                    <ScrollView style={styles.content}>
                        <View style={styles.structureContainer}>
                            {/* 垂直时间线布局 */}
                            <View style={styles.timelineContainer}>
                                {stages.map((stage, index) => {
                                    // Robust Key Access (Try both string and number)
                                    const stageProjects = allProjects[String(stage.id)] || [];
                                    const status = getStageStatus(stage);

                                    return (
                                        <StageTimelineItem
                                            key={stage.id}
                                            stage={stage}
                                            status={status}
                                            theme={theme}
                                            projects={stageProjects}
                                            projectStats={projectStats}
                                            onEdit={handleEditStage}
                                            onDelete={handleDeleteStage}
                                            onProjectPress={handleProjectPress}
                                            onAddProject={handleAddProjectAction}
                                        />
                                    );
                                })}

                                {/* 添加新阶段 */}
                                <TouchableOpacity
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        paddingVertical: 12,
                                        backgroundColor: '#F2F2F7',
                                        borderRadius: 12,
                                        marginTop: 8,
                                        borderWidth: 1,
                                        borderColor: '#E5E5EA',
                                        borderStyle: 'dashed'
                                    }}
                                    onPress={handleAddStage}
                                >
                                    <Ionicons name="add" size={18} color="#999" />
                                    <Text style={{ marginLeft: 8, fontSize: 14, color: '#999', fontWeight: '500' }}>添加新阶段</Text>
                                </TouchableOpacity>
                            </View>
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => {
                                Alert.alert('删除长期目标', '确定吗？', [{ text: '取消' }, { text: '删除', style: 'destructive', onPress: onDelete }]);
                            }}>
                                <Text style={styles.deleteText}>删除长期目标</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>


                    <Modal visible={isEditingContent} transparent animationType="slide">
                        <View style={styles.editorOverlay}>
                            <View style={styles.editorContainer}>
                                <View style={styles.editorHeader}>
                                    <TouchableOpacity onPress={() => setIsEditingContent(false)}>
                                        <Text style={{ fontSize: 16, color: '#8E8E93' }}>取消</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.editorTitle}>编辑规划</Text>
                                    <TouchableOpacity onPress={async () => {
                                        if (currentStage) {
                                            await updateStage(currentStage.id, tempTitle, tempContent, tempStartDate || null, tempEndDate || null);
                                            loadStages();
                                        }
                                        setIsEditingContent(false);
                                    }}>
                                        <Text style={{ fontSize: 16, fontWeight: '600', color: theme.color }}>保存</Text>
                                    </TouchableOpacity>
                                </View>
                                <ScrollView style={styles.editorBody} keyboardShouldPersistTaps="handled">
                                    <View style={{ marginBottom: 24 }}>
                                        <Text style={styles.inputLabel}>阶段名称</Text>
                                        <TextInput
                                            style={styles.inputFieldTitle}
                                            value={tempTitle}
                                            onChangeText={setTempTitle}
                                            placeholder="例如：第一阶段：起步"
                                            placeholderTextColor="#C7C7CC"
                                        />
                                    </View>

                                    <View style={{ flexDirection: 'row', marginBottom: 24, gap: 15 }}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.inputLabel}>开始日期</Text>
                                            <TextInput
                                                style={styles.inputField}
                                                value={tempStartDate}
                                                onChangeText={setTempStartDate}
                                                placeholder="YYYY-MM-DD"
                                                placeholderTextColor="#C7C7CC"
                                            />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.inputLabel}>结束日期</Text>
                                            <TextInput
                                                style={styles.inputField}
                                                value={tempEndDate}
                                                onChangeText={setTempEndDate}
                                                placeholder="YYYY-MM-DD"
                                                placeholderTextColor="#C7C7CC"
                                            />
                                        </View>
                                    </View>

                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.inputLabel}>规划详情</Text>
                                        <TextInput
                                            style={styles.inputFieldContent}
                                            multiline
                                            value={tempContent}
                                            onChangeText={setTempContent}
                                            placeholder="写下这个阶段的具体规划..."
                                            placeholderTextColor="#C7C7CC"
                                            textAlignVertical="top"
                                        />
                                    </View>
                                    <View style={{ height: 40 }} />
                                </ScrollView>
                            </View>
                        </View>
                    </Modal>

                    <Modal visible={isLinkProjectModalVisible} transparent animationType="fade">
                        <View style={styles.pickerOverlay}>
                            <View style={styles.pickerContainer}>
                                <Text style={styles.pickerTitle}>关联现有项目</Text>
                                <ScrollView style={{ maxHeight: 300 }}>
                                    {standaloneProjects.map(proj => {
                                        const isLinked = proj.parent_id === plan.id;
                                        return (
                                            <TouchableOpacity
                                                key={proj.id}
                                                style={[styles.pickerItem, { justifyContent: 'space-between', paddingRight: 10 }]}
                                                onPress={async () => {
                                                    if (isLinked) {
                                                        // Unlink
                                                        await updateProjectStage(proj.id, null, null);
                                                    } else {
                                                        // Link
                                                        await updateProjectStage(proj.id, plan.id, linkTargetStage ? linkTargetStage.id : null);
                                                    }
                                                    // Refresh list logic: Toggle
                                                    // Need to update local state immediately for UI response?
                                                    // Or re-fetch? Re-fetching is safer.
                                                    const projs = await getAllProjectPlans();
                                                    setStandaloneProjects(projs);
                                                    // Reload parent's projects
                                                    loadStages();
                                                }}
                                            >
                                                <Text style={[styles.pickerItemText, isLinked && { color: theme.color, fontWeight: 'bold' }]}>{proj.title}</Text>
                                                {isLinked && <Ionicons name="checkmark-circle" size={20} color={theme.color} />}
                                                {!isLinked && proj.parent_id && <Text style={{ fontSize: 10, color: '#999' }}>已关联其他目标</Text>}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                                <TouchableOpacity style={styles.pickerCancel} onPress={() => setIsLinkProjectModalVisible(false)}>
                                    <Text style={styles.pickerCancelText}>完成</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {/* Create Project Modal */}
                    <PlanDetailModal
                        visible={isCreateProjectModalVisible}
                        onClose={() => setIsCreateProjectModalVisible(false)}
                        plan={{ type: 'project', title: '', content: '', start_date: new Date().toISOString().split('T')[0], end_date: '' }}
                        isCreateMode={true}
                        onCreate={handleCreateProject}
                    />
                </View >
            </View >
        </Modal >
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { height: '90%', backgroundColor: '#F2F2F7', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12 },
    visionHeader: { backgroundColor: '#FFF', marginHorizontal: 16, marginBottom: 16, padding: 20, borderRadius: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    phaseBadge: { flexDirection: 'row', alignItems: 'center', padding: 6, borderRadius: 8 },
    phaseText: { fontSize: 12, fontWeight: 'bold' },
    titleText: { fontSize: 22, fontWeight: 'bold' },
    titleInput: { fontSize: 22, fontWeight: 'bold', borderBottomWidth: 1 },
    heatmapContainer: { marginTop: 10 },
    heatmapLabel: { fontSize: 10, color: '#999' },
    tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 20 },
    tab: { paddingVertical: 12 },
    tabText: { color: '#999' },
    activeTabBorder: { borderBottomWidth: 2 },
    content: { flex: 1, paddingHorizontal: 16 }, // Add horizontal padding to match PlanDetail
    evolutionContainer: { padding: 20 },
    logInputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
    logInput: { flex: 1, backgroundColor: '#F5F5F7', padding: 8, borderRadius: 8 },
    logItem: { flexDirection: 'row', marginBottom: 15 },
    logLeft: { width: 40, alignItems: 'center' },
    logDate: { fontSize: 12, color: '#999' },
    logLine: { width: 2, flex: 1 },
    logContentBox: { flex: 1, paddingLeft: 10 },
    logText: { fontSize: 14, color: '#333' },
    structureContainer: { padding: 20 },
    stageSwitcherContainer: { marginBottom: 15 },
    stageChip: { padding: 10, backgroundColor: '#F5F5F7', borderRadius: 20, marginRight: 10 },
    stageChipActive: { backgroundColor: '#E3F2FD' },
    stageCard: { backgroundColor: '#F9F9F9', borderRadius: 16, padding: 16 },
    stageHeader: { marginBottom: 15 },
    stageLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    stageLabel: { fontSize: 12, fontWeight: 'bold' },
    stageContentText: { fontSize: 14, color: '#333' },
    stagePlaceholder: { fontSize: 14, color: '#999' },
    stageDivider: { height: 1, backgroundColor: '#EEE', marginVertical: 10 },
    stageProjectsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    stageProjectsTitle: { fontSize: 13, fontWeight: '700', color: '#8E8E93', letterSpacing: 0.5 },
    headerAddBtn: { padding: 4 },
    emptyProjectsText: { textAlign: 'center', color: '#C7C7CC', marginTop: 20, marginBottom: 20, fontSize: 13 },

    // Enlarged Project Card
    enlargedProjectCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    projectCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    projectIconParams: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    projectCardTitle: { fontSize: 16, fontWeight: '600', color: '#1C1C1E', marginBottom: 2 },
    projectCardSubtitle: { fontSize: 12, color: '#8E8E93' },
    projectCardRight: { justifyContent: 'center' },
    projectProgressText: { fontSize: 18, fontWeight: '700' },

    miniProjectCard: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, backgroundColor: '#FFF', borderRadius: 8, marginBottom: 5 },
    miniProjectLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    deleteBtn: { marginTop: 30, alignItems: 'center' },
    deleteText: { color: '#FF3B30' },
    editorOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    editorContainer: { height: '80%', backgroundColor: '#FFF', borderTopLeftRadius: 20 },
    editorHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 15 },
    editorBody: { padding: 20 },
    inputLabel: { fontSize: 13, color: '#8E8E93', marginBottom: 8, fontWeight: '500', marginLeft: 4 },
    inputField: { backgroundColor: '#F5F5F7', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#1C1C1E' },
    inputFieldTitle: { backgroundColor: '#F5F5F7', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 17, fontWeight: '600', color: '#1C1C1E' },
    inputFieldContent: { backgroundColor: '#F5F5F7', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#1C1C1E', minHeight: 240, lineHeight: 24 },
    pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
    pickerContainer: { backgroundColor: '#FFF', borderRadius: 20, padding: 20 },
    pickerTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
    pickerItem: { paddingVertical: 15, borderBottomWidth: 1, borderColor: '#EEE' },
    pickerCloseBtn: { marginTop: 15, alignItems: 'center' },

    // 时间线布局样式
    timelineContainer: {
        paddingLeft: 0,
    },
    timelineItem: {
        flexDirection: 'row',
        marginBottom: 0,
    },
    timelineLeft: {
        width: 30,
        alignItems: 'center',
    },
    timelineDot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    timelineLine: {
        width: 2,
        flex: 1,
        minHeight: 20,
    },
    timelineRight: {
        flex: 1,
        paddingLeft: 10,
        paddingBottom: 15,
    },
    stageTimelineCard: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
    },
    stageTimelineHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    stageTimelineTitle: {
        fontSize: 15,
        fontWeight: '600',
    },
    stageDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        gap: 4,
    },
    stageDateText: {
        fontSize: 12,
        color: '#999',
    },
    stageExpandedContent: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    stageDescText: {
        fontSize: 14,
        color: '#555',
        lineHeight: 20,
    },
    stageProjectsCompact: {
        marginTop: 12,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    projectChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F7',
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 10,
        gap: 4,
    },
    projectChipText: {
        fontSize: 13,
        color: '#333',
    },
    projectChipStats: {
        fontSize: 11,
        color: '#999',
        marginLeft: 4,
    },
    addProjectInStage: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        gap: 4,
    },
    addProjectText: {
        fontSize: 13,
        fontWeight: '500',
    },
    addStageRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        marginLeft: 3,
    },
    addStageDot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#C7C7CC',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addStageText: {
        marginLeft: 14,
        fontSize: 14,
        color: '#999',
    },
});

export default VisionDetailModal;
