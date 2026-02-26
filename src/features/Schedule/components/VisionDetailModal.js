import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, TextInput, ActionSheetIOS, Platform, KeyboardAvoidingView, SafeAreaView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
// ImagePicker 已移除（现由 BioDetailScreen 处理）
import { getGoalActivityDates, getStagesByGoal, addStage, updateStage, deleteStage, ensureProjectConsistency, getProjectsByGoal, addProject, deleteProject, getAllProjectPlans, updatePlanDetails, updatePlanThinking, updatePlanTitle, syncMentionLinks } from '@shared/database/database';
import EnergyHeatmap from '@shared/components/charts/EnergyHeatmap';
import StageTimelineItem from './StageTimelineItem';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { updateProjectStage } from '@shared/database/database';



// 纯中文状态体系 (4 states)
const THEME = {
    exploring: { color: '#8E8E93', bg: '#F2F2F7', label: '探索中', icon: 'compass-outline' },
    focused: { color: '#007AFF', bg: '#E3F2FD', label: '聚焦中', icon: 'flash-outline' },
    achieved: { color: '#FF9500', bg: '#FFF3E0', label: '已达成', icon: 'star' },
    archived: { color: '#C7C7CC', bg: '#F9F9F9', label: '已归档', icon: 'archive-outline' }
};

