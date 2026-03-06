/**
 * PullDownCalendar — 下滑呼出的全屏行动日历覆盖层
 *
 * 从顶部滑入，覆盖在 DaseinView 之上，包含三合一视图：
 * 月视图（默认） / 周视图 / 日视图
 *
 * 由 DaseinView 检测下拉手势后触发展开，
 * 点击「收起」箭头或上滑关闭。
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    Animated, PanResponder, Dimensions, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import ActionCalendarView from './ActionCalendarView';
import ActionWeekView from './ActionWeekView';
import ActionMonthView from './ActionMonthView';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const ACCENT = '#6366F1';
const TABS = [
    { key: 'month', label: '月', icon: 'calendar-outline' },
    { key: 'week', label: '周', icon: 'albums-outline' },
    { key: 'day', label: '日', icon: 'today-outline' },
];

const PullDownCalendar = ({
    visible,
    onClose,
    selectedDate,
    onSelectDate,
    checkedDates = new Set(),
    unifiedActions = [],
    plans = [],
    habitLogs = {},
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
    onRefresh,
    COLORS,
}) => {
    // 覆盖层从顶部滑入的动画值 (0 = 隐藏在顶部, 1 = 完全显示)
    const slideAnim = useRef(new Animated.Value(0)).current;
    const [activeTab, setActiveTab] = useState('month');
    const [isRendered, setIsRendered] = useState(false);
    const closeTriggered = useRef(false);

    // --- 月视图内部状态 ---
    const monthSlideAnim = useRef(new Animated.Value(0)).current;
    const monthFadeAnim = useRef(new Animated.Value(1)).current;
    const [calendarMonth, setCalendarMonth] = useState(() =>
        selectedDate ? new Date(selectedDate + 'T00:00:00') : new Date()
    );

    useEffect(() => {
        if (selectedDate && visible) {
            setCalendarMonth(new Date(selectedDate + 'T00:00:00'));
        }
    }, [selectedDate]);

    // --- 展开/收起 ---
    useEffect(() => {
        if (visible) {
            setIsRendered(true);
            monthSlideAnim.setValue(0);
            monthFadeAnim.setValue(1);
            Animated.spring(slideAnim, {
                toValue: 1,
                damping: 20,
                stiffness: 180,
                mass: 0.8,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
            }).start(() => setIsRendered(false));
        }
    }, [visible]);

    if (!isRendered) return null;

    // --- 月份切换 ---
    const GRID_WIDTH = SCREEN_WIDTH - 64;
    const animateToMonth = (direction) => {
        Animated.parallel([
            Animated.timing(monthSlideAnim, { toValue: direction * GRID_WIDTH, duration: 180, useNativeDriver: true }),
            Animated.timing(monthFadeAnim, { toValue: 0.2, duration: 180, useNativeDriver: true }),
        ]).start(() => {
            setCalendarMonth(prev => {
                const n = new Date(prev);
                n.setMonth(n.getMonth() - direction);
                return n;
            });
            monthSlideAnim.setValue(-direction * GRID_WIDTH);
            Animated.parallel([
                Animated.timing(monthSlideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
                Animated.timing(monthFadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
            ]).start();
        });
    };

    // --- 月视图滑动 ---
    const panResponder = PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) =>
            Math.abs(gs.dx) > 12 && Math.abs(gs.dy) < 25,
        onPanResponderMove: (_, gs) => {
            monthSlideAnim.setValue(gs.dx);
            monthFadeAnim.setValue(1 - Math.min(Math.abs(gs.dx) / GRID_WIDTH, 0.6));
        },
        onPanResponderRelease: (_, gs) => {
            if (gs.dx > 50 || (gs.dx > 20 && gs.vx > 0.4)) {
                animateToMonth(1);
            } else if (gs.dx < -50 || (gs.dx < -20 && gs.vx < -0.4)) {
                animateToMonth(-1);
            } else {
                Animated.parallel([
                    Animated.timing(monthSlideAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
                    Animated.timing(monthFadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                ]).start();
            }
        },
    });

    const todayStr = (() => {
        const t = new Date();
        return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    })();

    // --- 月历网格 ---
    const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const calendarGrid = (() => {
        const weeks = [];
        let days = [];
        for (let i = 0; i < firstDay; i++) days.push({ key: `e${i}`, empty: true });
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            days.push({
                key: String(d), day: d, dateStr,
                isToday: dateStr === todayStr,
                isSelected: dateStr === selectedDate,
                hasCheckIn: checkedDates.has?.(dateStr) || false,
            });
            if ((firstDay + d) % 7 === 0 || d === daysInMonth) {
                while (days.length < 7) days.push({ key: `x${days.length}`, empty: true });
                weeks.push([...days]);
                days = [];
            }
        }
        return weeks;
    })();

    const monthLabel = `${year}年${month + 1}月`;

    const handleSelectDate = (dateStr) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSelectDate?.(dateStr);
    };

    const handleGoToday = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSelectDate?.(todayStr);
        setCalendarMonth(new Date());
    };

    const handleClose = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
    };

    // ===== 月视图渲染 =====
    const renderMonthView = () => (
        <View style={{ flex: 1, paddingTop: 4 }}>
            <View style={s.navRow}>
                <TouchableOpacity onPress={() => animateToMonth(1)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="chevron-back" size={22} color={ACCENT} />
                </TouchableOpacity>
                <Animated.Text style={[s.monthLabel, { opacity: monthFadeAnim }]}>{monthLabel}</Animated.Text>
                <TouchableOpacity onPress={() => animateToMonth(-1)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="chevron-forward" size={22} color={ACCENT} />
                </TouchableOpacity>
            </View>

            <View style={s.weekRow}>
                {WEEKDAYS.map((w, i) => (
                    <Text key={i} style={[s.weekDay, i === 0 && s.weekDaySun]}>{w}</Text>
                ))}
            </View>

            <View style={s.gridClip}>
                <Animated.View
                    {...panResponder.panHandlers}
                    style={{ transform: [{ translateX: monthSlideAnim }], opacity: monthFadeAnim }}
                >
                    {calendarGrid.map((week, wi) => (
                        <View key={wi} style={s.weekRow}>
                            {week.map(cell => {
                                if (cell.empty) return <View key={cell.key} style={s.dayCell} />;
                                return (
                                    <TouchableOpacity
                                        key={cell.key}
                                        style={[s.dayCell, cell.isSelected && s.dayCellSelected, cell.isToday && !cell.isSelected && s.dayCellToday]}
                                        onPress={() => handleSelectDate(cell.dateStr)}
                                        activeOpacity={0.6}
                                    >
                                        <Text style={[s.dayText, cell.isSelected && s.dayTextSelected, cell.isToday && !cell.isSelected && s.dayTextToday]}>
                                            {cell.day}
                                        </Text>
                                        {cell.hasCheckIn && (
                                            <View style={[s.checkDot, cell.isSelected && { backgroundColor: '#FFF' }]} />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    ))}
                </Animated.View>
            </View>
        </View>
    );

    // ===== 日视图 =====
    const renderDayView = () => (
        <View style={{ flex: 1 }}>
            <ActionCalendarView
                actions={unifiedActions}
                appleEvents={[]}
                onActionPress={(action) => onOpenPlanDetail?.(action, 'habit')}
                onRefresh={onRefresh}
                onCreateAction={onCreateAction}
                onEventTimeUpdate={onEventTimeUpdate}
                COLORS={COLORS}
            />
        </View>
    );

    // ===== 周视图 =====
    const renderWeekView = () => (
        <View style={{ flex: 1 }}>
            <ActionWeekView
                actions={plans}
                habitLogs={habitLogs}
                onActionPress={(action) => onOpenPlanDetail?.(action, 'habit')}
                onEventTimeUpdate={onEventTimeUpdate}
                currentDate={new Date()}
            />
        </View>
    );

    return (
        <Animated.View
            style={[
                s.overlay,
                {
                    transform: [{
                        translateY: slideAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-SCREEN_HEIGHT, 0],
                        }),
                    }],
                },
            ]}
        >
            {/* 全屏背景 */}
            <View style={s.background} />

            {/* Header: 日期 + Tab + 关闭（单行） */}
            <View style={s.header}>
                <View style={s.headerTop}>
                    {/* 日期显示 */}
                    <View style={s.dateDisplay}>
                        <Text style={s.dateDay}>{new Date().getDate()}</Text>
                        <View style={{ marginLeft: 6 }}>
                            <Text style={s.dateWeekday}>
                                {['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date().getDay()]}
                            </Text>
                            <Text style={s.dateMonth}>{new Date().getMonth() + 1}月</Text>
                        </View>
                    </View>

                    {/* Tab 分段控件（紧凑） */}
                    <View style={s.segmented}>
                        {TABS.map(tab => {
                            const isActive = activeTab === tab.key;
                            return (
                                <TouchableOpacity
                                    key={tab.key}
                                    onPress={() => {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        setActiveTab(tab.key);
                                    }}
                                    style={[s.segItem, isActive && s.segItemActive]}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[s.segText, isActive && s.segTextActive]}>
                                        {tab.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* 关闭按钮 */}
                    <TouchableOpacity onPress={handleClose} style={s.closeBtn}>
                        <Ionicons name="chevron-up" size={18} color="#6B7280" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* 分隔线 */}
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: '#E5E7EB' }} />

            {/* 内容区 — 下拉关闭 */}
            <ScrollView
                style={{ flex: 1, backgroundColor: '#FFF' }}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={(e) => {
                    const offsetY = e.nativeEvent.contentOffset.y;
                    if (offsetY < -55 && !closeTriggered.current) {
                        closeTriggered.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        onClose?.();
                    }
                    if (offsetY >= 0) closeTriggered.current = false;
                }}
            >
                {activeTab === 'month' && renderMonthView()}
                {activeTab === 'week' && renderWeekView()}
                {activeTab === 'day' && renderDayView()}
            </ScrollView>


        </Animated.View>
    );
};

