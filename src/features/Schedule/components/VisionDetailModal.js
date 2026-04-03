import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView } from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';
import { Ionicons } from '@expo/vector-icons';
import TimeRiver from '@shared/components/charts/TimeRiver';
import { getSoulAttribute } from '@shared/theme/constants';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import useVisionDetail from '../hooks/useVisionDetail';



const VisionDetailModal = ({
    visible,
    onClose,
    goal: goalProp,
    plan,                   // ScheduleModals 用 plan=
    themeColor = '#007AFF',
    onUpdate,
    onOpenPlan,
    onProjectPress,         // ScheduleModals 用 onProjectPress=
    onOpenHabit,
    onAddProject,
    onDelete,
}) => {
    // 兼容两种调用方式: goal= 或 plan=
    const goal = goalProp || plan;
    const openPlan = onOpenPlan || onProjectPress;

    const ac = useAdaptiveColors('schedule');
    const styles = useMemo(() => getStyles(ac), [ac]);

    const {
        title, stages, stageProjects, orphanProjects,
        expandedStages, showColorPicker, setShowColorPicker,
        localColorType, setLocalColorType,
        stageThoughts, rootThought,
        goalFocusDaily, goalStreamData,
        toggleStage,
        handleAddStage, handleStagePress, handleStageLongPress,
        handleOpenRootThought, handleProjectPress,
        handleAddProjectToStage, handleAddOrphanProject,
        handleDeleteProject, handleMoreOptions,
        fmtDate,
    } = useVisionDetail({ goal, visible, onClose, onUpdate, onOpenPlan: openPlan, onDelete });

    if (!visible || !goal) return null;

    const renderProjectRow = (proj, isLast) => {
        const total = proj.total_tasks || 0;
        const completed = proj.completed_tasks || 0;
        const progress = total > 0 ? completed / total : 0;

        return (
            <Bounceable
                key={proj.id}
                contentStyle={[styles.projectRow, isLast && { borderBottomWidth: 0 }]}
                onPress={() => handleProjectPress(proj)}
                onLongPress={() => handleDeleteProject(proj.id, proj.title)}
               
            >
                <View style={styles.projectIconWrap}>
                    <Ionicons name="rocket-outline" size={14} color="#8E8E93" />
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
            </Bounceable>
        );
    };

    return (
        <>
            <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
                <View style={styles.container}>

                    <PageSheetHeader
                        onClose={onClose}
                        center={
                            <Bounceable
                                onPress={() => setShowColorPicker(true)}
                                contentStyle={{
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
                            </Bounceable>
                        }
                        right={
                            <Bounceable onPress={handleMoreOptions} contentStyle={styles.moreBtn}>
                                <Ionicons name="ellipsis-horizontal" size={24} color={ac.text2} />
                            </Bounceable>
                        }
                    />

                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* ── Title ── */}
                        <Text style={styles.goalTitle}>{title}</Text>

                        {/* ════ 一卡到底：所有章节合并在一张连续卡片中 ════ */}
                        <View style={styles.card}>

                            {/* ── 章节 1: 想法模板 ── */}
                            {rootThought ? (
                                <Bounceable
                                    contentStyle={styles.inCardSectionHeader}
                                    onPress={handleOpenRootThought}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                        <Ionicons name="leaf-outline" size={13} color="#3C3C43" style={{ marginRight: 5 }} />
                                        <Text style={styles.sectionLabel}>想法模板</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color={ac.text3} />
                                </Bounceable>
                            ) : (
                                <View style={styles.inCardSectionHeader}>
                                    <Ionicons name="leaf-outline" size={13} color="#C7C7CC" style={{ marginRight: 5 }} />
                                    <Text style={[styles.sectionLabel, { color: '#C7C7CC' }]}>想法模板</Text>
                                </View>
                            )}
                            {rootThought ? (
                                <Bounceable onPress={handleOpenRootThought} contentStyle={styles.rootThoughtCard}>
                                    <Text style={styles.rootThoughtTitle} numberOfLines={1}>{rootThought.title || '无题'}</Text>
                                    {rootThought.content ? (
                                        <Text style={styles.rootThoughtSnippet} numberOfLines={2}>
                                            {(rootThought.content || '').replace(/[#*>\-`]/g, '').replace(/\n/g, ' ').trim()}
                                        </Text>
                                    ) : null}
                                </Bounceable>
                            ) : (
                                <Text style={styles.emptyHint}>暂无关联想法</Text>
                            )}

                            <View style={styles.divider} />

                            {/* ── 章节 2: 投入轨迹 ── */}
                            <View style={styles.inCardSectionHeader}>
                                <Ionicons name="flame" size={13} color="#3C3C43" style={{ marginRight: 5 }} />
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
                                <Ionicons name="layers" size={13} color="#3C3C43" style={{ marginRight: 5 }} />
                                <Text style={styles.sectionLabel}>阶段与项目</Text>
                                <Bounceable
                                    onPress={handleAddStage}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    style={{ marginLeft: 'auto' }}
                                >
                                    <Ionicons name="add-circle-outline" size={18} color="#C7C7CC" />
                                </Bounceable>
                            </View>

                            {stages.length === 0 && (
                                <Bounceable contentStyle={styles.emptyStageBtn} onPress={handleAddStage}>
                                    <Ionicons name="add" size={16} color="#8E8E93" />
                                    <Text style={styles.emptyStageText}>添加第一个阶段</Text>
                                </Bounceable>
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
                                        statusColor = '#3C3C43';
                                        statusIcon = 'radio-button-on';
                                    }
                                }

                                return (
                                    <View key={stage.id} style={{ marginBottom: 6 }}>
                                        <Bounceable
                                            contentStyle={styles.stageHeader}
                                            onPress={() => toggleStage(stage.id)}
                                            onLongPress={() => handleStageLongPress(stage)}
                                           
                                        >
                                            <Ionicons name={statusIcon} size={16} color={statusColor} style={{ marginRight: 10 }} />
                                            <View style={{ flex: 1 }}>
                                                <Text style={[styles.goalTitle, {color: ac.text1}]}>{goal.title}</Text>
                                                {(stage.start_date || stage.end_date) && (
                                                    <Text style={styles.stageDate}>
                                                        {fmtDate(stage.start_date) || '未设定'} — {fmtDate(stage.end_date) || '进行中'}
                                                    </Text>
                                                )}
                                            </View>
                                            <Bounceable
                                                onPress={() => handleStagePress(stage)}
                                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                                style={{ paddingHorizontal: 6 }}
                                            >
                                                <Ionicons name="create-outline" size={15} color="#C7C7CC" />
                                            </Bounceable>
                                            <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color="#C7C7CC" />
                                        </Bounceable>

                                        {isExpanded && projects.length > 0 && (
                                            <View style={styles.stageContent}>
                                                {projects.map((p, i) => renderProjectRow(p, i === projects.length - 1))}
                                            </View>
                                        )}
                                        {isExpanded && projects.length === 0 && (
                                            <Text style={styles.emptyHint}>暂无关联项目</Text>
                                        )}
                                        {isExpanded && (
                                            <Bounceable
                                                contentStyle={styles.addProjectBtn}
                                                onPress={() => handleAddProjectToStage(stage.id)}
                                               
                                            >
                                                <Ionicons name="add" size={14} color="#8E8E93" />
                                                <Text style={styles.addProjectText}>添加项目</Text>
                                            </Bounceable>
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
                                        <Bounceable
                                            onPress={handleAddOrphanProject}
                                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                            style={{ marginLeft: 'auto' }}
                                        >
                                            <Ionicons name="add-circle-outline" size={18} color="#C7C7CC" />
                                        </Bounceable>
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
                        planId={goal.id}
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

const getStyles = (ac) => StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', justifyContent: 'flex-end' },
    container: { backgroundColor: ac.pageBg, borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    headerTitle: { fontSize: 17, fontWeight: '600' },
    content: { flex: 1, paddingHorizontal: 20 },
    scrollContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20 },

    // Premium Card - 统一样式
    card: {
        backgroundColor: ac.cardBg,
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        shadowColor: ac.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: ac.cardBorder
    },
    divider: { height: 1, backgroundColor: ac.cardBorder, marginVertical: 16 },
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
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    goalTitle: { fontSize: 24, fontWeight: '700', color: ac.text1, flex: 1, marginRight: 10, letterSpacing: -0.5 },

    statusPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
    statusText: { fontSize: 12, fontWeight: '700' },

    thoughtsContainer: { backgroundColor: '#FFF9F0', borderRadius: 12, padding: 14 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, color: '#DC863B', fontWeight: '700' },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24 },

    // Date Section
    dateSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    iconBox: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    dateTextMain: { fontSize: 15, fontWeight: '600' },
    timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
    timeBadgeText: { fontSize: 12, fontWeight: '700' },

    sectionLabel: { fontSize: 13, color: ac.text3, fontWeight: '600' },
    percentText: { fontSize: 18, color: ac.text1, fontWeight: '700' },
    progressBarBg: { height: 10, backgroundColor: ac.divider, borderRadius: 5, overflow: 'hidden', marginTop: 4, marginBottom: 8 },
    progressBarFill: { height: '100%', borderRadius: 5 },
    progressDetailText: { fontSize: 12, color: ac.text3, textAlign: 'right' },

    sectionHeader: { fontSize: 20, fontWeight: '700', color: ac.text1 },
    countBadge: { marginLeft: 8, backgroundColor: ac.divider, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
    countText: { fontSize: 12, fontWeight: '700', color: ac.text3 },
    planSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    planSectionTitle: { flex: 1, fontSize: 16, fontWeight: '700', marginLeft: 8 },

    emptyContainer: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { fontSize: 15, fontWeight: '500' },

    // ── GlassCard styles now in @shared/components/ui/GlassCard ──

    // ── Section Header（与首页一致）──
    // sectionHeader: {
    //     flexDirection: 'row',
    //     alignItems: 'center',
    //     paddingHorizontal: 4,
    //     marginBottom: 8,
    //     marginTop: 4,
    // },
    // sectionLabel: {
    //     fontSize: 13,
    //     fontWeight: '600',
    //     color: '#6B7280',
    // },

    // ── Thoughts ──
    thoughtsTouchable: { paddingVertical: 10 },
    // thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    thoughtsIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: '#FFB84D', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    thoughtsLabel: { fontSize: 15, color: ac.text1, fontWeight: '600' },
    thoughtsBody: { fontSize: 14, color: ac.text2, lineHeight: 22 },
    thumbImg: { width: 52, height: 52, borderRadius: 12, marginRight: 8, backgroundColor: ac.divider },

    // ── Stage ──
    stageHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    stageTitle: { fontSize: 15, fontWeight: '600', color: ac.text1 },
    stageDate: { fontSize: 11, color: ac.text3, marginTop: 3 },
    stageContent: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ac.cardBorder, paddingTop: 4 },

    // ── Project Row ──
    projectRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ac.cardBorder },
    projectIconWrap: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: ac.divider },
    projectInfo: { flex: 1, marginHorizontal: 12 },
    projectTitle: { fontSize: 14, fontWeight: '600', color: ac.text1 },
    progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    progressBg: { flex: 1, height: 3, backgroundColor: ac.cardBorder, borderRadius: 2, overflow: 'hidden', marginRight: 8 },
    progressFill: { height: '100%', borderRadius: 2, backgroundColor: ac.text1 },
    projectStats: { fontSize: 11, color: ac.text3, fontWeight: '600', fontVariant: ['tabular-nums'] },

    // ── Add Project ──
    addProjectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ac.cardBorder },
    addProjectText: { fontSize: 13, color: ac.text2, fontWeight: '600', marginLeft: 4 },

    // ── Empty ──
    emptyHint: { fontSize: 13, color: ac.text3, textAlign: 'center', paddingVertical: 14 },
    emptyStageBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20, borderRadius: 16, borderWidth: 1.5, borderColor: ac.cardBorder, borderStyle: 'dashed', marginBottom: 16 },
    emptyStageText: { fontSize: 13, color: ac.text2, marginLeft: 6, fontWeight: '500' },

    // ── Root Thought ──
    rootThoughtCard: {
        backgroundColor: ac.divider,
        borderRadius: 12,
        padding: 12,
        marginBottom: 4,
    },
    rootThoughtTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: ac.text1,
        marginBottom: 4,
    },
    rootThoughtSnippet: {
        fontSize: 12,
        color: ac.text3,
        lineHeight: 18,
    },
});

export default React.memo(VisionDetailModal);