const VisionDetailModal = ({
    visible,
    onClose,
    plan, // Vision Object
    onUpdate,
    onDelete,
    onProjectPress, // Callback
    onOpenStageDetail,
}) => {
    // Basic State
    // 导航钩子 - 用于跳转到 BioDetailScreen
    const navigation = useNavigation();
    const [title, setTitle] = useState('');
    const [phase, setPhase] = useState('exploring');
    const [isEditingTitle, setIsEditingTitle] = useState(false);

    // Data State
    const [activityLogs, setActivityLogs] = useState([]);
    const [stages, setStages] = useState([]);
    const [currentStage, setCurrentStage] = useState(null);
    const [expandedStageIds, setExpandedStageIds] = useState(new Set());

    // Project Data
    const [allProjects, setAllProjects] = useState({}); // { stageId: [projects] }
    const [projectStats, setProjectStats] = useState({}); // { projectId: { total, completed } }

    // Modals
    const [isLinkProjectModalVisible, setIsLinkProjectModalVisible] = useState(false);
    const [standaloneProjects, setStandaloneProjects] = useState([]);
    const [isCreateProjectModalVisible, setIsCreateProjectModalVisible] = useState(false);
    const [linkTargetStage, setLinkTargetStage] = useState(null);

    // (Edit Goal / Stage 的 state 已移除，改用 BioDetailScreen 导航)

    useEffect(() => {
        if (plan && visible) {
            setTitle(plan.title);
            const phaseMap = { 'haze': 'exploring', 'crystal': 'focused', 'star': 'achieved' };
            const mappedPhase = phaseMap[plan.phase] || plan.phase || 'exploring';
            setPhase(mappedPhase);
            loadStages();
            loadActivityData();
        }
    }, [plan, visible]);

    const loadActivityData = async () => {
        if (!plan) return;
        const logs = await getGoalActivityDates(plan.id);
        setActivityLogs(logs);
    };

    const handleProjectPress = (proj) => {
        onClose();
        if (onProjectPress) onProjectPress(proj);
    };

    const loadStages = async () => {
        if (!plan) return;
        let data = await getStagesByGoal(plan.id);
        if (data.length === 0) {
            await addStage(plan.id, '第一阶段：起步', '万事开头难，迈出第一步。', new Date().toISOString().split('T')[0], null);
            data = await getStagesByGoal(plan.id);
        }
        setStages(data);
        if (data.length > 0) {
            const active = data.find(s => s.status === 'active') || data[0];
            setCurrentStage(active);
            setExpandedStageIds(new Set([active.id]));
            await ensureProjectConsistency(plan.id, data[0].id);
        }
        await loadAllProjects(data);
    };

    const loadAllProjects = async (stageList) => {
        try {
            const allProjs = await getProjectsByGoal(plan.id);
            const projectsMap = {};
            const stats = {};
            stageList.forEach(s => projectsMap[String(s.id)] = []);
            allProjs.forEach(p => {
                const sKey = String(p.stage_id);
                if (projectsMap[sKey]) projectsMap[sKey].push(p);
                else if (stageList.length > 0) projectsMap[String(stageList[0].id)].push(p);
            });
            allProjs.forEach(p => {
                stats[p.id] = { total: p.total_tasks || 0, completed: p.completed_tasks || 0 };
            });
            setAllProjects(projectsMap);
            setProjectStats(stats);
        } catch (error) {
            console.error("loadAllProjects Failed", error);
        }
    };

    // Handlers
    const toggleStageExpand = (stageId) => {
        setExpandedStageIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(stageId)) newSet.delete(stageId);
            else newSet.add(stageId);
            return newSet;
        });
    };

    const handleAddProjectAction = (stage) => {
        if (!stage) return;
        setLinkTargetStage(stage);
        setIsLinkProjectModalVisible(true);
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
            { text: '删除', style: 'destructive', onPress: async () => { await deleteProject(projId); loadAllProjects(stages); } }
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
        // 先关闭当前 Modal，避免冲突
        onClose && onClose();
        // 延时导航到 BioDetailScreen
        setTimeout(() => {
            navigation.navigate('BioDetail', {
                bioItem: {
                    id: `stage_${stage.id}`, // 用前缀区分阶段
                    title: stage.title || '',
                    content: stage.description || '',
                    date: stage.start_date || new Date().toISOString().split('T')[0],
                    images: [], // 阶段暂不支持图片
                },
                onSave: async (newItem) => {
                    // 保存阶段标题和描述
                    await updateStage(stage.id, newItem.title, newItem.content);
                    // 同步 @提及 → 关系图谱链接
                    await syncMentionLinks(stage.id, 'stage', newItem.content || '');
                    // 刷新父组件数据
                    onUpdate && onUpdate();
                },
                onDelete: null,
            });
        }, 350);
    };

    // (handleSaveStage / handleSaveGoal 已移除，保存逻辑转移到 BioDetailScreen 的 onSave 回调中)


    const handleDeleteStage = (stage) => {
        Alert.alert('删除阶段', `确定要删除「${stage.title}」吗？\n关联的项目将变为“未分配”状态。`, [
            { text: '取消', style: 'cancel' },
            { text: '删除', style: 'destructive', onPress: async () => { await deleteStage(stage.id); loadStages(); } }
        ]);
    };

    const handleMoreOptions = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options: ['取消', '更改状态', '编辑标题', '删除目标'], destructiveButtonIndex: 3, cancelButtonIndex: 0 },
                async (idx) => {
                    if (idx === 1) {/* Show Status Picker - To Implement */ }
                    else if (idx === 2) Alert.prompt('编辑标题', null, (txt) => { if (txt) { setTitle(txt); /* Update DB */ } }, 'plain-text', title);
                    else if (idx === 3) {
                        Alert.alert('删除', '确定删除该目标及其所有数据吗？', [{ text: '取消' }, { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(plan.id); onClose(); } }]);
                    }
                }
            );
        }
    };

    if (!visible || !plan) return null;

    const theme = THEME[phase] || THEME['exploring'];

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="chevron-down" size={28} color="#C7C7CC" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                            <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 100 }}>

                        <View style={styles.card}>
                            {/* Title Row */}
                            <View style={styles.titleRow}>
                                <Text style={styles.goalTitle}>{title}</Text>
                            </View>

                            {/* 我的初衷 — 点击跳转 BioDetailScreen */}
                            <TouchableOpacity
                                onPress={() => {
                                    // 解析图片
                                    let imgs = plan.images;
                                    if (typeof imgs === 'string') {
                                        try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                                    }
                                    // 先关闭当前 Modal，避免 Modal 与导航器冲突
                                    onClose && onClose();
                                    // 延时导航，等 Modal 关闭动画结束后再跳转
                                    setTimeout(() => {
                                        navigation.navigate('BioDetail', {
                                            bioItem: {
                                                id: plan.id,
                                                title: title,
                                                content: plan.content || '',
                                                date: plan.start_date || new Date().toISOString().split('T')[0],
                                                images: imgs || [],
                                            },
                                            onSave: async (newItem) => {
                                                // 保存标题、内容、图片
                                                await updatePlanTitle(plan.id, newItem.title);
                                                await updatePlanThinking(plan.id, newItem.content, newItem.images || []);
                                                // 同步 @提及 → 关系图谱链接
                                                await syncMentionLinks(plan.id, 'plan', newItem.content || '');
                                                // 刷新父组件数据
                                                onUpdate && onUpdate();
                                            },
                                            onDelete: null,
                                        });
                                    }, 350);
                                }}
                                style={styles.thoughtsContainer}
                            >
                                <View style={styles.thoughtsHeader}>
                                    <Ionicons name="bulb-outline" size={18} color="#FF9500" style={{ marginRight: 8 }} />
                                    <Text style={styles.thoughtsTitle}>我的初衷</Text>
                                    <Ionicons name="pencil-outline" size={16} color="#FFCC80" style={{ marginLeft: 'auto' }} />
                                </View>
                                <Text style={styles.thoughtsContent} numberOfLines={4}>
                                    {plan.content || '写下你的初心：为什么这对你很重要？...'}
                                </Text>
                                {/* 缩略图预览 */}
                                {plan.images && (() => {
                                    let imgs = plan.images;
                                    if (typeof imgs === 'string') {
                                        try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                                    }
                                    return imgs && imgs.length > 0 ? (
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                                            {imgs.map((img, idx) => (
                                                <Image
                                                    key={idx}
                                                    source={{ uri: img }}
                                                    style={{ width: 60, height: 60, borderRadius: 8, marginRight: 8, backgroundColor: '#EEE' }}
                                                />
                                            ))}
                                        </ScrollView>
                                    ) : null;
                                })()}
                            </TouchableOpacity>

                            {/* Heatmap Section */}
                            <View style={{ marginTop: 8 }}>
                                {/* EnergyHeatmap (No Label) */}
                                <EnergyHeatmap logs={activityLogs} />
                            </View>
                        </View>

                        {/* Stages List (Core Content) */}
                        <View style={styles.stagesContainer}>
                            <View style={styles.sectionHeaderRow}>
                                <Text style={styles.sectionHeaderTitle}>阶段规划</Text>
                                <TouchableOpacity onPress={handleAddStage}>
                                    <Ionicons name="add-circle" size={24} color="#007AFF" />
                                </TouchableOpacity>
                            </View>

                            {stages.map((stage, index) => {
                                // 计算阶段状态：过去、当前、未来
                                let stageStatus = 'future';
                                if (currentStage && stage.id === currentStage.id) {
                                    stageStatus = 'current';
                                } else if (currentStage) {
                                    const currentIndex = stages.findIndex(s => s.id === currentStage.id);
                                    if (index < currentIndex) stageStatus = 'past';
                                }

                                return (
                                    <StageTimelineItem
                                        key={stage.id}
                                        stage={stage}
                                        status={stageStatus}
                                        theme={theme}
                                        index={index}
                                        isExpanded={expandedStageIds.has(stage.id)}
                                        onToggleExpand={() => toggleStageExpand(stage.id)}
                                        projects={allProjects[String(stage.id)] || []}
                                        onAddProject={() => handleAddProjectAction(stage)}
                                        onEdit={() => handleEditStage(stage)}
                                        onDelete={() => handleDeleteStage(stage)}
                                        onProjectPress={handleProjectPress}
                                        onProjectDelete={handleDeleteProject}
                                        projectStats={projectStats}
                                        isLast={index === stages.length - 1}
                                    />
                                );
                            })}
                        </View>

                    </ScrollView>
                </View>
            </View>

            {/* Create Project Modal (Keep logic) */}
            <Modal visible={isCreateProjectModalVisible} transparent={true} animationType="fade">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 20, padding: 20 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 20 }}>新建项目</Text>
                        <TextInput placeholder="项目名称" style={{ fontSize: 16, marginBottom: 20, borderBottomWidth: 1, borderColor: '#eee', paddingVertical: 8 }} onChangeText={(t) => { /* simplified for brevity */ }} />
                        <TouchableOpacity onPress={() => setIsCreateProjectModalVisible(false)}><Text>取消 (Simplified)</Text></TouchableOpacity>
                    </View>
                </View>
            </Modal>
            {/* 长期目标编辑 / 阶段编辑 的 Modal 已移除，改用 BioDetailScreen 全屏编辑 */}

            {/* Link Project Picker */}
            <ContextPicker
                visible={isLinkProjectModalVisible}
                onClose={() => setIsLinkProjectModalVisible(false)}
                onSelect={async (ctx) => {
                    if (ctx && ctx.type === 'project') {
                        await updateProjectStage(ctx.id, plan.id, linkTargetStage.id);
                        loadStages();
                    }
                }}
                mode="context"
                targetType="action" // Use action targetType because we want to pick Projects
                selectedId={null}
                onAddNew={() => {
                    setIsLinkProjectModalVisible(false);
                    setTimeout(() => {
                        setIsCreateProjectModalVisible(true);
                    }, 350);
                }}
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { backgroundColor: '#F9F9F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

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

    titleRow: { marginBottom: 12 },
    goalTitle: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', letterSpacing: -0.5 },

    statusRow: { flexDirection: 'row', alignItems: 'center' },
    statusPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    statusText: { fontSize: 13, fontWeight: '600' },

    // Thoughts Section Styles - Visionary (Warm/Gold)
    thoughtsContainer: { marginBottom: 16, backgroundColor: '#FFFBF0', borderRadius: 16, padding: 16 }, // Cleaner premium card
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 15, color: '#B36B00', fontWeight: '700', letterSpacing: 0.5 }, // Darker gold
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24, fontStyle: 'italic' }, // Italic for "inner voice" feel
    thoughtsPlaceholder: { fontSize: 15, color: '#D4B08C', fontStyle: 'italic' },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600' },

    stagesContainer: { paddingBottom: 40 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sectionHeaderTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },

    // Stage Detail Modal Styles
    stageModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    stageModalContainer: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '90%',
    },
    stageModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    stageModalContent: {
        flex: 1,
        padding: 20,
    },
    stageModalTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 16,
        paddingVertical: 10,
    },
    stageModalDescription: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: '#4A4A4A',
        textAlignVertical: 'top',
    },
});

export default VisionDetailModal;
