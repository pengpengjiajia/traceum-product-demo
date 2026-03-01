/**
 * ActionMonthView.js
 *
 * 行动月视图 — 展示整月日历网格，每天显示最多3个事件摘要
 * 支持左右滑动切换月份，点击日期触发 onDayPress 回调
 */

import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
// 一页宽度（FlatList 分页用）
const PAGE_WIDTH = SCREEN_WIDTH - 16; // 减去两侧 paddingHorizontal

// ============ 工具函数 ============

/**
 * 判断两个 Date 是否同一天
 */
const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

/**
 * 获取某月的日历网格（6行×7列=42格）
 * 每格: { date: Date, isCurrentMonth: boolean }
 */
const getMonthGrid = (year, month) => {
    // 本月1号
    const firstDay = new Date(year, month, 1);
    // 计算1号是周几（0=周日 → 转为 周一=0 ... 周日=6）
    let startWeekday = firstDay.getDay() - 1;
    if (startWeekday < 0) startWeekday = 6;

    // 本月天数
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const grid = [];

    // 填充上月尾部
    for (let i = startWeekday - 1; i >= 0; i--) {
        const d = new Date(year, month, -i);
        grid.push({ date: d, isCurrentMonth: false });
    }

    // 填充本月
    for (let day = 1; day <= daysInMonth; day++) {
        grid.push({ date: new Date(year, month, day), isCurrentMonth: true });
    }

    // 填充下月开头，凑满 6 行（42格）
    while (grid.length < 42) {
        const nextDayOffset = grid.length - startWeekday - daysInMonth + 1;
        grid.push({ date: new Date(year, month + 1, nextDayOffset), isCurrentMonth: false });
    }

    // 如果最后一行全是下月的，只保留5行（35格）
    if (grid.length === 42) {
        const lastRowStart = 35;
        const allNextMonth = grid.slice(lastRowStart).every(g => !g.isCurrentMonth);
        if (allNextMonth) grid.splice(lastRowStart, 7);
    }

    return grid;
};

/**
 * 判断某个行动在指定日期是否应该显示
 * （复用自 ActionWeekView 的 getActionsForDay 逻辑）
 */
const getActionsForDay = (actions, date) => {
    if (!actions) return [];

    const dayOfWeek = date.getDay(); // 0=周日
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    return actions.filter(p => {
        if (p.type !== 'habit') return false;
        if (p.status === 'done') return false;

        // 检查日期范围
        const start = p.start_date ? new Date(p.start_date) : new Date(p.created_at);
        start.setHours(0, 0, 0, 0);
        if (checkDate < start) return false;

        if (p.end_date) {
            const end = new Date(p.end_date);
            end.setHours(0, 0, 0, 0);
            if (checkDate > end) return false;
        }

        // 检查 schedule_date（一次性行动）
        if (p.schedule_date) {
            const sd = new Date(p.schedule_date);
            sd.setHours(0, 0, 0, 0);
            return sd.getTime() === checkDate.getTime();
        }

        // 检查重复频率
        const freqType = p.frequency_type || 'daily';
        if (freqType === 'one_time') {
            if (!p.start_date) return false;
            return p.start_date.split('T')[0] === date.toISOString().split('T')[0];
        }
        if (freqType === 'daily') return true;
        if (freqType === 'weekly') {
            if (!p.frequency_value) return true;
            return p.frequency_value.split(',').includes(String(dayOfWeek));
        }
        if (freqType === 'interval') {
            const interval = parseInt(p.frequency_value);
            if (!interval || interval <= 0) return true;
            const diff = Math.floor((checkDate - start) / (1000 * 60 * 60 * 24));
            return diff >= 0 && (diff % interval === 0);
        }
        return true;
    });
};

// ============ 子组件 ============

/**
 * 单个日期格子
 */
