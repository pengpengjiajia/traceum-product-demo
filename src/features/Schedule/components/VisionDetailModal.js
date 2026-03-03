import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, ActionSheetIOS, Platform, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getGoalActivityDates, getStagesByGoal, addStage, updateStage, deleteStage, getProjectsByGoal, getProjectsByStage, addProject, deleteProject, updatePlanThinking, updatePlanTitle, syncMentionLinks, updatePlanPhase } from '@shared/database';
import EnergyHeatmap from '@shared/components/charts/EnergyHeatmap';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

// ── 毛玻璃卡片（与首页 DaseinView 完全一致）──
const GlassCard = ({ children, style }) => {
    if (Platform.OS === 'ios') {
        return (
            <BlurView intensity={60} tint="light" style={[styles.glassCard, style]}>
                <View style={styles.glassInner}>{children}</View>
            </BlurView>
        );
    }
    return <View style={[styles.glassCard, styles.glassAndroid, style]}>{children}</View>;
};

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
    const [activityLogs, setActivityLogs] = useState([]);
    const [stages, setStages] = useState([]);
    const [stageProjects, setStageProjects] = useState({});
    const [orphanProjects, setOrphanProjects] = useState([]);
    const [expandedStages, setExpandedStages] = useState({});

    useEffect(() => {
        if (plan && visible) {
            setTitle(plan.title);
            loadData();
        }
    }, [plan, visible]);

    const loadData = async () => {
        if (!plan) return;
        const [logs, stageData, allProjects] = await Promise.all([
            getGoalActivityDates(plan.id),
            getStagesByGoal(plan.id),
            getProjectsByGoal(plan.id),
        ]);
        setActivityLogs(logs);
        setStages(stageData);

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
    };

    const toggleStage = (stageId) => {
        setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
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

    const handleProjectPress = (proj) => {
        onClose();
        if (onProjectPress) onProjectPress(proj);
    };

    const handleAddProjectToStage = (stageId) => {
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim()) {
                await addProject(plan.id, text.trim(), stageId);
                loadData();
            }
        });
    };

    const handleAddOrphanProject = () => {
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim()) {
                await addProject(plan.id, text.trim(), null);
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

    const handleMoreOptions = () => {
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
                            await updatePlanTitle(plan.id, txt.trim());
                            onUpdate && onUpdate();
                        }
                    }, 'plain-text', title);
                } else if (idx === 2) {
                    await updatePlanPhase(plan.id, 'star');
                    onUpdate && onUpdate();
                    Alert.alert('🌟 已达成', '恭喜你实现了这个目标！');
                } else if (idx === 3) {
                    await updatePlanPhase(plan.id, 'archived');
                    onUpdate && onUpdate();
                    onClose();
                } else if (idx === 4) {
                    Alert.alert('删除', '确定删除该目标及其所有数据吗？', [
                        { text: '取消' },
                        { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(plan.id); onClose(); } }
                    ]);
                }
            }
        );
    };

    const fmtDate = (d) => {
        if (!d) return '';
        const parts = d.split('-');
        if (parts.length === 3) return `${parseInt(parts[1])}月${parseInt(parts[2])}日`;
        return d;
    };

    if (!visible || !plan) return null;

    const renderProjectRow = (proj, isLast) => {
        const total = proj.total_tasks || 0;
        const completed = proj.completed_tasks || 0;
        const progress = total > 0 ? completed / total : 0;

        return (
            <TouchableOpacity
                key={proj.id}
                style={[styles.projectRow, isLast && { borderBottomWidth: 0 }]}
                onPress={() => handleProjectPress(proj)}
                onLongPress={() => handleDeleteProject(proj.id, proj.title)}
                activeOpacity={0.6}
            >
                <View style={styles.projectIconWrap}>
                    <Ionicons name="rocket-outline" size={14} color="#6366F1" />
                </View>
                <View style={styles.projectInfo}>
                    <Text style={styles.projectTitle} numberOfLines={1}>{proj.title}</Text>
                    {total > 0 && (
                        <View style={styles.progressRow}>
                            <View style={styles.progressBg}>
                                <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                            </View>
                            <Text style={styles.projectStats}>{completed}/{total}</Text>
                        </View>
                    )}
                </View>
                <Ionicons name="chevron-forward" size={16} color="#D1D1D6" />
            </TouchableOpacity>
        );
    };

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
            <Pressable style={styles.overlay} onPress={onClose}>
                <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.container}>
                    {/* 与首页一致的渐变背景 */}
                    <LinearGradient
                        colors={['#EEF2FF', '#F0F4FF', '#FDF2F8', '#EEF2FF']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* 装饰光斑 */}
                    <View style={styles.glowSpot1} />
                    <View style={styles.glowSpot2} />

                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
                            <Ionicons name="chevron-down" size={28} color="#8E8E93" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleMoreOptions} style={styles.headerBtn}>
                            <Ionicons name="ellipsis-horizontal" size={22} color="#1C1C1E" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* ── Badge + Title ── */}
                        <View style={styles.badge}>
                            <Ionicons name="star" size={10} color="#C9A44A" style={{ marginRight: 4 }} />
                            <Text style={styles.badgeText}>VISION · 长期目标</Text>
                        </View>
                        <Text style={styles.goalTitle}>{title}</Text>

                        {/* ── 我的初衷 (GlassCard) ── */}
                        <GlassCard>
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
                                activeOpacity={0.75}
                                style={styles.thoughtsTouchable}
                            >
                                <View style={styles.thoughtsHeader}>
                                    <View style={styles.thoughtsIcon}>
                                        <Ionicons name="bulb" size={13} color="#FFF" />
                                    </View>
                                    <Text style={styles.thoughtsLabel}>我的初衷</Text>
                                    <Ionicons name="chevron-forward" size={16} color="#D1D1D6" style={{ marginLeft: 'auto' }} />
                                </View>
                                <Text style={styles.thoughtsBody} numberOfLines={3}>
                                    {plan.content || '为什么走上这条路？写下心中那个最初的声音…'}
                                </Text>
                                {plan.images && (() => {
                                    let imgs = plan.images;
                                    if (typeof imgs === 'string') {
                                        try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
                                    }
                                    return imgs && imgs.length > 0 ? (
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                                            {imgs.map((img, idx) => (
                                                <Image key={idx} source={{ uri: img }} style={styles.thumbImg} />
                                            ))}
                                        </ScrollView>
                                    ) : null;
                                })()}
                            </TouchableOpacity>
                        </GlassCard>

                        {/* ── 投入轨迹 (GlassCard) ── */}
                        <View style={styles.sectionHeader}>
                            <Ionicons name="flame" size={13} color="#FF9500" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>投入轨迹</Text>
                        </View>
                        <GlassCard>
                            <EnergyHeatmap logs={activityLogs} />
                        </GlassCard>

                        {/* ── 阶段与项目 (GlassCard) ── */}
                        <View style={styles.sectionHeader}>
                            <Ionicons name="layers" size={13} color="#6366F1" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>阶段与项目</Text>
                            <TouchableOpacity
                                onPress={handleAddStage}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                style={{ marginLeft: 'auto' }}
                            >
                                <Ionicons name="add-circle-outline" size={18} color="#C7C7CC" />
                            </TouchableOpacity>
                        </View>

                        {stages.length === 0 && (
                            <TouchableOpacity style={styles.emptyStageBtn} onPress={handleAddStage}>
                                <Ionicons name="add" size={16} color="#8E8E93" />
                                <Text style={styles.emptyStageText}>添加第一个阶段</Text>
                            </TouchableOpacity>
                        )}

                        {stages.map((stage) => {
                            const isExpanded = expandedStages[stage.id];
                            const projects = stageProjects[stage.id] || [];
                            const today = new Date().toISOString().split('T')[0];

                            let statusColor = '#D1D1D6';
                            let statusIcon = 'time-outline';
                            if (stage.start_date && stage.start_date <= today) {
                                if (stage.end_date && stage.end_date < today) {
                                    statusColor = '#34C759';
                                    statusIcon = 'checkmark-circle';
                                } else {
                                    statusColor = '#6366F1';
                                    statusIcon = 'radio-button-on';
                                }
                            }

                            return (
                                <GlassCard key={stage.id} style={{ marginBottom: 10 }}>
                                    <TouchableOpacity
                                        style={styles.stageHeader}
                                        onPress={() => toggleStage(stage.id)}
                                        onLongPress={() => handleStageLongPress(stage)}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name={statusIcon} size={16} color={statusColor} style={{ marginRight: 10 }} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.stageTitle}>{stage.title}</Text>
                                            {(stage.start_date || stage.end_date) && (
                                                <Text style={styles.stageDate}>
                                                    {fmtDate(stage.start_date) || '未设定'} — {fmtDate(stage.end_date) || '进行中'}
                                                </Text>
                                            )}
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => handleStagePress(stage)}
                                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                            style={{ paddingHorizontal: 6 }}
                                        >
                                            <Ionicons name="create-outline" size={15} color="#C7C7CC" />
                                        </TouchableOpacity>
                                        <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color="#C7C7CC" />
                                    </TouchableOpacity>

                                    {isExpanded && projects.length > 0 && (
                                        <View style={styles.stageContent}>
                                            {projects.map((p, i) => renderProjectRow(p, i === projects.length - 1))}
                                        </View>
                                    )}
                                    {isExpanded && projects.length === 0 && (
                                        <Text style={styles.emptyHint}>暂无关联项目</Text>
                                    )}
                                    {isExpanded && (
                                        <TouchableOpacity
                                            style={styles.addProjectBtn}
                                            onPress={() => handleAddProjectToStage(stage.id)}
                                            activeOpacity={0.6}
                                        >
                                            <Ionicons name="add" size={14} color="#6366F1" />
                                            <Text style={styles.addProjectText}>添加项目</Text>
                                        </TouchableOpacity>
                                    )}
                                </GlassCard>
                            );
                        })}

                        {/* ── 未分配项目 ── */}
                        {orphanProjects.length > 0 && (
                            <>
                                <View style={styles.sectionHeader}>
                                    <Ionicons name="albums" size={13} color="#8E8E93" style={{ marginRight: 5 }} />
                                    <Text style={[styles.sectionLabel, { color: '#8E8E93' }]}>未分配项目</Text>
                                    <TouchableOpacity
                                        onPress={handleAddOrphanProject}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                        style={{ marginLeft: 'auto' }}
                                    >
                                        <Ionicons name="add-circle-outline" size={18} color="#C7C7CC" />
                                    </TouchableOpacity>
                                </View>
                                <GlassCard>
                                    {orphanProjects.map((p, i) => renderProjectRow(p, i === orphanProjects.length - 1))}
                                </GlassCard>
                            </>
                        )}

                        <View style={{ height: 100 }} />
                    </ScrollView>
                </View>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', justifyContent: 'flex-end' },
    container: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        height: '94%',
        overflow: 'hidden',
    },

    // ── 装饰光斑（与首页一致）──
    glowSpot1: {
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(99, 102, 241, 0.06)',
        top: 60,
        left: -40,
    },
    glowSpot2: {
        position: 'absolute',
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: 'rgba(245, 158, 11, 0.05)',
        top: 200,
        right: -30,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    headerBtn: { padding: 4 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 },

    // ── Badge ──
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        backgroundColor: 'rgba(251, 245, 232, 0.85)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(240, 228, 200, 0.6)',
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#B89A4A',
        letterSpacing: 1.2,
    },

    // ── Title ──
    goalTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1C1C1E',
        textAlign: 'center',
        letterSpacing: -0.3,
        lineHeight: 32,
        marginBottom: 16,
    },

    // ── GlassCard（与首页一致）──
    glassCard: {
        borderRadius: 20,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.7)',
    },
    glassInner: {
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    glassAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },

    // ── Section Header（与首页一致）──
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        marginBottom: 8,
        marginTop: 4,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#6B7280',
    },

    // ── Thoughts ──
    thoughtsTouchable: { paddingVertical: 10 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    thoughtsIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: '#FFB84D', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    thoughtsLabel: { fontSize: 15, color: '#1C1C1E', fontWeight: '600' },
    thoughtsBody: { fontSize: 14, color: '#6B7280', lineHeight: 22 },
    thumbImg: { width: 52, height: 52, borderRadius: 10, marginRight: 8, backgroundColor: '#EEE' },

    // ── Stage ──
    stageHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    stageTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E' },
    stageDate: { fontSize: 11, color: '#9CA3AF', marginTop: 3 },
    stageContent: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(0,0,0,0.06)', paddingTop: 4 },

    // ── Project Row ──
    projectRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.05)' },
    projectIconWrap: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(99, 102, 241, 0.09)' },
    projectInfo: { flex: 1, marginHorizontal: 12 },
    projectTitle: { fontSize: 14, fontWeight: '600', color: '#1C1C1E' },
    progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    progressBg: { flex: 1, height: 3, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 2, overflow: 'hidden', marginRight: 8 },
    progressFill: { height: '100%', borderRadius: 2, backgroundColor: '#6366F1' },
    projectStats: { fontSize: 11, color: '#9CA3AF', fontWeight: '600', fontVariant: ['tabular-nums'] },

    // ── Add Project ──
    addProjectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(0,0,0,0.05)' },
    addProjectText: { fontSize: 13, color: '#6366F1', fontWeight: '600', marginLeft: 4 },

    // ── Empty ──
    emptyHint: { fontSize: 13, color: '#C7C7CC', textAlign: 'center', paddingVertical: 14 },
    emptyStageBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.08)', borderStyle: 'dashed', marginBottom: 16 },
    emptyStageText: { fontSize: 13, color: '#8E8E93', marginLeft: 6, fontWeight: '500' },
});

export default VisionDetailModal;
