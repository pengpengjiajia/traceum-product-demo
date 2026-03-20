import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, ActionSheetIOS, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getGoalFocusDailyByRange, getGoalStreamDailyByRange, getStagesByGoal, addStage, updateStage, deleteStage, getProjectsByGoal, addProject, deleteProject, updatePlanTitle, syncMentionLinks, updatePlanPhase, getBacklinks, getGoalBoard, getOrCreateGoalBoard, getBoardChildren } from '@shared/database';
import TimeRiver from '@shared/components/charts/TimeRiver';
// GlassCard replaced by 一卡到底 unified card
import { getSoulAttribute } from '@shared/theme/constants';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';
import WhiteboardPreview from '@shared/components/ui/WhiteboardPreview';
// PlanDetailModal no longer needed — project creation uses Alert.prompt

// GlassCard → @shared/components/ui/GlassCard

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
    const [stages, setStages] = useState([]);
    const [stageProjects, setStageProjects] = useState({});
    const [orphanProjects, setOrphanProjects] = useState([]);
    const [expandedStages, setExpandedStages] = useState({});
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [localColorType, setLocalColorType] = useState(plan?.color_type || 'pure');
    const [stageThoughts, setStageThoughts] = useState([]);
    const [goalBoard, setGoalBoard] = useState(null);
    const [boardCards, setBoardCards] = useState([]);
    const [goalFocusDaily, setGoalFocusDaily] = useState([]);
    const [goalStreamData, setGoalStreamData] = useState([]);

    // EMA 基线现在由 TimeRiver 组件内部从 focusDailyData 自动计算

    // 新建项目现在使用 Alert.prompt，不再需要额外的 Modal 状态

    useEffect(() => {
        if (plan && visible) {
            setTitle(plan.title);
            setLocalColorType(plan.color_type || 'pure');
            loadData();
        }
    }, [plan, visible]);

    const loadData = async () => {
        if (!plan) return;
        // Load goal-scoped focus data for energy arc
        const today = new Date();
        const end = today.toISOString().split('T')[0];
        const startD = new Date(today);
        startD.setDate(startD.getDate() - 27);
        const start = startD.toISOString().split('T')[0];

        const [stageData, allProjects, focusRows, streamRows] = await Promise.all([
            getStagesByGoal(plan.id),
            getProjectsByGoal(plan.id),
            getGoalFocusDailyByRange(plan.id, start, end),
            getGoalStreamDailyByRange(plan.id, start, end),
        ]);
        setStages(stageData);
        setGoalFocusDaily(focusRows);
        setGoalStreamData(streamRows);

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

        // ── 加载每个项目关联的想法（按阶段分组）──
        const stageThoughtsArr = [];
        for (const stage of stageData) {
            const projects = grouped[stage.id] || [];
            const projectThoughts = [];
            for (const proj of projects) {
                const thoughts = await getBacklinks(String(proj.id));
                if (thoughts.length > 0) {
                    projectThoughts.push({ project: proj, thoughts });
                }
            }
            stageThoughtsArr.push({ stage, projectThoughts });
        }
        // 未分配项目的想法
        const orphanThoughts = [];
        for (const proj of orphans) {
            const thoughts = await getBacklinks(String(proj.id));
            if (thoughts.length > 0) {
                orphanThoughts.push({ project: proj, thoughts });
            }
        }
        if (orphanThoughts.length > 0) {
            stageThoughtsArr.push({ stage: { id: '__orphan__', title: '未分配项目' }, projectThoughts: orphanThoughts });
        }
        setStageThoughts(stageThoughtsArr);

        // ── 加载目标专属白板（只读取，不自动创建）──
        try {
            const board = await getGoalBoard(plan.id);
            setGoalBoard(board);
            if (board) {
                const children = await getBoardChildren(board.id);
                setBoardCards(children);
            } else {
                setBoardCards([]);
            }
        } catch (e) {
            console.warn('loadGoalBoard failed:', e);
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
        // Use Alert.prompt directly — works inside Modal on iOS, no need to close/reopen
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim() && plan?.id) {
                await addProject(plan.id, text.trim(), stageId, '', null, null);
                loadData();
                onUpdate && onUpdate();
            }
        });
    };

    const handleAddOrphanProject = () => {
        Alert.prompt('新建独立项目', '输入项目名称', async (text) => {
            if (text && text.trim() && plan?.id) {
                await addProject(plan.id, text.trim(), null, '', null, null);
                loadData();
                onUpdate && onUpdate();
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
        <>
            <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
                <View style={styles.container}>

                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
                            <Ionicons name="chevron-down" size={28} color="#8E8E93" />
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
                            <Ionicons name="star" size={10} color={getSoulAttribute(localColorType).color} style={{ marginRight: 4 }} />
                            <Text style={{ fontSize: 11, fontWeight: '700', color: getSoulAttribute(localColorType).color, letterSpacing: 1.2 }}>
                                {getSoulAttribute(localColorType).label} · 长期目标
                            </Text>
                            <Ionicons name="chevron-down" size={12} color={getSoulAttribute(localColorType).color} style={{ marginLeft: 4 }} />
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
                        {/* ── Title ── */}
                        <Text style={styles.goalTitle}>{title}</Text>

                        {/* ════ 一卡到底：所有章节合并在一张连续卡片中 ════ */}
                        <View style={styles.card}>

                            {/* ── 章节 1: 规划空间（白板） ── */}
                            <TouchableOpacity
                                style={styles.inCardSectionHeader}
                                activeOpacity={0.7}
                                onPress={async () => {
                                    let board = goalBoard;
                                    if (!board) {
                                        board = await getOrCreateGoalBoard(plan.id, plan.title);
                                        setGoalBoard(board);
                                    }
                                    if (board) {
                                        onClose();
                                        setTimeout(() => {
                                            navigation.navigate({ name: 'Whiteboard', params: { board, goalId: plan.id }, key: `wb_goal_${board.id}` });
                                        }, 350);
                                    }
                                }}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                    <Ionicons name="map-outline" size={13} color="#6366F1" style={{ marginRight: 5 }} />
                                    <Text style={styles.sectionLabel}>规划空间</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={14} color="#C7C7CC" />
                            </TouchableOpacity>

                            {boardCards.length > 0 ? (
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={async () => {
                                        let board = goalBoard;
                                        if (!board) {
                                            board = await getOrCreateGoalBoard(plan.id, plan.title);
                                            setGoalBoard(board);
                                        }
                                        if (board) {
                                            onClose();
                                            setTimeout(() => {
                                                navigation.navigate({ name: 'Whiteboard', params: { board, goalId: plan.id }, key: `wb_goal_${board.id}` });
                                            }, 350);
                                        }
                                    }}
                                >
                                    <WhiteboardPreview
                                        cards={boardCards.map(c => ({
                                            id: c.id,
                                            title: c.title || '无题',
                                            content: c.content,
                                            board_x: c.board_x ?? 0,
                                            board_y: c.board_y ?? 0,
                                        }))}
                                        groups={[]}
                                    />
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={async () => {
                                        let board = goalBoard;
                                        if (!board) {
                                            board = await getOrCreateGoalBoard(plan.id, plan.title);
                                            setGoalBoard(board);
                                        }
                                        if (board) {
                                            onClose();
                                            setTimeout(() => {
                                                navigation.navigate({ name: 'Whiteboard', params: { board, goalId: plan.id }, key: `wb_goal_${board.id}` });
                                            }, 350);
                                        }
                                    }}
                                    style={styles.emptyBoardPreview}
                                >
                                    <View style={styles.emptyBoardGrid}>
                                        {Array.from({ length: 12 }).map((_, i) => (
                                            <View key={i} style={styles.emptyBoardDot} />
                                        ))}
                                    </View>
                                    <Ionicons name="easel-outline" size={24} color="#C7C7CC" style={{ marginBottom: 6 }} />
                                    <Text style={{ fontSize: 12, color: '#AEAEB2', letterSpacing: 0.3 }}>
                                        点击打开规划白板
                                    </Text>
                                </TouchableOpacity>
                            )}

                            <View style={styles.divider} />

                            {/* ── 章节 2: 投入轨迹 ── */}
                            <View style={styles.inCardSectionHeader}>
                                <Ionicons name="flame" size={13} color="#FF9500" style={{ marginRight: 5 }} />
                                <Text style={styles.sectionLabel}>投入轨迹</Text>
                            </View>
                            {goalStreamData.length > 0 || goalFocusDaily.length > 0 ? (
                                <TimeRiver
                                    streamData={goalStreamData}
                                    focusDailyData={goalFocusDaily}
                                    days={28}
                                    height={90}
                                />
                            ) : (
                                <Text style={{ fontSize: 12, color: '#C7C7CC', textAlign: 'center', paddingVertical: 16 }}>
                                    暂无专注记录
                                </Text>
                            )}

                            <View style={styles.divider} />

                            {/* ── 章节 3: 阶段与项目 ── */}
                            <View style={styles.inCardSectionHeader}>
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
                                    <View key={stage.id} style={{ marginBottom: 6 }}>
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
                                    </View>
                                );
                            })}

                            {/* ── 未分配项目 ── */}
                            {orphanProjects.length > 0 && (
                                <>
                                    <View style={styles.divider} />
                                    <View style={styles.inCardSectionHeader}>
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
                                    {orphanProjects.map((p, i) => renderProjectRow(p, i === orphanProjects.length - 1))}
                                </>
                            )}

                        </View>

                        <View style={{ height: 40 }} />
                    </ScrollView>
                    <ColorLabelPicker
                        visible={showColorPicker}
                        onClose={() => setShowColorPicker(false)}
                        currentColorType={localColorType}
                        planId={plan.id}
                        onSelect={(newType) => {
                            setLocalColorType(newType);
                            onUpdate && onUpdate();
                        }}
                    />
                </View>
            </Modal>

            {/* 新建项目使用 Alert.prompt，无需额外 Modal */}
        </>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    container: { backgroundColor: '#F4F5F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    headerBtn: { padding: 4 },
    scrollContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20 },

    // ── 一卡到底 ──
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
        borderColor: '#F0F0F0',
    },
    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 16 },
    inCardSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },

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

    // ── GlassCard styles now in @shared/components/ui/GlassCard ──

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

    // ── Board Preview Empty ──
    emptyBoardPreview: {
        height: 120,
        borderRadius: 18,
        backgroundColor: 'rgba(240,241,245,0.9)',
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.06)',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginBottom: 4,
    },
    emptyBoardGrid: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 24,
        padding: 20,
        opacity: 0.25,
    },
    emptyBoardDot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: '#6366F1',
    },
});

export default React.memo(VisionDetailModal);