const DayCell = React.memo(({ cellData, dayActions, isToday, onPress, cellHeight }) => {
    const { date, isCurrentMonth } = cellData;
    // 最多显示 MAX_VISIBLE 个事件
    const MAX_VISIBLE = 3;
    const visibleActions = dayActions.slice(0, MAX_VISIBLE);
    const overflowCount = dayActions.length - MAX_VISIBLE;

    return (
        <TouchableOpacity
            style={[styles.dayCell, { height: cellHeight }]}
            activeOpacity={0.6}
            onPress={() => onPress(date)}
        >
            {/* 日期数字 */}
            <View style={[styles.dayNumber, isToday && styles.dayNumberToday]}>
                <Text style={[
                    styles.dayText,
                    !isCurrentMonth && styles.dayTextOtherMonth,
                    isToday && styles.dayTextToday,
                ]}>
                    {date.getDate()}
                </Text>
            </View>

            {/* 事件摘要 */}
            {visibleActions.map((action, idx) => (
                <View
                    key={action.id || idx}
                    style={[
                        styles.eventChip,
                        { backgroundColor: (action.custom_color || '#007AFF') + '20' },
                    ]}
                >
                    <Text
                        style={[styles.eventChipText, { color: action.custom_color || '#007AFF' }]}
                        numberOfLines={1}
                    >
                        {action.title}
                    </Text>
                </View>
            ))}

            {/* 溢出提示 */}
            {overflowCount > 0 && (
                <Text style={styles.overflowText}>+ {overflowCount} 更多</Text>
            )}
        </TouchableOpacity>
    );
});

/**
 * 单个月份页面
 */
const MonthPage = React.memo(({ year, month, actions, today, onDayPress, cellHeight }) => {
    const grid = useMemo(() => getMonthGrid(year, month), [year, month]);

    // 预计算每天的行动列表（避免在渲染时重复过滤）
    const actionsByDay = useMemo(() => {
        const map = {};
        grid.forEach(g => {
            const key = g.date.toISOString().split('T')[0];
            map[key] = getActionsForDay(actions, g.date);
        });
        return map;
    }, [grid, actions]);

    // 将格子按行分组
    const rows = [];
    for (let i = 0; i < grid.length; i += 7) {
        rows.push(grid.slice(i, i + 7));
    }

    return (
        <View style={[styles.monthPage, { width: PAGE_WIDTH }]}>
            {rows.map((row, rowIdx) => (
                <View key={rowIdx} style={styles.weekRow}>
                    {row.map((cellData, colIdx) => {
                        const key = cellData.date.toISOString().split('T')[0];
                        return (
                            <DayCell
                                key={`${rowIdx}-${colIdx}`}
                                cellData={cellData}
                                dayActions={actionsByDay[key] || []}
                                isToday={isSameDay(cellData.date, today)}
                                onPress={onDayPress}
                                cellHeight={cellHeight}
                            />
                        );
                    })}
                </View>
            ))}
        </View>
    );
});

// ============ 主组件 ============

