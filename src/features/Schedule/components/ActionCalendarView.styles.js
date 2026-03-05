import { StyleSheet } from 'react-native';

const TIME_LABEL_WIDTH = 60;

// 颜色常量 - 优化后的现代配色
export const COLORS = {
    gridLine: '#F0F0F5',
    gridLineHalf: '#F8F8FA',
    currentTimeLine: '#FF3B30',
    eventDefault: '#007AFF',
    text: '#1C1C1E',
    textSecondary: '#8E8E93',
    textLight: '#C7C7CC',
    background: '#FFFFFF',
    cardBg: '#FFFFFF',
    shadow: 'rgba(0,0,0,0.08)',
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollView: {
        flex: 1,
    },

    // 缩放控制栏
    zoomControl: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        backgroundColor: '#F5F5F5',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5E5',
    },
    zoomBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    zoomText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        minWidth: 50,
        textAlign: 'center',
    },

    // Picker
    pickerContainer: {
        alignItems: 'center',
    },
    pickerWrapper: {
        width: 60,
        overflow: 'hidden',
    },
    pickerHighlight: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,122,255,0.1)',
        borderRadius: 8,
        zIndex: -1,
    },
    pickerItem: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    pickerItemText: {
        fontSize: 22,
        color: '#999',
    },
    pickerItemTextSelected: {
        color: '#007AFF',
        fontWeight: '600',
    },

    // 待安排池 - 增强版
    unscheduledContainer: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: COLORS.cardBg,
        borderBottomWidth: 0.5,
        borderBottomColor: COLORS.gridLine,
    },
    unscheduledHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    unscheduledTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginLeft: 6,
    },
    unscheduledCount: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.eventDefault,
        backgroundColor: COLORS.eventDefault + '15',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        marginLeft: 8,
        overflow: 'hidden',
    },
    unscheduledChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F7',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        marginRight: 10,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 2,
        elevation: 1,
    },
    unscheduledChipDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    unscheduledChipText: {
        fontSize: 14,
        fontWeight: '500',
        color: COLORS.text,
        maxWidth: 120,
    },

    // 时间网格
    gridContainer: {
        flexDirection: 'row',
        paddingRight: 8, // 右侧内边距
    },
    timeLabels: {
        width: TIME_LABEL_WIDTH,
    },
    timeLabelRow: {
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingRight: 12,
    },
    timeLabelText: {
        fontSize: 12,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginTop: -7,
        fontVariant: ['tabular-nums'],
    },
    gridArea: {
        flex: 1,
        position: 'relative',
        marginRight: 8,
    },
    gridRow: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 0.5,
        backgroundColor: COLORS.gridLine,
    },
    gridRowHalf: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 0.5,
        backgroundColor: COLORS.gridLineHalf,
    },

    // 当前时间线 - 增强版
    currentTimeLine: {
        position: 'absolute',
        left: -60, // 延伸到时间标签区域
        right: 0,
        height: 2,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 100,
    },
    currentTimeLabel: {
        backgroundColor: COLORS.currentTimeLine,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 4,
    },
    currentTimeLabelText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
    },
    currentTimeCircle: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: COLORS.currentTimeLine,
        shadowColor: COLORS.currentTimeLine,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 4,
    },
    currentTimeBar: {
        flex: 1,
        height: 2,
        backgroundColor: COLORS.currentTimeLine,
    },

    // 事件块 - 增强版
    eventBlock: {
        position: 'absolute',
        left: 4,
        right: 4,
        borderRadius: 10,
        borderLeftWidth: 4,
        overflow: 'hidden',
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 4,
        elevation: 2,
    },
    eventBlockInner: {
        flex: 1,
        padding: 10,
        paddingLeft: 10,
        justifyContent: 'flex-start',
    },
    eventBlockInnerCompact: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
    },
    eventTitle: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    eventTime: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 4,
        fontVariant: ['tabular-nums'],
    },
    eventContext: {
        fontSize: 11,
        marginTop: 2,
        fontWeight: '500',
    },

    // 模态框
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalCancel: {
        fontSize: 16,
        color: COLORS.textSecondary,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    modalSave: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '600',
    },
    modalActionTitle: {
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 20,
    },
    timeLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
        marginBottom: 8,
        marginTop: 12,
    },
    timePickerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    timeSeparator: {
        fontSize: 28,
        fontWeight: '600',
        marginHorizontal: 8,
        color: '#333',
    },

    // 长按菜单
    menuOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuContent: {
        width: '80%',
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 20,
    },
    menuTitle: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 16,
    },
    menuSection: {
        marginBottom: 16,
    },
    menuSectionTitle: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginBottom: 8,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    menuItemText: {
        fontSize: 15,
        marginLeft: 12,
        color: COLORS.text,
    },
    menuCreateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#007AFF',
        paddingVertical: 14,
        borderRadius: 12,
        marginTop: 8,
    },
    menuCreateBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
});

export default styles;
