import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, ActionSheetIOS, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getGoalActivityDates, getStagesByGoal, addStage, updateStage, deleteStage, getProjectsByGoal, addProject, deleteProject, updatePlanThinking, updatePlanTitle, syncMentionLinks, updatePlanPhase } from '@shared/database';
import EnergyHeatmap from '@shared/components/charts/EnergyHeatmap';

// 目标生命阶段
const PHASE_CONFIG = {
    exploring: { dbPhase: 'haze', color: '#8E8E93', bg: '#F2F2F7', label: '探索中', icon: 'compass-outline', desc: '仍在迷雾中寻找方向' },
    focused: { dbPhase: 'crystal', color: '#007AFF', bg: '#E3F2FD', label: '聚焦中', icon: 'flash-outline', desc: '方向已清晰，全力以赴' },
    achieved: { dbPhase: 'star', color: '#FF9500', bg: '#FFF3E0', label: '已达成', icon: 'star', desc: '目标已实现' },
    archived: { dbPhase: 'archived', color: '#C7C7CC', bg: '#F9F9F9', label: '已归档', icon: 'archive-outline', desc: '已放下，成为过去的一部分' },
};
const DB_TO_UI_PHASE = { haze: 'exploring', crystal: 'focused', star: 'achieved', archived: 'archived' };
const PHASE_KEYS = ['exploring', 'focused', 'achieved', 'archived'];