const ActionMonthView = ({ actions, onActionPress, onDayPress }) => {
    const today = useMemo(() => new Date(), []);
    const flatListRef = useRef(null);

    // 当前显示的月份（年/月）
    const [currentYear, setCurrentYear] = useState(today.getFullYear());
    const [currentMonth, setCurrentMonth] = useState(today.getMonth());

    // 根据当前行数计算格子高度
    const rowCount = useMemo(() => {
        const grid = getMonthGrid(currentYear, currentMonth);
        return grid.length / 7;
    }, [currentYear, currentMonth]);

    // 估算可用高度（外部容器约 flex:1，这里给出一个合理高度）
    const cellHeight = useMemo(() => {
        // 可用高度 = 屏幕高 - 顶部导航/header - 底部Tab - 月份标题 - 星期表头
        // 这里用一个安全值，实际由 flex:1 撑开
        const availableHeight = Dimensions.get('window').height * 0.65;
        return Math.floor(availableHeight / rowCount);
    }, [rowCount]);

    /**
     * 生成"无限"3页数据：上月 / 本月 / 下月
     * FlatList 始终停在中间页（index=1），滑到两端时重新设置月份
     */
    const pages = useMemo(() => {
        // 上月
        const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        // 下月
        const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
        const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;

        return [
            { year: prevYear, month: prevMonth, key: `${prevYear}-${prevMonth}` },
            { year: currentYear, month: currentMonth, key: `${currentYear}-${currentMonth}` },
            { year: nextYear, month: nextMonth, key: `${nextYear}-${nextMonth}` },
        ];
    }, [currentYear, currentMonth]);

    // FlatList 挂载后滚动到中间页（index=1）
    const hasInitialized = useRef(false);
    const onLayout = useCallback(() => {
        if (!hasInitialized.current) {
            hasInitialized.current = true;
            flatListRef.current?.scrollToOffset({ offset: PAGE_WIDTH, animated: false });
        }
    }, []);

    // 翻页回调：检测滑到 index 0 或 2 时切换月份
    const isScrolling = useRef(false);
    const onMomentumScrollEnd = useCallback((e) => {
        if (isScrolling.current) return;
        isScrolling.current = true;

        const offsetX = e.nativeEvent.contentOffset.x;
        const pageIndex = Math.round(offsetX / PAGE_WIDTH);

        if (pageIndex === 0) {
            // 翻到上月
            setCurrentMonth(prev => {
                if (prev === 0) {
                    setCurrentYear(y => y - 1);
                    return 11;
                }
                return prev - 1;
            });
        } else if (pageIndex === 2) {
            // 翻到下月
            setCurrentMonth(prev => {
                if (prev === 11) {
                    setCurrentYear(y => y + 1);
                    return 0;
                }
                return prev + 1;
            });
        }

        // 重置回中间页
        setTimeout(() => {
            flatListRef.current?.scrollToOffset({ offset: PAGE_WIDTH, animated: false });
            isScrolling.current = false;
        }, 50);
    }, []);

    // 月份名称
    const monthLabel = `${currentYear}年${currentMonth + 1}月`;

    const renderPage = useCallback(({ item }) => (
        <MonthPage
            year={item.year}
            month={item.month}
            actions={actions}
            today={today}
            onDayPress={onDayPress}
            cellHeight={cellHeight}
        />
    ), [actions, today, onDayPress, cellHeight]);

    return (
        <View style={styles.container}>
            {/* 月份标题 */}
            <View style={styles.monthHeader}>
                <TouchableOpacity
                    onPress={() => {
                        setCurrentMonth(prev => {
                            if (prev === 0) { setCurrentYear(y => y - 1); return 11; }
                            return prev - 1;
                        });
                    }}
                    style={styles.arrowBtn}
                >
                    <Text style={styles.arrowText}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.monthTitle}>{monthLabel}</Text>
                <TouchableOpacity
                    onPress={() => {
                        setCurrentMonth(prev => {
                            if (prev === 11) { setCurrentYear(y => y + 1); return 0; }
                            return prev + 1;
                        });
                    }}
                    style={styles.arrowBtn}
                >
                    <Text style={styles.arrowText}>›</Text>
                </TouchableOpacity>
            </View>

            {/* 星期表头 */}
            <View style={styles.weekHeader}>
                {DAY_NAMES.map(name => (
                    <View key={name} style={styles.weekHeaderCell}>
                        <Text style={styles.weekHeaderText}>{name}</Text>
                    </View>
                ))}
            </View>

            {/* 月份网格（水平分页） */}
            <FlatList
                ref={flatListRef}
                data={pages}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={item => item.key}
                renderItem={renderPage}
                onLayout={onLayout}
                onMomentumScrollEnd={onMomentumScrollEnd}
                getItemLayout={(_, index) => ({
                    length: PAGE_WIDTH,
                    offset: PAGE_WIDTH * index,
                    index,
                })}
                initialScrollIndex={1}
                scrollEventThrottle={16}
            />
        </View>
    );
};

// ============ 样式 ============

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },

    // 月份标题
    monthHeader: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 8,
    },
    monthTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1C1C1E',
        marginHorizontal: 16,
    },
    arrowBtn: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    arrowText: {
        fontSize: 22,
        color: '#007AFF',
        fontWeight: '600',
    },

    // 星期表头
    weekHeader: {
        flexDirection: 'row',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E5E5EA',
        paddingBottom: 6,
    },
    weekHeaderCell: {
        flex: 1,
        alignItems: 'center',
    },
    weekHeaderText: {
        fontSize: 12,
        color: '#8E8E93',
        fontWeight: '500',
    },

    // 月份页面
    monthPage: {
        flex: 1,
    },

    // 周行
    weekRow: {
        flexDirection: 'row',
        flex: 1,
    },

    // 日期格子
    dayCell: {
        flex: 1,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#F0F0F5',
        paddingTop: 2,
        paddingHorizontal: 1,
        overflow: 'hidden',
    },

    // 日期数字
    dayNumber: {
        width: 26,
        height: 26,
        borderRadius: 13,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginBottom: 2,
    },
    dayNumberToday: {
        backgroundColor: '#007AFF',
    },
    dayText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    dayTextOtherMonth: {
        color: '#C7C7CC',
    },
    dayTextToday: {
        color: '#FFF',
        fontWeight: '700',
    },

    // 事件小条
    eventChip: {
        borderRadius: 3,
        paddingHorizontal: 3,
        paddingVertical: 1,
        marginBottom: 1,
    },
    eventChipText: {
        fontSize: 9,
        fontWeight: '600',
    },

    // 溢出提示
    overflowText: {
        fontSize: 9,
        color: '#8E8E93',
        textAlign: 'center',
        marginTop: 1,
    },
});

export default ActionMonthView;
