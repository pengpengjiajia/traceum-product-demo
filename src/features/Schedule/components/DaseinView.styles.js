import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: 16,
        paddingTop: 0,
        paddingBottom: 40,
    },

    // ===== 装饰光斑 =====
    glowSpot1: {
        position: 'absolute',
        top: -40,
        right: -60,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(0, 122, 255, 0.08)',
    },
    glowSpot2: {
        position: 'absolute',
        top: 200,
        left: -80,
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: 'rgba(236, 72, 153, 0.06)',
    },

    // ===== Hero Section: 时间锚点 =====
    heroSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 6,
        paddingTop: 4,
        paddingBottom: 4,
    },
    heroDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    heroDateLeft: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    heroDayText: {
        fontSize: 48,
        fontWeight: '300',
        color: '#111111',
        letterSpacing: -2,
        includeFontPadding: false,
    },
    heroDateMeta: {
        marginLeft: 8,
        paddingBottom: 6,
    },
    heroWeekdayText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111111',
        letterSpacing: 0.2,
    },
    heroMonthText: {
        fontSize: 12,
        color: '#8E8E93',
        fontWeight: '500',
        marginTop: 2,
    },

    // ===== 毛玻璃统计卡片 (Glass Stats Card) =====
    statsCardWrap: {
        marginHorizontal: 4,
        marginBottom: 8,
    },
    statsCardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingVertical: 10,
    },
    statColItem: {
        flex: 1,
        alignItems: 'center',
    },
    statColIconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        gap: 4,
    },
    statColLabel: {
        fontSize: 10,
        fontWeight: '500',
        color: '#999999',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },
    statColVal: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 20,
        color: '#2C2C2E',
        letterSpacing: -0.2,
        fontVariant: ['tabular-nums'],
    },
    statColUnit: {
        fontSize: 11,
        fontWeight: '500',
        color: '#B0B0B5',
    },
    statColDivider: {
        width: StyleSheet.hairlineWidth,
        height: 16,
        backgroundColor: 'rgba(0,0,0,0.06)',
    },

    // ===== 愿景连接 · 耳语 (Vision Whisper) =====
    visionWhisperWrap: {
        paddingHorizontal: 12,
        paddingTop: 2,
        paddingBottom: 4,
        gap: 2,
    },
    visionWhisperText: {
        fontSize: 11,
        fontWeight: '400',
        color: '#999999',
        letterSpacing: 0.1,
    },
    visionWhisperName: {
        fontWeight: '600',
    },


    // WeekStrip styles moved to ./WeekStrip.js




    // ===== 毛玻璃卡片 =====
    card: {
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(0, 0, 0, 0.08)',
    },
    cardInner: {
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    cardAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },

    // ===== 强化的分区标题 (Section Headers) =====
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
        marginBottom: 8,
        paddingHorizontal: 6,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111111',
        letterSpacing: 0.5,
    },
    sectionActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    sectionBtn: {
        padding: 6,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.04)',
    },
    // ===== 横向 Tab 栏 =====
    tabBar: {
        marginTop: 8,
        marginBottom: 4,
    },
    tabBarContent: {
        paddingHorizontal: 2,
        gap: 8,
    },
    tabPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.02)',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'transparent',
    },
    tabDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        maxWidth: 100,
    },
    tabCount: {
        fontSize: 11,
        fontWeight: '600',
        color: '#8E8E93',
        marginLeft: 5,
    },
    pager: {
        marginTop: 8,
    },
    // ===== 分组头（目标作为组头） =====
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        marginTop: 6,
        marginBottom: 4,
    },
    groupAccent: {
        width: 3,
        height: 18,
        borderRadius: 2,
        marginRight: 10,
    },
    groupTitle: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 15,
        color: '#111111',
        flex: 1,
    },
    groupCount: {
        fontSize: 12,
        fontWeight: '600',
        color: '#8E8E93',
        marginRight: 6,
    },
    // ===== 子项卡片 =====
    subCard: {
        paddingVertical: 12,
    },
    subCardBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },
    subCardTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#111111',
        lineHeight: 20,
    },
    subCardMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    subCardMetaText: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
    // ===== 面包屑 =====
    breadcrumbRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    breadcrumbDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginRight: 6,
    },
    breadcrumbText: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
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

    // ===== 行动行 =====
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
    },
    emptyCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: StyleSheet.hairlineWidth * 2.5,
        borderColor: 'rgba(0,0,0,0.15)',
    },

    // 时间列
    timeCol: {
        width: 48,
        alignItems: 'flex-end',
        paddingRight: 8,
    },
    timeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#8E8E93',
        fontVariant: ['tabular-nums'],
        letterSpacing: 0.2,
    },
    durationText: {
        fontSize: 10,
        fontWeight: '400',
        color: '#AEAEB2',
        fontVariant: ['tabular-nums'],
        marginTop: 1,
    },
    timeDot: {
        fontSize: 18,
        color: '#D1D1D6',
        lineHeight: 20,
    },

    // 彩色竖条 (极细，2px，仅线索)
    bar: {
        width: 2,
        alignSelf: 'stretch',
        borderRadius: 1,
        marginRight: 10,
        marginVertical: 4,
        opacity: 0.75,
    },

    // 内容体
    actionBody: {
        flex: 1,
        justifyContent: 'center',
    },
    actionTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#111111',
        lineHeight: 20,
        letterSpacing: -0.3,
    },
    actionTitleDone: {
        textDecorationLine: 'line-through',
        color: '#AEAEB2',
    },

    // 标签 pill — 改为细线边框风格
    tag: {
        alignSelf: 'flex-start',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginTop: 3,
        borderWidth: 1,
    },
    tagLabel: {
        fontSize: 10,
        fontWeight: '600',
        opacity: 0.85,
    },

    // ===== 仪表盘 Hero Numbers =====
    heroNumber: {
        fontSize: 34, // Massive Numbers
        fontWeight: '800',
        color: '#111111',
        letterSpacing: -1.5, // Tightly kerned
        fontVariant: ['tabular-nums'],
    },
    heroUnit: {
        fontSize: 14,
        fontWeight: '600',
        color: '#8E8E93',
    },
    heroLabel: {
        fontSize: 10, // Microscopic labels
        fontWeight: '600',
        color: '#8E8E93',
        letterSpacing: 0.5, // Spaced out
        textTransform: 'uppercase',
        marginTop: 2,
    },

    // 今日专注入口
    focusEntry: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 122, 255, 0.06)',
        paddingLeft: 4,
        paddingRight: 12,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 6,
    },
    focusEntryPlayDot: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
        elevation: 2,
    },
    focusEntryLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.3,
    },
    focusEntryDivider: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(0, 122, 255, 0.25)',
    },
    focusEntryTime: {
        fontSize: 14,
        fontWeight: '800',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.3,
    },

    // 打卡
    checkHit: {
        width: 32,
        alignItems: 'center',
        justifyContent: 'center',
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
    thoughtTime: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '400',
    },
    thoughtSub: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 2,
        lineHeight: 16,
    },

    // ===== 最近沉思 — Pile 头部 =====
    pileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 10,
        marginBottom: 6,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    pileIconWrap: {
        width: 30,
        height: 30,
        borderRadius: 9,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 3,
    },
    pileTitle: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 16,
        color: '#111111',
        letterSpacing: -0.2,
    },
    pileBadge: {
        backgroundColor: 'rgba(0, 122, 255, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    pileBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#007AFF',
    },

    // ===== 最近沉思 — 迷你卡片 =====
    thoughtMiniCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 122, 255, 0.04)',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 10,
        marginTop: 6,
    },
    thoughtDotNew: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'rgba(0, 122, 255, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitleNew: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111111',
        letterSpacing: -0.1,
    },
    thoughtSubNew: {
        fontSize: 12,
        color: '#666666',
        marginTop: 3,
        lineHeight: 16,
    },
    thoughtTimestamp: {
        fontSize: 10,
        color: '#8E8E93',
        marginTop: 3,
        fontWeight: '400',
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
        borderRadius: 32,
        backgroundColor: 'rgba(0,0,0,0.03)',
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
    tcCard: {
        flexDirection: 'row',
        borderRadius: 16, // Reduced from 20
        backgroundColor: 'rgba(255, 255, 255, 0.65)',
        marginBottom: 8, // Reduced from 10
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.8)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
        elevation: 1,
    },
    tcAccent: {
        display: 'none', // Remove the heavy blue left border
    },
    tcBody: {
        flex: 1,
        paddingHorizontal: 12, // Reduced from 16
        paddingTop: 12, // Reduced from 16
        paddingBottom: 12, // Reduced from 16
    },
    tcBreadcrumb: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    tcBreadcrumbDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#007AFF',
        marginRight: 6,
    },
    tcBreadcrumbText: {
        fontSize: 11,
        color: '#007AFF',
        fontWeight: '500',
        letterSpacing: 0.2,
    },
    tcTitle: {
        fontFamily: 'NotoSerifSC_700Bold', // Serif for named thoughts
        fontSize: 15, // Reduced from 17
        color: '#111111',
        letterSpacing: 0.2,
        marginBottom: 4, // Reduced from 6
    },
    tcContentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 4, // Reduced from 6
        paddingLeft: 0, // removed indent
    },
    tcContentText: {
        fontSize: 12, // Reduced from 13
        color: '#666666',
        lineHeight: 18, // Reduced from 20
        marginLeft: 6,
        flex: 1,
    },
    tcFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10, // Reduced from 12
    },
    tcTimeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    tcTimeText: {
        fontSize: 10, // Typography extreme contrast
        color: '#8E8E93',
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },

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
        backgroundColor: 'rgba(255,255,255,0.88)',
        borderColor: 'rgba(255,255,255,1)',
        shadowColor: '#002B5B',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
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

    // ===== Empty Pile State =====
    emptyPilePrompt: {
        alignItems: 'center',
        paddingVertical: 20,
        gap: 6,
    },
    emptyPileText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#007AFF',
    },
    emptyPileSub: {
        fontSize: 12,
        color: '#8E8E93',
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
    goalRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 14,
    },
    progressWrap: {
        position: 'relative',
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressCenter: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressNum: {
        fontSize: 11,
        fontWeight: '700',
    },
    goalInfo: {
        flex: 1,
        marginLeft: 12,
    },
    goalTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#111111',
        letterSpacing: -0.2,
    },
    goalMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 8,
    },
    goalChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(0,0,0,0.03)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    goalChipText: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
    goalMeta: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 2,
    },

    // ===== 独立项目/行动 =====
    standaloneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 11,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
    },
    saIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    standaloneTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#111111',
    },
    saSubtext: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '400',
    },
    titleDone: {
        textDecorationLine: 'line-through',
        color: '#8E8E93',
    },
    streakBadge: {
        fontSize: 11,
        color: '#007AFF',
        fontWeight: '600',
    },

    // ===== 空状态 =====
    empty: {
        alignItems: 'center',
        paddingVertical: 36, // Huge breathing room
    },
    emptyText: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 14,
        color: '#A1A1A6',
        marginTop: 16,
        letterSpacing: 1.2,
    },

    // ── Extracted inline styles ──

    // Layout
    flex1: { flex: 1 },
    heightSpacer100: { height: 100 },

    // ActionRow
    actionRowBounceable: { flex: 1, marginRight: 4 },
    checkBtnArea: { paddingVertical: 4, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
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

    // StandaloneRow
    saBodyWrap: { flex: 1, marginLeft: 10 },
    saMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 8 },

    // Header bar
    headerBar: {
        flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
        paddingHorizontal: 8, paddingTop: 0, marginTop: -10, paddingBottom: 4,
    },
    headerBaselineRow: { flexDirection: 'row', alignItems: 'baseline' },
    headerMonth: { fontSize: 38, fontFamily: 'NotoSerifSC_700Bold', color: '#1C1C1E', letterSpacing: -1, includeFontPadding: false },
    headerMonthUnit: { fontSize: 15, fontFamily: 'NotoSerifSC_700Bold', color: '#1C1C1E', marginLeft: 2, marginBottom: 4 },
    headerMonthEng: { fontSize: 11, fontWeight: '700', color: '#A1A1A6', marginLeft: 6, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },

    // Energy / Diary side-by-side
    dualCardRow: { flexDirection: 'row', gap: 8, marginBottom: 10, alignItems: 'stretch' },
    glassCardFlex: { flex: 1, marginBottom: 0 },
    cardBounceableFlex: { paddingVertical: 4, flex: 1 },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    cardIconMr4: { marginRight: 4 },
    cardHeaderLabel: { fontSize: 11, fontWeight: '700', color: '#666666', letterSpacing: 0.3 },
    energyEmptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
    energyEmptyText: { fontSize: 11, color: '#AEAEB2', marginTop: 6, textAlign: 'center', lineHeight: 16 },
    diaryPreviewText: { fontSize: 12, color: '#8E8E93', lineHeight: 18, fontStyle: 'italic' },

    // GlassCard overrides
    glassCardNoPadH: { paddingHorizontal: 0 },

    // Panorama goal card (next-action)
    nextActionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, opacity: 0.8 },
    nextActionDot: { width: 4, height: 4, borderRadius: 2, marginRight: 6 },
    nextActionText: { fontSize: 11, color: '#636366', flex: 1 },
    progressRingWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    progressRingLabel: { position: 'absolute', fontSize: 10, fontWeight: '700', fontVariant: ['tabular-nums'] },
    stageIconMr3: { marginRight: 3 },

    // Linked Thoughts section inline
    sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 8 },
    sectionLabel: { fontSize: 13, fontWeight: '700', color: '#1C1C1E', letterSpacing: 0.3 },
    ltIconMr5: { marginRight: 5 },
    ltGroupPadY: { paddingVertical: 8 },
    ltGroupHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    ltGroupLabel: { fontSize: 11, color: '#8E8E93', fontWeight: '500', marginLeft: 4 },
    ltBodyFlex: { flex: 1, marginLeft: 10 },
    ltPileTabScroll: { marginBottom: 12 },
    ltPileTabContent: { paddingHorizontal: 20, gap: 6 },
    ltSettingsBtn: { marginRight: 10 },
    ltPickerScroll: { maxHeight: 360 },
    ltPickerEmpty: { textAlign: 'center', color: '#8E8E93', paddingVertical: 30, fontSize: 14 },
    ltPickerBodyWrap: { flex: 1, marginLeft: 10 },
    ltGlassCardMh20: { marginHorizontal: 20 },
});