const VisionDetailModal = ({
    visible,
    onClose,
    plan,
    onUpdate,
    onDelete,
    onProjectPress,
}) => {
    const navigation = useNavigation();
    const [title, setTitle] = useState('');
    const [phase, setPhase] = useState('exploring');
    const [activityLogs, setActivityLogs] = useState([]);
    const [stages, setStages] = useState([]);
    const [projects, setProjects] = useState([]);
    const [projectStats, setProjectStats] = useState({});

    useEffect(() => {
        if (plan && visible) {
            setTitle(plan.title);
            setPhase(DB_TO_UI_PHASE[plan.phase] || plan.phase || 'exploring');
            loadData();
        }
    }, [plan, visible]);

    const loadData = async () => {
        if (!plan) return;
        const [logs, stageData, projData] = await Promise.all([
            getGoalActivityDates(plan.id),
            getStagesByGoal(plan.id),
            getProjectsByGoal(plan.id),
        ]);
        setActivityLogs(logs);
        setStages(stageData);
        setProjects(projData);
        const stats = {};
        projData.forEach(p => {
            stats[p.id] = { total: p.total_tasks || 0, completed: p.completed_tasks || 0 };
        });
        setProjectStats(stats);
    };

    // ---- Stage Handlers ----
    const handleAddStage = () => {
        Alert.prompt('新建阶段', '输入阶段名称（如"系统学习期"）', async (text) => {
            if (text && text.trim()) {
                const today = new Date().toISOString().split('T')[0];
                await addStage(plan.id, text.trim(), '', today, null);
                loadData();
            }
        });
    };

    const handleStagePress = (stage) => {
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
    };

    const handleStageLongPress = (stage) => {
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
    };

    // ---- Project Handlers ----
    const handleProjectPress = (proj) => {
        onClose();
        if (onProjectPress) onProjectPress(proj);
    };

    const handleAddProject = () => {
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim()) {
                await addProject(plan.id, text.trim());
                loadData();
            }
        });
    };

    const handleDeleteProject = (projId, projTitle) => {
        Alert.alert('删除项目', `确定删除「${projTitle}」及其所有任务吗？`, [
            { text: '取消', style: 'cancel' },
            { text: '删除', style: 'destructive', onPress: async () => { await deleteProject(projId); loadData(); } }
        ]);
    };

    // ---- Phase & More ----
    const handlePhaseChange = () => {
        if (Platform.OS !== 'ios') return;
        ActionSheetIOS.showActionSheetWithOptions(
            {
                options: ['取消', ...PHASE_KEYS.map(k => `${PHASE_CONFIG[k].label}  ${PHASE_CONFIG[k].desc}`)],
                cancelButtonIndex: 0,
            },
            async (idx) => {
                if (idx >= 1 && idx <= PHASE_KEYS.length) {
                    const newPhase = PHASE_KEYS[idx - 1];
                    setPhase(newPhase);
                    await updatePlanPhase(plan.id, PHASE_CONFIG[newPhase].dbPhase);
                    onUpdate && onUpdate();
                }
            }
        );
    };

    const handleMoreOptions = () => {
        if (Platform.OS !== 'ios') return;
        ActionSheetIOS.showActionSheetWithOptions(
            { options: ['取消', '编辑标题', '删除目标'], destructiveButtonIndex: 2, cancelButtonIndex: 0 },
            async (idx) => {
                if (idx === 1) Alert.prompt('编辑标题', null, async (txt) => {
                    if (txt && txt.trim()) {
                        setTitle(txt.trim());
                        await updatePlanTitle(plan.id, txt.trim());
                        onUpdate && onUpdate();
                    }
                }, 'plain-text', title);
                else if (idx === 2) {
                    Alert.alert('删除', '确定删除该目标及其所有数据吗？', [
                        { text: '取消' },
                        { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(plan.id); onClose(); } }
                    ]);
                }
            }
        );
    };

    if (!visible || !plan) return null;
    const theme = PHASE_CONFIG[phase] || PHASE_CONFIG['exploring'];
    const totalActiveDays = activityLogs.length;
    const totalProjects = projects.length;

    // ---- 格式化日期为紧凑样式 ----
    const fmtDate = (d) => {
        if (!d) return '';
        const parts = d.split('-');
        if (parts.length === 3) return `${parts[0]}.${parseInt(parts[1])}.${parseInt(parts[2])}`;
        return d;
    };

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
                        {/* Top Card */}
                        <View style={styles.card}>
                            <Text style={styles.goalTitle}>{title}</Text>

                            {/* Phase Pill */}
                            <TouchableOpacity onPress={handlePhaseChange} style={[styles.phasePill, { backgroundColor: theme.bg }]}>
                                <Ionicons name={theme.icon} size={14} color={theme.color} />
                                <Text style={[styles.phaseText, { color: theme.color }]}>{theme.label}</Text>
                                <Ionicons name="chevron-down" size={12} color={theme.color} style={{ marginLeft: 2 }} />
                            </TouchableOpacity>

                            {/* Stats */}
                            <View style={styles.statsRow}>
                                <View style={styles.statItem}>
                                    <Text style={styles.statValue}>{totalActiveDays}</Text>
                                    <Text style={styles.statLabel}>投入天数</Text>
                                </View>
                                <View style={styles.statDivider} />
                                <View style={styles.statItem}>
                                    <Text style={styles.statValue}>{totalProjects}</Text>
                                    <Text style={styles.statLabel}>项目</Text>
                                </View>
                                <View style={styles.statDivider} />
                                <View style={styles.statItem}>
                                    <Text style={styles.statValue}>{stages.length}</Text>
                                    <Text style={styles.statLabel}>阶段</Text>
                                </View>
                            </View>

                            {/* 我的初衷 */}
                            <TouchableOpacity
                                onPress={() => {
                                    let imgs = plan.images;
                                    if (typeof imgs === 'string') {
                                        try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                                    }
                                    onClose && onClose();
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
                                                await updatePlanTitle(plan.id, newItem.title);
                                                await updatePlanThinking(plan.id, newItem.content, newItem.images || []);
                                                await syncMentionLinks(plan.id, 'plan', newItem.content || '');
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
                                    {plan.content || '为什么走上这条路？写下心中那个最初的声音…'}
                                </Text>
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

                            {/* 投入轨迹 */}
                            <View style={styles.heatmapSection}>
                                <Text style={styles.heatmapLabel}>投入轨迹</Text>
                                <EnergyHeatmap logs={activityLogs} />
                            </View>

                            {/* 阶段 — 卡片内芯片 */}
                            <View style={styles.stageInCardSection}>
                                <View style={styles.stageInCardHeader}>
                                    <Text style={styles.stageInCardLabel}>阶段</Text>
                                    <TouchableOpacity onPress={handleAddStage} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <Ionicons name="add-circle-outline" size={18} color="#8E8E93" />
                                    </TouchableOpacity>
                                </View>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    {stages.map((stage) => {
                                        const today = new Date().toISOString().split('T')[0];
                                        let chipStatus = 'future';
                                        if (stage.start_date && stage.start_date <= today) {
                                            chipStatus = (stage.end_date && stage.end_date < today) ? 'past' : 'current';
                                        }
                                        const chipColors = {
                                            past: { bg: '#E8F5E9', border: '#C8E6C9', text: '#2E7D32', dot: '#4CAF50' },
                                            current: { bg: theme.bg, border: theme.color + '40', text: theme.color, dot: theme.color },
                                            future: { bg: '#F5F5F7', border: '#E5E5EA', text: '#8E8E93', dot: '#C7C7CC' },
                                        }[chipStatus];

                                        return (
                                            <TouchableOpacity
                                                key={stage.id}
                                                style={[styles.stageChip, { backgroundColor: chipColors.bg, borderColor: chipColors.border }]}
                                                onPress={() => handleStagePress(stage)}
                                                onLongPress={() => handleStageLongPress(stage)}
                                                activeOpacity={0.7}
                                            >
                                                <View style={[styles.stageDot, { backgroundColor: chipColors.dot }]} />
                                                <View style={{ flex: 1 }}>
                                                    <Text style={[styles.stageChipTitle, { color: chipColors.text }]} numberOfLines={1}>
                                                        {stage.title}
                                                    </Text>
                                                    {(stage.start_date || stage.end_date) && (
                                                        <Text style={[styles.stageChipDate, { color: chipColors.text + 'AA' }]}>
                                                            {fmtDate(stage.start_date) || '...'} — {fmtDate(stage.end_date) || '进行中'}
                                                        </Text>
                                                    )}
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {stages.length === 0 && (
                                        <TouchableOpacity style={styles.emptyChip} onPress={handleAddStage}>
                                            <Ionicons name="add" size={14} color="#999" />
                                            <Text style={styles.emptyChipText}>添加阶段</Text>
                                        </TouchableOpacity>
                                    )}
                                </ScrollView>
                            </View>
                        </View>

                        {/* ====== Projects: Flat List ====== */}
                        <View style={styles.sectionBlock}>
                            <View style={styles.sectionHeaderRow}>
                                <Text style={styles.sectionHeaderTitle}>项目</Text>
                                <TouchableOpacity onPress={handleAddProject} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                    <Ionicons name="add-circle" size={22} color={theme.color} />
                                </TouchableOpacity>
                            </View>

                            {projects.map(proj => {
                                const stats = projectStats[proj.id] || { total: 0, completed: 0 };
                                const progress = stats.total > 0 ? (stats.completed / stats.total) : 0;

                                return (
                                    <TouchableOpacity
                                        key={proj.id}
                                        style={styles.projectRow}
                                        onPress={() => handleProjectPress(proj)}
                                        onLongPress={() => handleDeleteProject(proj.id, proj.title)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.projectIcon, { backgroundColor: theme.bg }]}>
                                            <Ionicons name="folder-open" size={16} color={theme.color} />
                                        </View>
                                        <View style={{ flex: 1, marginHorizontal: 12 }}>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                                <Text style={styles.projectTitle} numberOfLines={1}>{proj.title}</Text>
                                                <Text style={styles.projectStats}>{stats.completed}/{stats.total}</Text>
                                            </View>
                                            <View style={styles.progressBg}>
                                                <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: theme.color }]} />
                                            </View>
                                        </View>
                                        <Ionicons name="chevron-forward" size={14} color="#C7C7CC" />
                                    </TouchableOpacity>
                                );
                            })}

                            {projects.length === 0 && (
                                <TouchableOpacity style={styles.emptyProjectRow} onPress={handleAddProject}>
                                    <Ionicons name="add" size={18} color="#999" />
                                    <Text style={styles.emptyProjectText}>添加第一个项目</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                    </ScrollView>
                </View>
            </View>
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

    // Top Card
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    goalTitle: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', letterSpacing: -0.5, marginBottom: 12 },
    phasePill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 4, marginBottom: 16 },
    phaseText: { fontSize: 13, fontWeight: '600' },

    // Stats
    statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB', borderRadius: 12, paddingVertical: 14, marginBottom: 16 },
    statItem: { flex: 1, alignItems: 'center' },
    statValue: { fontSize: 22, fontWeight: '700', color: '#1C1C1E' },
    statLabel: { fontSize: 12, color: '#8E8E93', marginTop: 2 },
    statDivider: { width: 1, height: 24, backgroundColor: '#E5E5EA' },

    // Thoughts
    thoughtsContainer: { marginBottom: 16, backgroundColor: '#FFFBF0', borderRadius: 16, padding: 16 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 15, color: '#B36B00', fontWeight: '700', letterSpacing: 0.5 },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24, fontStyle: 'italic' },

    // Heatmap
    heatmapSection: { marginTop: 4 },
    heatmapLabel: { fontSize: 13, color: '#8E8E93', fontWeight: '600', marginBottom: 8 },

    // Section
    sectionBlock: { marginBottom: 20 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sectionHeaderTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },

    // Stage Chips (in-card)
    stageInCardSection: { marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E5EA' },
    stageInCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    stageInCardLabel: { fontSize: 13, color: '#8E8E93', fontWeight: '600' },
    stageChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        marginRight: 10,
        borderWidth: 1,
        minWidth: 120,
        maxWidth: 200,
    },
    stageDot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
    stageChipTitle: { fontSize: 14, fontWeight: '600' },
    stageChipDate: { fontSize: 11, marginTop: 2 },
    emptyChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        borderStyle: 'dashed',
    },
    emptyChipText: { fontSize: 13, color: '#999', marginLeft: 4 },

    // Project List
    projectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        padding: 14,
        borderRadius: 16,
        marginBottom: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
        borderWidth: 1,
        borderColor: '#F5F5F7',
    },
    projectIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    projectTitle: { fontSize: 15, fontWeight: '600', color: '#333', flex: 1 },
    projectStats: { fontSize: 12, color: '#999', fontWeight: '500' },
    progressBg: { height: 4, backgroundColor: '#E5E5EA', borderRadius: 2, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 2 },
    emptyProjectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        borderStyle: 'dashed',
    },
    emptyProjectText: { fontSize: 14, color: '#999', marginLeft: 6 },
});

export default VisionDetailModal;
