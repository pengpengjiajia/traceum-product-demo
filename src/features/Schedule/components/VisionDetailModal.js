import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, Dimensions } from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';
import { Ionicons } from '@expo/vector-icons';
import TimeRiver from '@shared/components/charts/TimeRiver';
import { getSoulAttribute } from '@shared/theme/constants';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import useVisionDetail from '../hooks/useVisionDetail';

// ── 白板迷你缩略图（与 LinkedThoughtsSection 的 MiniWhiteboard 一致）──
const { width: SCREEN_W } = Dimensions.get('window');
const THUMB_H = 160;
const MINI_CARD_W = 170;

const GoalMiniWhiteboard = React.memo(({ cards = [], groups = [], onPress, isDark }) => {
    if (cards.length === 0 && groups.length === 0) return null;

    const THUMB_W = SCREEN_W - 80; // 卡片内嵌，需要留出内边距

    // 为每张卡片分配坐标 + 预估高度
    const positioned = cards.map((c, idx) => {
        const preview = (c.content || '').replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60);
        let rawX, rawY;
        if (c.board_x != null && c.board_y != null) {
            rawX = c.board_x; rawY = c.board_y;
        } else {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            rawX = col * 200; rawY = row * 180;
        }
        let h = 70;
        if (preview.length > 30) h += 18;
        if (preview.length > 60) h += 14;
        if (c.date) h += 14;
        return { ...c, _x: rawX, _y: rawY, _h: h, _preview: preview };
    });

    // bounding box（含分组框）
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of positioned) {
        if (c._x < minX) minX = c._x;
        if (c._y < minY) minY = c._y;
        if (c._x + MINI_CARD_W > maxX) maxX = c._x + MINI_CARD_W;
        if (c._y + c._h > maxY) maxY = c._y + c._h;
    }
    for (const g of groups) {
        if (g.x < minX) minX = g.x;
        if (g.y < minY) minY = g.y;
        if (g.x + g.width > maxX) maxX = g.x + g.width;
        if (g.y + g.height > maxY) maxY = g.y + g.height;
    }
    if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 400; maxY = 300; }
    const pad = 20;
    const contentW = (maxX - minX) + pad * 2;
    const contentH = (maxY - minY) + pad * 2;
    const scale = Math.min(THUMB_W / contentW, THUMB_H / contentH, 0.6);
    const offsetX = (THUMB_W - contentW * scale) / 2;
    const offsetY = (THUMB_H - contentH * scale) / 2;

    return (
        <Bounceable onPress={onPress}>
            <View style={{
                width: THUMB_W, height: THUMB_H, borderRadius: 20,
                alignSelf: 'center',
                backgroundColor: isDark ? '#2C2C2E' : '#F7F7F9',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.3 : 0.04,
                shadowRadius: 12,
                elevation: 2,
            }}>
                <View style={{ flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: isDark ? '#2C2C2E' : '#F7F7F9' }}>
                    {/* 分组框 */}
                    {groups.map(g => {
                        const sx = (g.x - minX + pad) * scale + offsetX;
                        const sy = (g.y - minY + pad) * scale + offsetY;
                        return (
                            <View key={g.id} style={{
                                position: 'absolute', left: sx, top: sy,
                                width: g.width * scale, height: g.height * scale,
                                borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                                borderStyle: 'dashed', borderRadius: 10 * scale,
                                backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.015)',
                            }}>
                                <Text style={{ fontSize: 8 * scale, color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.25)', fontWeight: '700', padding: 4 * scale }} numberOfLines={1}>{g.title}</Text>
                            </View>
                        );
                    })}
                    {/* 卡片 */}
                    {positioned.map(c => {
                        const sx = (c._x - minX + pad) * scale + offsetX;
                        const sy = (c._y - minY + pad) * scale + offsetY;
                        const w = MINI_CARD_W * scale;
                        const h = c._h * scale;
                        return (
                            <View key={c.id} style={{
                                position: 'absolute', left: sx, top: sy,
                                width: w, height: h,
                                backgroundColor: isDark ? '#3A3A3C' : '#FFFFFF',
                                borderRadius: 8 * scale,
                                borderWidth: StyleSheet.hairlineWidth,
                                borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.02)',
                                overflow: 'hidden',
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: isDark ? 0.2 : 0.05,
                                shadowRadius: 6,
                                elevation: 2,
                            }}>
                                <View style={{ padding: 6 * scale }}>
                                    <Text style={{
                                        fontSize: 10 * scale, fontWeight: '700',
                                        color: isDark ? '#E5E5EA' : '#1C1C1E', lineHeight: 14 * scale,
                                    }} numberOfLines={2}>{c.title || '无题'}</Text>
                                    {c._preview ? (
                                        <Text style={{
                                            fontSize: 8.5 * scale, color: isDark ? '#8E8E93' : '#636366',
                                            lineHeight: 12 * scale, marginTop: 2 * scale,
                                        }} numberOfLines={2}>{c._preview}</Text>
                                    ) : null}
                                </View>
                            </View>
                        );
                    })}
                    {/* 底部计数 */}
                    <View style={{
                        position: 'absolute', bottom: 8, right: 10,
                        backgroundColor: isDark ? 'rgba(60,60,67,0.85)' : 'rgba(255,255,255,0.92)',
                        borderRadius: 999,
                        paddingHorizontal: 10, paddingVertical: 4,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.06,
                        shadowRadius: 6,
                    }}>
                        <Text style={{ fontSize: 10, color: isDark ? '#AEAEB2' : '#3A3A3C', fontWeight: '600' }}>
                            {cards.length} 卡片
                        </Text>
                    </View>
                </View>
            </View>
        </Bounceable>
    );
});
GoalMiniWhiteboard.displayName = 'GoalMiniWhiteboard';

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
        stageThoughts, boardCards, boardGroups,
        goalFocusDaily, goalStreamData,
        toggleStage,
        handleAddStage, handleStagePress, handleStageLongPress,
        handleOpenWhiteboard, handleProjectPress,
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

                            {/* ── 章节 1: 规划空间（白板） ── */}
                            <Bounceable
                                contentStyle={styles.inCardSectionHeader}
                               
                                onPress={handleOpenWhiteboard}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                    <Ionicons name="map-outline" size={13} color="#3C3C43" style={{ marginRight: 5 }} />
                                    <Text style={styles.sectionLabel}>规划空间</Text>
                                </View>
                                    <Ionicons name="chevron-forward" size={16} color={ac.text3} />
                            </Bounceable>

                            {boardCards.length > 0 ? (
                                <GoalMiniWhiteboard
                                    cards={boardCards}
                                    groups={boardGroups}
                                    onPress={handleOpenWhiteboard}
                                    isDark={ac.isDark}
                                />
                            ) : (
                                <Bounceable
                                   
                                    onPress={handleOpenWhiteboard}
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
                                </Bounceable>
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

    // ── Board Preview Empty ──
    emptyBoardPreview: {
        height: 120,
        borderRadius: 20,
        backgroundColor: ac.divider,
        borderWidth: 1,
        borderColor: ac.cardBorder,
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
        backgroundColor: ac.text3,
    },
});

export default React.memo(VisionDetailModal);