// ── Tidal Flow 潮汐流样式 ──
export const tidalStyles = StyleSheet.create({
    timelineCol: { width: 20, alignItems: 'center', alignSelf: 'stretch' },
    timelineLineTop: { flex: 1, width: 1.5, backgroundColor: '#E5E5EA', alignSelf: 'center' },
    timelineLineBottom: { flex: 1, width: 1.5, backgroundColor: '#E5E5EA', alignSelf: 'center' },
    timelineDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#C7C7CC' },
    nowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingLeft: 2 },
    nowDotOuter: { width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(0, 122, 255, 0.15)', alignItems: 'center', justifyContent: 'center' },
    nowDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#007AFF' },
    nowLine: { flex: 1, height: 1.5, backgroundColor: '#007AFF', opacity: 0.3, marginLeft: 4 },
    nowLabel: { fontSize: 10, fontWeight: '600', color: '#007AFF', marginLeft: 6, fontVariant: ['tabular-nums'], letterSpacing: 0.3 },
    untimedSection: { marginTop: 4 },
    untimedDivider: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 },
    untimedDividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(0,0,0,0.08)' },
    untimedDividerText: { fontSize: 10, fontWeight: '600', color: '#AEAEB2', marginHorizontal: 10, letterSpacing: 1 },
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
    container: { marginTop: 24, marginBottom: 20 },
    dividerZone: { alignItems: 'center', marginBottom: 20 },
    dividerLine: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D1D1D6' },
    heroHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, paddingHorizontal: 2 },
    heroTitle: { fontSize: 22, fontWeight: '800', color: '#1C1C1E', letterSpacing: -0.5 },
    heroSubtitle: { fontSize: 13, fontWeight: '500', color: '#8E8E93', marginTop: 2 },
    viewAllBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C1C1E', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, gap: 2 },
    viewAllText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
    goalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.65)', marginBottom: 8, paddingVertical: 16, paddingRight: 14, overflow: 'hidden' },
    goalAccent: { width: 4, height: 36, borderTopRightRadius: 4, borderBottomRightRadius: 4, marginRight: 14 },
    goalBody: { flex: 1 },
    goalTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E', letterSpacing: -0.3, marginBottom: 5 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stageBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 6 },
    stageBadgeText: { fontSize: 11, fontWeight: '600' },
    projectCount: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
});

export default styles;
