import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: 24, // ★ 全局神圣 24px 基准线
        paddingTop: 8,
        paddingBottom: 40,
    },

    // ===== 综合概览卡片 (Overview Card) =====
    overviewCard: {
        borderRadius: 20,
        paddingTop: 16,
        paddingBottom: 4,
        paddingHorizontal: 0,
        marginBottom: 24,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150, 150, 150, 0.12)',
        shadowColor: '#1C1C1E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },

    // ===== 强化的分区标题 (Section Headers) =====
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 16,
        marginBottom: 10,
        paddingHorizontal: 0,
    },
    sectionTitle: {
        fontSize: 25,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: 0,
    },
    // ===== 面包屑 =====
    seeAll: {
        fontSize: 10,
        color: '#007AFF',
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },

    // ===== 通用分隔线 =====
    rowBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },

    // ── 行动整体容器：柔白大气层面板，创造时间流的深度感 ──
    actionsContainer: {
        overflow: 'visible',
        paddingVertical: 12,
    },

    // ── 行动行（容器内的列表项，无独立阴影/边框） ──
    actionRowBounceable: {
        marginBottom: 0,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        minHeight: 48,
        position: 'relative',
        overflow: 'visible',
    },

    // ── 行动卡片（实体悬浮架构：取代全局白板的新焦点容器） ──
    actionCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 9,       // ACTION_DOT_CENTER(20) - title_lineHeight/2(11) = 9 → 标题中心对齐圆点
        paddingBottom: 12,
        paddingLeft: 12,
        paddingRight: 8,
        borderRadius: 20,
    },
    actionCardActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 4,
    },

    // ── 行动之间的分割线 ──
    actionDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(0,0,0,0.06)',
        marginLeft: 44,  // RAIL_W
        marginRight: 0,
    },
    timeCol: {
        width: 44,  // RAIL_W（时间文字 + 轴线合并列）
        alignItems: 'flex-end',
        paddingRight: 8,
    },
    timeText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8E8E93',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.2,
    },
    durationText: {
        fontSize: 10,
        fontWeight: '400',
        color: '#C7C7CC',
        fontVariant: ['tabular-nums'],
        marginTop: 6, // 拉开与主时间的微距
    },
    timeDot: {
        fontSize: 18,
        color: '#E5E5EA',
        lineHeight: 20,
    },

    // 彩色竖条 (灵魂色线索，2px)
    bar: {
        width: 2,
        alignSelf: 'stretch',
        borderRadius: 9999,
        marginRight: 10,
        marginVertical: 4,
        overflow: 'visible',
        zIndex: 1,
    },

    // 内容体
    actionBody: {
        flex: 1,
        justifyContent: 'center',
    },
    actionTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        lineHeight: 22,
        letterSpacing: -0.3,
    },
    actionTitleDone: {
        opacity: 0.4,
    },

    // 标签 pill — 改为细线边框风格
    tag: {
        alignSelf: 'flex-start',
        borderRadius: 8,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginTop: 3,
        borderWidth: StyleSheet.hairlineWidth,
    },
    tagLabel: {
        fontSize: 9,
        fontWeight: '500',
        letterSpacing: 0.2,
    },

    // ===== 想法行（关联想法仍用） =====
    thoughtRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 11,
    },
    thoughtDot: {
        width: 28,
        height: 28,
        borderRadius: 20,
        backgroundColor: 'rgba(0, 122, 255, 0.10)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
        flex: 1,
        marginRight: 8,
    },
    thoughtSub: {
        fontSize: 13,
        color: '#8E8E93',
        marginTop: 2,
        lineHeight: 16,
    },

    // ===== 强化的空状态 (Enhanced Empty State) =====
    emptyCard: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
        paddingHorizontal: 20,
        backgroundColor: 'rgba(255,255,255,0.4)',
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: 'rgba(0,0,0,0.06)',
        borderStyle: 'dashed',
        marginHorizontal: 4,
        marginBottom: 20,
    },
    emptyIconWrap: {
        width: 64,
        height: 64,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1C1C1E',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    emptySubtitle: {
        fontSize: 15,
        color: '#8E8E93',
        lineHeight: 20,
        textAlign: 'center',
        marginBottom: 24,
    },
    emptyCtaBtn: {
        backgroundColor: '#1C1C1E',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 20,
    },
    emptyCtaText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    }, // ===== Independent Thought Cards =====

    // ===== Pile Pill Tabs =====
    pilePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.45)',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.6)',
    },
    pilePillActive: {
        backgroundColor: '#FFFFFF',
        borderColor: 'rgba(0,0,0,0.06)',
        // 聚光灯效果：中性色阴影，内外背景统一
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    pilePillText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        maxWidth: 100,
        letterSpacing: -0.1,
    },
    pilePillTextActive: {
        color: '#1C1C1E',
        fontWeight: '700',
    },
    pilePillCountBadge: {
        marginLeft: 6,
        backgroundColor: 'rgba(0,0,0,0.04)',
        borderRadius: 8,
        paddingHorizontal: 5,
        paddingVertical: 1,
        minWidth: 18,
        alignItems: 'center',
    },
    pilePillCountBadgeActive: {
        backgroundColor: 'rgba(0,122,255,0.10)',
    },
    pilePillCount: {
        fontSize: 10,
        fontWeight: '700',
        color: '#B0B0B5',
        fontVariant: ['tabular-nums'],
    },

    // ===== Picker Modal =====
    pickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
        justifyContent: 'flex-end',
    },
    pickerSheet: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 30,
    },
    pickerHandle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#E5E5EA',
        alignSelf: 'center',
        marginBottom: 16,
    },
    pickerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 4,
    },
    pickerSub: {
        fontSize: 13,
        color: '#8E8E93',
        marginBottom: 16,
    },
    pickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },
    pickerCheck: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: '#E5E5EA',
        alignItems: 'center',
        justifyContent: 'center',
    },
    pickerCheckActive: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
        // 聚光灯铁律：shadowColor = backgroundColor
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.45,
        shadowRadius: 10,
        elevation: 4,
    },
    pickerRowTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    pickerRowCount: {
        fontSize: 13,
        color: '#8E8E93',
        marginTop: 2,
    },
    pickerDone: {
        backgroundColor: '#007AFF',
        borderRadius: 20,
        paddingVertical: 13,
        alignItems: 'center',
        marginTop: 16,
        // 聚光灯铁律：shadowColor = backgroundColor
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.40,
        shadowRadius: 12,
        elevation: 4,
    },
    pickerDoneText: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFF',
    },

    // ===== 目标卡片 =====
    goalCard: {
        flexDirection: 'row',
        marginBottom: 2,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
        overflow: 'hidden',
    },
    goalAccent: {
        width: 3,
        borderRadius: 1.5,
        marginVertical: 10,
    },
    goalTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },

    // Layout
    flex1: { flex: 1 },
    heightSpacer100: { height: 100 },

    // ActionRow
    actionRowBounceable: { flex: 1, marginRight: 4 },
    // ── 情绪选择器 ──
    moodPickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        paddingHorizontal: 4,
    },
    moodBtn: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    moodEmoji: {
        fontSize: 18,
    },

    // Header bar
    headerBar: {
        flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 0, paddingBottom: 8,
    },
    headerBaselineRow: { flexDirection: 'row', alignItems: 'baseline' },
    headerMonth: { fontSize: 25, fontWeight: '600', color: '#1C1C1E', letterSpacing: 0, includeFontPadding: false },
    headerMonthUnit: { fontSize: 15, color: '#1C1C1E', marginLeft: 2, marginBottom: 4 },
    headerMonthEng: { fontSize: 11, fontWeight: '700', color: '#A1A1A6', marginLeft: 6, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },

    // 晨曦区域（一日之形 + 语句）
    dawnRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 12,
        gap: 8,
    },
    dawnSentence: {
        flex: 1,
        fontSize: 13,
        color: '#8E8E93',
        letterSpacing: 0.2,
    },

    // ===== 规划紧凑入口 =====
    planEntryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginHorizontal: 4,
        marginTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(0,0,0,0.06)',
    },
    planEntryLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    planEntryLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#3C3C43',
    },
    planEntryBadge: {
        backgroundColor: 'rgba(0,0,0,0.04)',
        borderRadius: 10,
        paddingHorizontal: 7,
        paddingVertical: 2,
    },
    planEntryBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#8E8E93',
        fontVariant: ['tabular-nums'],
    },

    // Panorama goal card (next-action)
    nextActionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, opacity: 0.8 },
    nextActionDot: { width: 4, height: 4, borderRadius: 2, marginRight: 6 },
    nextActionText: { fontSize: 11, color: '#8E8E93', flex: 1 },
    progressRingWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    progressRingLabel: { position: 'absolute', fontSize: 10, fontWeight: '700', fontVariant: ['tabular-nums'] },
    stageIconMr3: { marginRight: 3 },

    // Linked Thoughts section inline
    sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 0, marginBottom: 8 },
    sectionLabel: { fontSize: 13, fontWeight: '700', color: '#1C1C1E', letterSpacing: 0.3 },
    ltIconMr5: { marginRight: 5 },
    ltGroupPadY: { paddingVertical: 8 },
    ltGroupHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    ltGroupLabel: { fontSize: 11, color: '#8E8E93', fontWeight: '500', marginLeft: 4 },
    ltBodyFlex: { flex: 1, marginLeft: 10 },
    ltSettingsBtn: { marginLeft: 'auto', paddingLeft: 8, paddingRight: 0 },
    ltPickerScroll: { maxHeight: 360 },
    ltPickerEmpty: { textAlign: 'center', color: '#8E8E93', paddingVertical: 30, fontSize: 15 },
    ltPickerBodyWrap: { flex: 1, marginLeft: 10 },

    // ── 提取的内联样式（P0 性能优化）──
    rowCenter: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    energyFillBase: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 20,
    },
    minutesOverlay: { position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 3 },
    minutesText: { fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
    pastOpacity: { opacity: 0.7 },
    flexSpacer: { flex: 1 },
    panoramaEmptyText: { fontSize: 11, color: '#C7C7CC', marginTop: 4 },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sectionMarginBottom: { marginBottom: 6 },
});

