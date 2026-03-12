import { StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const s = StyleSheet.create({
    // ===== 设置界面 =====
    setupOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    setupBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
    },
    setupCard: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 8,
    },
    dragHandle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(0,0,0,0.12)',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 4,
    },
    setupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    setupTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
    },

    // 模式标签
    modeTabs: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 20,
        marginTop: 4,
    },
    modeTab: {
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
    },
    modeTabText: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(0,0,0,0.35)',
    },
    modeTabTextActive: {
        color: '#1C1C1E',
        fontWeight: '700',
    },
    modeTabBar: {
        width: 20,
        height: 3,
        borderRadius: 1.5,
        marginTop: 6,
    },

    // 内容区
    setupContent: {
        justifyContent: 'center',
        paddingVertical: 16,
        minHeight: 160,
    },

    // 滚轮区
    wheelArea: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    wheelUnit: {
        fontSize: 18,
        fontWeight: '500',
        color: '#6366F1',
        marginLeft: 12,
    },

    // 正计时提示
    stopwatchHint: {
        alignItems: 'center',
        gap: 8,
        paddingVertical: 20,
    },
    stopwatchText: {
        fontSize: 15,
        color: 'rgba(0,0,0,0.3)',
        fontWeight: '400',
    },

    // 番茄钟预设
    pomodoroScroll: {
        paddingHorizontal: 20,
        gap: 10,
    },
    pomodoroCard: {
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.08)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        minWidth: 100,
        alignItems: 'center',
    },
    pomodoroCardTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 2,
    },
    pomodoroCardSub: {
        fontSize: 11,
        color: 'rgba(0,0,0,0.4)',
    },
    pomodoroCardTotal: {
        fontSize: 10,
        color: 'rgba(0,0,0,0.25)',
        marginTop: 4,
    },

    // 行动选择区
    actionSection: {
        paddingBottom: 12,
    },
    actionSectionTitle: {
        fontSize: 13,
        color: 'rgba(0,0,0,0.4)',
        marginBottom: 8,
        paddingHorizontal: 20,
    },
    actionScroll: {
        paddingHorizontal: 18,
        gap: 8,
    },
    actionChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.04)',
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.08)',
    },
    actionChipDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    actionChipText: {
        fontSize: 14,
        color: 'rgba(0,0,0,0.6)',
        fontWeight: '500',
        maxWidth: 120,
    },
    noActionHint: {
        fontSize: 14,
        color: 'rgba(0,0,0,0.3)',
        textAlign: 'center',
        paddingVertical: 12,
    },

    // 开始按钮
    startBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 24,
        gap: 6,
    },
    startBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },

    // ===== 计时界面 =====
    runRoot: {
        flex: 1,
        backgroundColor: '#FAFBFC',
    },
    runHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    runHeaderTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 12,
    },

    // 圆环
    ringContainer: {
        width: SCREEN_WIDTH * 0.6,
        height: SCREEN_WIDTH * 0.6,
        alignSelf: 'center',
        marginTop: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ringBg: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: SCREEN_WIDTH * 0.3,
        borderWidth: 8,
        borderColor: '#F0F0F5',
    },
    ringProgress: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: SCREEN_WIDTH * 0.3,
        borderWidth: 8,
        borderLeftColor: 'transparent',
        borderBottomColor: 'transparent',
    },
    ringCenter: {
        alignItems: 'center',
    },
    timeText: {
        fontSize: 52,
        fontWeight: '200',
        fontVariant: ['tabular-nums'],
        letterSpacing: 2,
    },
    timeLabel: {
        fontSize: 14,
        color: '#999',
        marginTop: 4,
    },

    // 感悟
    noteArea: {
        paddingHorizontal: 24,
        marginTop: 24,
    },
    notePrompt: {
        fontSize: 15,
        color: '#999',
        fontStyle: 'italic',
        textAlign: 'center',
        marginBottom: 12,
    },
    noteInput: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#333',
        minHeight: 60,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: '#E8E8ED',
    },
    saveBtn: {
        marginTop: 16,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },

    // 控制
    controls: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 60,
        alignItems: 'center',
    },
    bigStartBtn: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    runControls: {
        flexDirection: 'row',
        gap: 16,
    },
    ctrlBtn: {
        alignItems: 'center',
        paddingHorizontal: 22,
        paddingVertical: 14,
        borderRadius: 20,
        gap: 4,
        minWidth: 80,
    },
    ctrlBtnText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '500',
    },
});


export default s;
