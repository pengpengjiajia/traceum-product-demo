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
        borderRadius: 24,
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
        fontSize: 24,
        fontFamily: 'NotoSerifSC_700Bold',
        fontWeight: '800',
        color: '#111111',
        letterSpacing: -0.3,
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

    // ── 行动整体容器（内层，不再独立成卡片 — 由外层 当下卡片 统一包裹） ──
    actionsContainer: {
        overflow: 'visible',
        paddingVertical: 4,
    },

    // ── 行动行（容器内的列表项，无独立阴影/边框） ──
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingLeft: 0,  // 左对齐 24px 神圣基准线
        paddingRight: 14,
        overflow: 'visible',
    },

    // ── 行动之间的分割线 ──
    actionDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(0,0,0,0.06)',
        marginLeft: 52,  // 对齐 timeCol 宽度
        marginRight: 0,
    },
    timeCol: {
        width: 52,
        alignItems: 'flex-end',
        paddingRight: 12,
    },
    timeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#8E8E93',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.3,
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
        color: '#D1D1D6',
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
        fontSize: 16,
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
        borderRadius: 14,
        backgroundColor: 'rgba(0, 122, 255, 0.10)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#111111',
        flex: 1,
        marginRight: 8,
    },
    thoughtSub: {
        fontSize: 12,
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
        borderRadius: 24,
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
        color: '#111111',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#8E8E93',
        lineHeight: 20,
        textAlign: 'center',
        marginBottom: 24,
    },
    emptyCtaBtn: {
        backgroundColor: '#111111',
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
        borderRadius: 14,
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
        backgroundColor: '#D1D5DB',
        alignSelf: 'center',
        marginBottom: 16,
    },
    pickerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#111111',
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
        borderColor: '#D1D5DB',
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
        color: '#111111',
    },
    pickerRowCount: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 2,
    },
    pickerDone: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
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
        fontSize: 16,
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
        color: '#111111',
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
    headerMonth: { fontSize: 38, fontFamily: 'NotoSerifSC_700Bold', color: '#1C1C1E', letterSpacing: -1, includeFontPadding: false },
    headerMonthUnit: { fontSize: 15, fontFamily: 'NotoSerifSC_700Bold', color: '#1C1C1E', marginLeft: 2, marginBottom: 4 },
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
    nextActionText: { fontSize: 11, color: '#636366', flex: 1 },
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
    ltPickerEmpty: { textAlign: 'center', color: '#8E8E93', paddingVertical: 30, fontSize: 14 },
    ltPickerBodyWrap: { flex: 1, marginLeft: 10 },

    // ── 提取的内联样式（P0 性能优化）──
    rowCenter: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    energyFillBase: {
        position: 'absolute', left: 0, top: 0, bottom: 0,
        borderRadius: 14, zIndex: 0,
    },
    minutesOverlay: { position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 3 },
    minutesText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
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
    timelineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D1D1D6' },

    maGapText: { fontSize: 9, color: '#D1D1D6', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
    // ── 灵犀轻语（融入时间轴） ──
    lingxiWhisper: {
        flexDirection: 'row',
        alignItems: 'stretch',
        paddingVertical: 8,
        paddingRight: 8,
    },
    lingxiWhisperText: {
        flex: 1,
        fontSize: 11,
        color: '#AEAEB2',
        fontFamily: 'NotoSerifSC_700Bold',
        lineHeight: 16,
        letterSpacing: 0.2,
    },

    nowOverlayRow: {
        position: 'absolute',
        left: 0,
        right: 0,
        flexDirection: 'row',   // 圆点在左，线居中，药丸在右
        alignItems: 'center',
        // 圆点对齐铁律： timeCol(52) + axisCol中心(10) - dotRadius(7) = 55px
        paddingLeft: 55,
        height: 36,
        marginTop: -18,
        zIndex: 10,
        overflow: 'visible',
    },
    nowOverlayLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(240, 184, 64, 0.4)', // 灵魂色金黄，克制透明度
        marginLeft: -4, // 稍微嵌入圆点
        // 聚光灯光晕 — shadowColor = backgroundColor（铁律）
        shadowColor: '#F0B840',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
        elevation: 2,
    },
    nowPillWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 14,
        overflow: 'hidden',
        // 内发光 Rim Light: 顶部白边，底部暗边
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255, 255, 255, 0.6)',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
        borderLeftWidth: StyleSheet.hairlineWidth,
        borderLeftColor: 'rgba(255, 255, 255, 0.2)',
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: 'rgba(255, 255, 255, 0.2)',
    },
    nowPillInner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(255,255,255,0.15)', // 洗底
    },
    nowPillTime: {
        fontSize: 12,
        fontWeight: '700',
        color: '#D4960A',
        fontVariant: ['tabular-nums'],
        letterSpacing: 0.3,
    },
    nowPillDiaryText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#D4960A',
        marginLeft: 6,
    },
    nowPillDiaryHint: {
        fontSize: 11,
        fontWeight: '500',
        color: '#D4960A',
        opacity: 0.7,
        fontStyle: 'italic',
        marginLeft: 6,
    },
    // 发光的时间轴断点 — Breathing Dot (6px 实心 + 14px 呼吸光晕)
    nowDotGlowOuter: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: 'rgba(240, 184, 64, 0.3)', // 光晕
        alignItems: 'center',
        justifyContent: 'center',
    },
    nowDotGlowInner: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#F0B840',
        shadowColor: '#F0B840',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 6,
    },
});

// ── 打卡完成度选择器样式 ──
export const durationStyles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12 },
    handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },
    label: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginBottom: 4 },
    valueRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: 32 },
    valueNum: { fontSize: 56, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
    valueUnit: { fontSize: 16, fontWeight: '500', color: 'rgba(255,255,255,0.5)', marginLeft: 6 },
    sliderContainer: { height: 48, justifyContent: 'center', marginBottom: 36, position: 'relative' },
    sliderTrackBg: { position: 'absolute', top: 22, left: 0, right: 0, height: 4, backgroundColor: '#3A3A3C', borderRadius: 2 },
    sliderFill: { position: 'absolute', top: 22, left: 0, height: 4, backgroundColor: '#FFFFFF', borderRadius: 2 },
    sliderThumb: { position: 'absolute', top: 14, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', marginLeft: -10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
    confirmBtn: { height: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 16, backgroundColor: '#FFFFFF' },
    confirmBtnText: { fontSize: 16, fontWeight: '700', color: '#000000' },
});

// ── 规划全景入口样式 ──
export const panoramaEntryStyles = StyleSheet.create({
    goalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 16, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.65)', marginBottom: 8, paddingVertical: 16, paddingRight: 14, overflow: 'hidden' },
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
    thoughtIcon: { fontSize: 14, marginRight: 6 },
    thoughtTime: { fontSize: 11, color: '#8E8E93', marginRight: 8, fontVariant: ['tabular-nums'] },
    thoughtTitle: { fontSize: 14, fontWeight: '500', color: '#1C1C1E', flex: 1 },
    promptRow: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
        marginTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(0,0,0,0.06)',
    },
    promptIcon: { fontSize: 14, marginRight: 6 },
    promptText: { fontSize: 13, color: '#8E8E93', fontWeight: '500' },
});

export default styles;
