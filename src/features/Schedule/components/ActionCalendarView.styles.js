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

});

export default styles;