const s = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 100,
    },
    background: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#FAFBFF',
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 10,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dateDisplay: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateDay: {
        fontSize: 38,
        fontWeight: '200',
        color: '#1C1C1E',
        lineHeight: 42,
        letterSpacing: -1.5,
    },
    dateWeekday: {
        fontSize: 13,
        fontWeight: '600',
        color: '#4B5563',
    },
    dateMonth: {
        fontSize: 12,
        fontWeight: '400',
        color: '#9CA3AF',
        marginTop: 1,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    segmented: {
        flexDirection: 'row',
        backgroundColor: '#F2F2F7',
        borderRadius: 8,
        padding: 2,
    },
    segItem: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    segItemActive: {
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
    },
    segText: {
        fontSize: 11,
        fontWeight: '500',
        color: '#A0AEC0',
    },
    segTextActive: {
        fontWeight: '600',
        color: '#2D3748',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: '#FAFBFF',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#E5E7EB',
    },
    todayBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 12,
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
    },
    todayBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: ACCENT,
    },
    closeFooterBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
    },
    closeFooterText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#9CA3AF',
    },
    // --- 月视图 ---
    navRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginBottom: 10,
    },
    monthLabel: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: 0.3,
    },
    weekRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
    },
    weekDay: {
        flex: 1,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '500',
        color: '#9CA3AF',
        marginBottom: 6,
    },
    weekDaySun: {
        color: '#E5484D',
    },
    gridClip: {
        overflow: 'hidden',
        paddingHorizontal: 20,
    },
    dayCell: {
        flex: 1,
        height: 42,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 1,
        borderRadius: 21,
    },
    dayCellSelected: {
        backgroundColor: ACCENT,
    },
    dayCellToday: {
        backgroundColor: 'rgba(99, 102, 241, 0.10)',
    },
    dayText: {
        fontSize: 15,
        fontWeight: '400',
        color: '#1C1C1E',
    },
    dayTextSelected: {
        color: '#FFF',
        fontWeight: '600',
    },
    dayTextToday: {
        color: ACCENT,
        fontWeight: '700',
    },
    checkDot: {
        position: 'absolute',
        bottom: 4,
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: ACCENT,
    },
});

export default PullDownCalendar;