// ── Tidal Flow 潮汐流样式 ──
export const tidalStyles = StyleSheet.create({
    timelineCol: { width: 16, alignItems: 'center', alignSelf: 'stretch' },
    timelineLineTop: { flex: 1, width: 1, backgroundColor: '#E5E5EA', alignSelf: 'center' },
    timelineLineBottom: { flex: 1, width: 1, backgroundColor: '#E5E5EA', alignSelf: 'center' },
    timelineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E5E5EA' },

    maGapText: { fontSize: 9, color: '#E5E5EA', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },


    // ★ 2026-04-06 针线重构存档：
    // nowOverlayRow / nowOverlayLine / nowPillWrapper / nowPillInner /
    // nowPillTime / nowPillDiaryText / nowPillDiaryHint /
    // nowDotGlowOuter / nowDotGlowInner
    // 全部废弃 — 指针已重构为「三层针线」架构。
    // 所有针线样式现内联于 NowPointerOverlay.js 的 StyleSheet.create。
    // 此处不再保留具体样式定义，避免维护时混淆。
});

// ── 打卡完成度选择器样式 ──
export const durationStyles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12 },
    handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },
    label: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginBottom: 4 },
    valueRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: 32 },
    valueNum: { fontSize: 56, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
    valueUnit: { fontSize: 17, fontWeight: '500', color: 'rgba(255,255,255,0.5)', marginLeft: 6 },
    sliderContainer: { height: 48, justifyContent: 'center', marginBottom: 36, position: 'relative' },
    sliderTrackBg: { position: 'absolute', top: 22, left: 0, right: 0, height: 4, backgroundColor: '#3A3A3C', borderRadius: 2 },
    sliderFill: { position: 'absolute', top: 22, left: 0, height: 4, backgroundColor: '#FFFFFF', borderRadius: 2 },
    sliderThumb: { position: 'absolute', top: 14, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', marginLeft: -10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
    confirmBtn: { height: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 20, backgroundColor: '#FFFFFF' },
    confirmBtnText: { fontSize: 17, fontWeight: '700', color: '#000000' },
});

