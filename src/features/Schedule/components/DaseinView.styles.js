import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 20,
    },

    // ===== 装饰光斑 =====
    glowSpot1: {
        position: 'absolute',
        top: -40,
        right: -60,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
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

    // ===== 日期头 =====
    dateBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        paddingTop: 4,
    },
    dateLeft: {
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    dateDay: {
        fontSize: 36,
        fontWeight: '200',
        color: '#1C1C1E',
        lineHeight: 40,
        letterSpacing: -1,
    },
    dateMeta: {
        marginLeft: 6,
        paddingBottom: 3,
    },
    dateWeekday: {
        fontSize: 13,
        fontWeight: '500',
        color: '#6B7280',
    },
    dateMonth: {
        fontSize: 11,
        color: '#9CA3AF',
        marginTop: 1,
    },


    // WeekStrip styles moved to ./WeekStrip.js




    // ===== 毛玻璃卡片 =====
    card: {
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.7)',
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

    // ===== 分区标题 =====
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        marginTop: 4,
        paddingHorizontal: 4,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#9CA3AF',
        letterSpacing: 1,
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
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
        borderWidth: 1,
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
        color: '#C7C7CC',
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
        fontSize: 14,
        fontWeight: '700',
        color: '#1C1C1E',
        flex: 1,
    },
    groupCount: {
        fontSize: 12,
        fontWeight: '600',
        color: '#C7C7CC',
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
        color: '#1C1C1E',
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
        color: '#9CA3AF',
        fontWeight: '500',
    },
    seeAll: {
        fontSize: 12,
        color: '#6366F1',
        fontWeight: '500',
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
    },
    emptyCircle: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: '#D1D1D6',
    },

    // 时间列
    timeCol: {
        width: 52,
        alignItems: 'flex-end',
        paddingRight: 8,
    },
    timeText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#6B7280',
        fontVariant: ['tabular-nums'],
    },
    durationText: {
        fontSize: 10,
        fontWeight: '400',
        color: '#B0B5C0',
        fontVariant: ['tabular-nums'],
        marginTop: 1,
    },
    timeDot: {
        fontSize: 14,
        color: '#C7C7CC',
    },

    // 彩色竖条
    bar: {
        width: 3,
        alignSelf: 'stretch',
        borderRadius: 1.5,
        marginRight: 10,
    },

    // 内容体
    actionBody: {
        flex: 1,
        justifyContent: 'center',
    },
    actionTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    actionTitleDone: {
        textDecorationLine: 'line-through',
        color: '#C7C7CC',
    },

    // 标签 pill
    tag: {
        alignSelf: 'flex-start',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1.5,
        marginTop: 3,
    },
    tagLabel: {
        fontSize: 10,
        fontWeight: '600',
    },

    // 今日专注入口
    focusEntry: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(99, 102, 241, 0.09)',
        paddingLeft: 6,
        paddingRight: 12,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 6,
    },
    focusEntryPlayDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#6366F1',
        alignItems: 'center',
        justifyContent: 'center',
    },
    focusEntryLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: '#6366F1',
    },
    focusEntryDivider: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(99, 102, 241, 0.3)',
    },
    focusEntryTime: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6366F1',
        fontVariant: ['tabular-nums'],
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
        backgroundColor: 'rgba(245, 158, 11, 0.10)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
        flex: 1,
        marginRight: 8,
    },
    thoughtTime: {
        fontSize: 11,
        color: '#C7C7CC',
        fontWeight: '400',
    },
    thoughtSub: {
        fontSize: 12,
        color: '#9CA3AF',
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
        borderBottomColor: 'rgba(245, 158, 11, 0.15)',
    },
    pileIconWrap: {
        width: 30,
        height: 30,
        borderRadius: 9,
        backgroundColor: '#F59E0B',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 3,
    },
    pileTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    pileBadge: {
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    pileBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#D97706',
    },

    // ===== 最近沉思 — 迷你卡片 =====
    thoughtMiniCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.04)',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 10,
        marginTop: 6,
    },
    thoughtDotNew: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitleNew: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.1,
    },
    thoughtSubNew: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 3,
        lineHeight: 16,
    },
    thoughtTimestamp: {
        fontSize: 10,
        color: '#C7C7CC',
        marginTop: 3,
        fontWeight: '400',
    },

    // ===== Independent Thought Cards =====
    tcCard: {
        flexDirection: 'row',
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        marginBottom: 10,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(245, 158, 11, 0.12)',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    tcAccent: {
        width: 3.5,
        backgroundColor: '#F59E0B',
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
    },
    tcBody: {
        flex: 1,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 12,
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
        backgroundColor: '#F59E0B',
        marginRight: 6,
    },
    tcBreadcrumbText: {
        fontSize: 11,
        color: '#D97706',
        fontWeight: '500',
        letterSpacing: 0.2,
    },
    tcTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        marginBottom: 2,
    },
    tcContentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 6,
        paddingLeft: 2,
    },
    tcContentText: {
        fontSize: 13,
        color: '#6B7280',
        lineHeight: 18,
        marginLeft: 7,
        flex: 1,
    },
    tcFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    tcTimeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    tcTimeText: {
        fontSize: 11,
        color: '#C7C7CC',
        fontWeight: '400',
    },

    // ===== Pile Pill Tabs =====
    pilePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 18,
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    pilePillActive: {
        backgroundColor: 'rgba(245, 158, 11, 0.10)',
        borderColor: 'rgba(245, 158, 11, 0.30)',
    },
    pilePillText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        maxWidth: 90,
    },
    pilePillTextActive: {
        color: '#D97706',
        fontWeight: '600',
    },
    pilePillCount: {
        fontSize: 11,
        fontWeight: '600',
        color: '#C7C7CC',
        marginLeft: 5,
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
        color: '#D97706',
    },
    emptyPileSub: {
        fontSize: 12,
        color: '#9CA3AF',
    },

    // ===== Picker Modal =====
    pickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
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
        color: '#1C1C1E',
        marginBottom: 4,
    },
    pickerSub: {
        fontSize: 13,
        color: '#9CA3AF',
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
        backgroundColor: '#F59E0B',
        borderColor: '#F59E0B',
    },
    pickerRowTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    pickerRowCount: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 2,
    },
    pickerDone: {
        backgroundColor: '#F59E0B',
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
        color: '#1C1C1E',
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
        color: '#1C1C1E',
    },
    saSubtext: {
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '400',
    },
    titleDone: {
        textDecorationLine: 'line-through',
        color: '#C7C7CC',
    },
    streakBadge: {
        fontSize: 11,
        color: '#FF9500',
        fontWeight: '600',
    },

    // ===== 空状态 =====
    empty: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    emptyText: {
        fontSize: 13,
        color: '#C7C7CC',
        marginTop: 6,
    },
});

export default styles;