// ── 规划全景入口样式 ──
export const panoramaEntryStyles = StyleSheet.create({
    goalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 20, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.65)', marginBottom: 8, paddingVertical: 16, paddingRight: 14, overflow: 'hidden' },
    goalAccent: { width: 4, height: 36, borderTopRightRadius: 4, borderBottomRightRadius: 4, marginRight: 14 },
    goalBody: { flex: 1 },
    goalTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E', letterSpacing: -0.3, marginBottom: 5 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stageBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 6 },
    stageBadgeText: { fontSize: 11, fontWeight: '600' },
    projectCount: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
});

// ── 内联想法样式（TidalEnergyRow 使用）──
export const thoughtInlineStyles = StyleSheet.create({
    thoughtsArea: { marginTop: 8 },
    thoughtRow: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 6,
    },
    thoughtIcon: { fontSize: 15, marginRight: 6 },
    thoughtTime: { fontSize: 11, color: '#8E8E93', marginRight: 8, fontVariant: ['tabular-nums'] },
    thoughtTitle: { fontSize: 15, fontWeight: '500', color: '#1C1C1E', flex: 1 },
    promptRow: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
        marginTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(0,0,0,0.06)',
    },
    promptIcon: { fontSize: 15, marginRight: 6 },
    promptText: { fontSize: 13, color: '#8E8E93', fontWeight: '500' },
});

export default styles;
