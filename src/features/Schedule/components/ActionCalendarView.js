/**
 * ActionCalendarView.js
 * 
 * 行动日历视图 - 仿苹果日历风格的时间表视图
 * 使用简化的手势处理实现缩放
 * 
 * ⚠️ 事件拖动架构说明（勿误改）：
 * EventBlock 使用 View + PanResponder（非 Pressable / TouchableOpacity）
 * - 同一触摸序列完成：长按检测（400ms）→ 拖动追踪 → 保存
 * - onPanResponderTerminationRequest 与 ScrollView 协商：
 *   长按前返回 true（允许滚动），长按后返回 false（保持拖动）
 * - 如果改回 Pressable 或 overlay 方案，拖动将回退到"必须松手再按"
 * - ActionWeekView 使用完全相同的架构，修改时请同步
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    ScrollView,
    PanResponder,
    StyleSheet,
    Dimensions,
    Modal,
    Alert,
} from 'react-native';
// Gesture + GestureDetector 仅用于空白长按创建和缩放（不涉及 Pan+ScrollView 冲突）
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { updatePlanTime, updatePlanSchedule } from '@shared/database';
import { getSoulAttribute, SOUL_COLORS } from '@shared/theme/constants';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_HOUR_HEIGHT = 60;
const MIN_HOUR_HEIGHT = 20;
const MAX_HOUR_HEIGHT = 120;
const TIME_LABEL_WIDTH = 60;

// 颜色常量 - 优化后的现代配色
const COLORS = {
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

// 生成小时和分钟数组
const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));

const timeToMinutes = (time) => {
    if (!time) return 0;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + (minutes || 0);
};

/**
 * 滚动时间选择器
 */
const WheelPicker = ({ data, selectedValue, onValueChange }) => {
    const ITEM_HEIGHT = 40;
    const VISIBLE_ITEMS = 5;
    const scrollViewRef = useRef(null);
    const selectedIndex = data.indexOf(selectedValue) >= 0 ? data.indexOf(selectedValue) : 0;

    useEffect(() => {
        setTimeout(() => {
            scrollViewRef.current?.scrollTo({
                y: selectedIndex * ITEM_HEIGHT,
                animated: false,
            });
        }, 50);
    }, [selectedValue]);

    const handleMomentumScrollEnd = (event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const index = Math.round(offsetY / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
        if (data[clampedIndex] !== selectedValue) {
            onValueChange(data[clampedIndex]);
        }
    };

    return (
        <View style={styles.pickerContainer}>
            <View style={[styles.pickerWrapper, { height: ITEM_HEIGHT * VISIBLE_ITEMS }]}>
                <View style={[styles.pickerHighlight, { top: ITEM_HEIGHT * 2, height: ITEM_HEIGHT }]} />
                <ScrollView
                    ref={scrollViewRef}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={ITEM_HEIGHT}
                    decelerationRate="fast"
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 2 }}
                >
                    {data.map((item, index) => (
                        <View key={index} style={[styles.pickerItem, { height: ITEM_HEIGHT }]}>
                            <Text style={[
                                styles.pickerItemText,
                                item === selectedValue && styles.pickerItemTextSelected
                            ]}>
                                {item}
                            </Text>
                        </View>
                    ))}
                </ScrollView>
            </View>
        </View>
    );
};


/**
 * 当前时间指示线 - 优化版带发光效果
 */
const CurrentTimeLine = ({ hourHeight }) => {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);

    const minutes = now.getHours() * 60 + now.getMinutes();
    const top = (minutes / 60) * hourHeight;
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    return (
        <View style={[styles.currentTimeLine, { top }]}>
            <View style={styles.currentTimeLabel}>
                <Text style={styles.currentTimeLabelText}>{timeStr}</Text>
            </View>
            <View style={styles.currentTimeCircle} />
            <View style={styles.currentTimeBar} />
        </View>
    );
};

/**
 * 事件块 - Apple Calendar 风格
 *
 * 使用 View + PanResponder（同一触摸序列完成长按检测 + 拖动追踪）：
 * - 触摸开始 → EventBlock 声称响应者 → 启动 400ms 计时器
 * - 400ms 内移动 >10px → 允许 ScrollView 接管（正常滚动）
 * - 400ms 到 → haptic + 进入拖动模式 → 同一手指继续拖动
 * - 快速抬起且无明显移动 → 识别为 tap → 打开详情
 *
 * 关键：onPanResponderTerminationRequest
 *   长按前 → true（ScrollView 可抢走触摸去滚动）
 *   长按后 → false（拒绝 ScrollView，保持拖动）
 */
const EventBlock = ({ action, onPress, hourHeight, onDragBegin, onDragMove, onDragEnd, isDragging }) => {
    const startMinutes = timeToMinutes(action.start_time);
    const endMinutes = timeToMinutes(action.end_time);
    const duration = endMinutes - startMinutes;

    const top = (startMinutes / 60) * hourHeight;
    const height = Math.max((duration / 60) * hourHeight, 44);
    const soulColor = action._soul?.color;
    const eventColor = soulColor || action.custom_color || COLORS.eventDefault;
    const isCompact = height < 60;

    // 所有拖拽状态用 ref，避免闭包陷阱
    const isDraggingRef = useRef(false);
    const longPressTimerRef = useRef(null);
    // 使用 ref 存储最新的回调引用
    const onPressRef = useRef(onPress);
    onPressRef.current = onPress;
    const onDragBeginRef = useRef(onDragBegin);
    onDragBeginRef.current = onDragBegin;
    const onDragMoveRef = useRef(onDragMove);
    onDragMoveRef.current = onDragMove;
    const onDragEndRef = useRef(onDragEnd);
    onDragEndRef.current = onDragEnd;
    const actionRef = useRef(action);
    actionRef.current = action;

    const panResponder = useRef(
        PanResponder.create({
            // 总是声称触摸→ EventBlock 成为响应者
            onStartShouldSetPanResponder: () => true,

            onPanResponderGrant: () => {
                isDraggingRef.current = false;
                // 启动 400ms 长按计时器
                longPressTimerRef.current = setTimeout(() => {
                    isDraggingRef.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    if (onDragBeginRef.current) onDragBeginRef.current(actionRef.current);
                }, 400);
            },

            onPanResponderMove: (_, gs) => {
                if (!isDraggingRef.current) {
                    // 长按前：如果移动超过阈值，取消计时器
                    // ScrollView 会通过 TerminationRequest 接管
                    if (Math.abs(gs.dy) > 10 || Math.abs(gs.dx) > 10) {
                        clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                    }
                } else {
                    // 长按后：追踪拖动
                    if (onDragMoveRef.current) onDragMoveRef.current(actionRef.current, gs.dy);
                }
            },

            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;

                if (isDraggingRef.current) {
                    // 拖动结束 → 保存
                    isDraggingRef.current = false;
                    if (onDragEndRef.current) onDragEndRef.current();
                } else {
                    // 没有进入拖动模式 + 手指几乎没移动 → 识别为 tap
                    if (Math.abs(gs.dx) < 10 && Math.abs(gs.dy) < 10) {
                        if (onPressRef.current) onPressRef.current(actionRef.current);
                    }
                }
            },

            // 关键！长按前允许 ScrollView 接管（滚动），长按后拒绝（拖动中）
            onPanResponderTerminationRequest: () => !isDraggingRef.current,

            onPanResponderTerminate: () => {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
                if (isDraggingRef.current) {
                    isDraggingRef.current = false;
                    if (onDragEndRef.current) onDragEndRef.current();
                }
            },
        })
    ).current;

    return (
        <View
            {...panResponder.panHandlers}
            style={[
                styles.eventBlock,
                {
                    top,
                    height,
                    backgroundColor: eventColor + '18',
                    borderLeftColor: eventColor,
                },
                isDragging && { opacity: 0.3 },
            ]}
        >
            <View style={[styles.eventBlockInner, isCompact && styles.eventBlockInnerCompact]}>
                <Text
                    style={[styles.eventTitle, { color: eventColor }]}
                    numberOfLines={isCompact ? 1 : 2}
                >
                    {action.title}
                </Text>
                {!isCompact && action._contextText && (
                    <Text style={[styles.eventContext, { color: eventColor + 'AA' }]} numberOfLines={1}>
                        {action._contextText}
                    </Text>
                )}
                {!isCompact && (
                    <Text style={styles.eventTime}>
                        {action.start_time} - {action.end_time}
                    </Text>
                )}
            </View>
        </View>
    );
};

/**
 * 时间选择模态框
 */
// TimePickerModal Removed - replaced by ActionArrangementModal

/**
 * 长按菜单模态框
 */
const LongPressMenuModal = ({ visible, time, unscheduledActions, onClose, onSelectAction, onCreateNew }) => {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.menuOverlay}>
                    <View style={styles.menuContent}>
                        <Text style={styles.menuTitle}>在 {time} 添加</Text>
                        {unscheduledActions.length > 0 && (
                            <View style={styles.menuSection}>
                                <Text style={styles.menuSectionTitle}>选择待安排行动</Text>
                                {unscheduledActions.slice(0, 5).map((action) => (
                                    <TouchableOpacity
                                        key={action.id}
                                        style={styles.menuItem}
                                        onPress={() => onSelectAction(action)}
                                    >
                                        <Ionicons name="checkbox-outline" size={20} color={COLORS.eventDefault} />
                                        <Text style={styles.menuItemText}>{action.title}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                        <TouchableOpacity style={styles.menuCreateBtn} onPress={onCreateNew}>
                            <Ionicons name="add-circle" size={22} color="#FFF" />
                            <Text style={styles.menuCreateBtnText}>创建新行动</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

/**
 * 缩放控制栏
 */
const ZoomControl = ({ hourHeight, onZoomIn, onZoomOut }) => {
    return (
        <View style={styles.zoomControl}>
            <TouchableOpacity style={styles.zoomBtn} onPress={onZoomOut} disabled={hourHeight <= MIN_HOUR_HEIGHT}>
                <Ionicons name="remove" size={20} color={hourHeight <= MIN_HOUR_HEIGHT ? '#CCC' : '#333'} />
            </TouchableOpacity>
            <Text style={styles.zoomText}>{Math.round((hourHeight / DEFAULT_HOUR_HEIGHT) * 100)}%</Text>
            <TouchableOpacity style={styles.zoomBtn} onPress={onZoomIn} disabled={hourHeight >= MAX_HOUR_HEIGHT}>
                <Ionicons name="add" size={20} color={hourHeight >= MAX_HOUR_HEIGHT ? '#CCC' : '#333'} />
            </TouchableOpacity>
        </View>
    );
};

/**
 * ActionCalendarView 主组件
 */
const ActionCalendarView = ({ actions, appleEvents = [], onActionPress, onRefresh, onCreateAction, onEventTimeUpdate, COLORS: themeColors }) => {
    const scrollViewRef = useRef(null);
    const [selectedAction, setSelectedAction] = useState(null);
    const [hourHeight, setHourHeight] = useState(DEFAULT_HOUR_HEIGHT);
    // 内联创建块状态
    const [creatingBlock, setCreatingBlock] = useState(null); // { startMinutes, endMinutes }
    // 事件拖动状态
    const [draggingEvent, setDraggingEvent] = useState(null); // { action, startMinutes, endMinutes, duration }
    const draggingEventRef = useRef(null); // 同步镜像（PanResponder 回调中读取）
    // 滚动开关：拖动事件时禁用滚动，松手后恢复
    const [scrollEnabled, setScrollEnabled] = useState(true);

    // 缩放手势的初始值缓存
    const pinchRef = useRef({ baseHourHeight: DEFAULT_HOUR_HEIGHT, baseScrollY: 0, focalY: 0 });
    // onCreateAction 的 ref 镜像（手势回调中读取最新值）
    const onCreateActionRef = useRef(onCreateAction);
    onCreateActionRef.current = onCreateAction;
    // hourHeight 的 ref 镜像（手势回调中读取最新值）
    const hourHeightRef = useRef(hourHeight);
    hourHeightRef.current = hourHeight;
    // onEventTimeUpdate 的 ref 镜像
    const onEventTimeUpdateRef = useRef(onEventTimeUpdate);
    onEventTimeUpdateRef.current = onEventTimeUpdate;

    // 分离已安排和未安排的行动
    const { scheduledActions, unscheduledActions } = useMemo(() => {
        const scheduled = [];
        const unscheduled = [];
        (actions || []).forEach((action) => {
            if (action.start_time && action.end_time) {
                scheduled.push(action);
            } else {
                unscheduled.push(action);
            }
        });
        return { scheduledActions: scheduled, unscheduledActions: unscheduled };
    }, [actions]);

    // 自动滚动到当前时间并居中
    useEffect(() => {
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const currentY = (currentMinutes / 60) * hourHeight;
        const VISIBLE_HEIGHT = 400;
        const scrollTo = Math.max(0, currentY - (VISIBLE_HEIGHT / 2));
        setTimeout(() => {
            scrollViewRef.current?.scrollTo({ y: scrollTo, animated: false });
        }, 100);
    }, []);

    // 当前滚动位置
    const scrollYRef = useRef(0);
    const handleScroll = (e) => {
        scrollYRef.current = e.nativeEvent.contentOffset.y;
    };

    // 将分钟数吸附到最近的15分钟刻度
    const snapTo15 = (totalMinutes) => {
        return Math.round(totalMinutes / 15) * 15;
    };

    // 将分钟数转换为 "HH:mm" 格式
    const minutesToTimeStr = (totalMinutes) => {
        const clamped = Math.max(0, Math.min(1439, totalMinutes));
        const h = Math.floor(clamped / 60);
        const m = clamped % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    // ===================== 事件拖动系统 =====================
    // 架构：EventBlock 的 PanResponder 在同一触摸序列中完成：
    //   1. 长按检测（400ms 计时器）
    //   2. 拖动追踪（计时器到后直接在同一手指上追踪移动）
    // 关键：onPanResponderTerminationRequest 控制与 ScrollView 的协商

    // EventBlock 的 onDragBegin 回调：长按 400ms 后触发
    const handleEventDragBegin = useCallback((action) => {
        const startMin = timeToMinutes(action.start_time);
        const endMin = timeToMinutes(action.end_time);
        const dragData = {
            action,
            startMinutes: startMin,
            endMinutes: endMin,
            duration: endMin - startMin,
        };
        draggingEventRef.current = dragData;
        setDraggingEvent(dragData);
        setScrollEnabled(false);
    }, []);

    // EventBlock 的 onDragMove 回调：拖动过程中持续调用
    const handleEventDragMove = useCallback((action, dy) => {
        if (!draggingEventRef.current) return;
        const hh = hourHeightRef.current;
        const deltaMinutes = (dy / hh) * 60;
        const originalStart = timeToMinutes(draggingEventRef.current.action.start_time);
        const newStart = snapTo15(originalStart + deltaMinutes);
        const dur = draggingEventRef.current.duration;
        const clampedStart = Math.max(0, Math.min(1440 - dur, newStart));
        const newData = {
            ...draggingEventRef.current,
            startMinutes: clampedStart,
            endMinutes: clampedStart + dur,
        };
        draggingEventRef.current = newData;
        setDraggingEvent({ ...newData });
    }, []);

    // EventBlock 的 onDragEnd 回调：手指抬起或手势被取消
    const handleEventDragEnd = useCallback(() => {
        if (!draggingEventRef.current) {
            setScrollEnabled(true);
            return;
        }
        const evData = draggingEventRef.current;
        const action = evData.action;
        const oldStartStr = action.start_time;
        const newStartStr = minutesToTimeStr(evData.startMinutes);
        const newEndStr = minutesToTimeStr(evData.endMinutes);
        draggingEventRef.current = null;
        setDraggingEvent(null);
        setScrollEnabled(true);
        if (oldStartStr !== newStartStr && onEventTimeUpdateRef.current) {
            onEventTimeUpdateRef.current(action, newStartStr, newEndStr);
        }
    }, []);

    // --- 空白区域长按创建手势 ---
    // 使用 Gesture.LongPress()（离散手势）替代 Gesture.Pan().manualActivation()
    // ★ 关键：Pan 手势即使在 BEGAN 状态也会阻塞 RNGH ScrollView 的滚动
    // LongPress 是离散手势，不会拦截触摸，ScrollView 可以正常滚动
    const blankAreaLongPressGesture = useMemo(() =>
        Gesture.LongPress()
            .minDuration(600)
            .onStart((e) => {
                // 如果已有事件在拖动中，不创建新块
                if (draggingEventRef.current) return;

                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                // e.y 是相对于 gridContainer 的坐标
                const hh = hourHeightRef.current;
                const totalMinutes = (e.y / hh) * 60;
                const snappedStart = Math.round(totalMinutes / 15) * 15;
                const startMin = Math.max(0, snappedStart);

                // 直接触发创建行动（传入开始时间）
                const startTime = minutesToTimeStr(startMin);
                if (onCreateActionRef.current) onCreateActionRef.current(startTime);
            }),
        []);

    // --- 双指缩放手势 ---
    const pinchGesture = useMemo(() =>
        Gesture.Pinch()
            .onStart((e) => {
                pinchRef.current.baseHourHeight = hourHeightRef.current;
                pinchRef.current.baseScrollY = scrollYRef.current;
                pinchRef.current.focalY = e.focalY;
            })
            .onUpdate((e) => {
                const newHeight = Math.min(
                    MAX_HOUR_HEIGHT,
                    Math.max(MIN_HOUR_HEIGHT, pinchRef.current.baseHourHeight * e.scale)
                );
                const headerHeight = 180;
                const focalYInGrid = pinchRef.current.focalY - headerHeight + pinchRef.current.baseScrollY;
                const timeAtFocal = focalYInGrid / pinchRef.current.baseHourHeight;
                const newFocalYInGrid = timeAtFocal * newHeight;
                const newScrollY = newFocalYInGrid - (pinchRef.current.focalY - headerHeight);
                setHourHeight(newHeight);
                scrollViewRef.current?.scrollTo({ y: Math.max(0, newScrollY), animated: false });
            }),
        []);

    // 组合网格区域手势：空白长按 + 双指Pinch 同时生效
    const gridGesture = useMemo(() =>
        Gesture.Simultaneous(blankAreaLongPressGesture, pinchGesture),
        [blankAreaLongPressGesture, pinchGesture]);

    // 缩放按钮处理
    const handleZoomIn = () => {
        setHourHeight(prev => Math.min(MAX_HOUR_HEIGHT, prev + 15));
    };

    const handleZoomOut = () => {
        setHourHeight(prev => Math.max(MIN_HOUR_HEIGHT, prev - 15));
    };

    // 处理点击待安排行动
    const handleScheduleAction = (action) => {
        if (onActionPress) {
            onActionPress(action);
        }
    };



    // 时间网格渲染
    const hours = Array.from({ length: 24 }, (_, i) => i);

    return (
        <View style={styles.container}>
            {/* RN 原生 ScrollView + scrollEnabled 控制 */}
            <ScrollView
                ref={scrollViewRef}
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={handleScroll}
                scrollEnabled={scrollEnabled}
            >
                <GestureDetector gesture={gridGesture}>
                    <View style={[styles.gridContainer, { height: 24 * hourHeight }]} collapsable={false}>
                        {/* 时间标签 */}
                        <View style={styles.timeLabels}>
                            {hours.map((hour) => (
                                <View key={hour} style={[styles.timeLabelRow, { height: hourHeight }]}>
                                    <Text style={styles.timeLabelText}>
                                        {hour.toString().padStart(2, '0')}:00
                                    </Text>
                                </View>
                            ))}
                        </View>

                        {/* 网格区域 */}
                        <View style={styles.gridArea}>
                            {/* 整点线 */}
                            {hours.map((hour) => (
                                <View key={hour} style={[styles.gridRow, { top: hour * hourHeight }]} />
                            ))}
                            {/* 半点虚线 */}
                            {hours.map((hour) => (
                                <View
                                    key={`half-${hour}`}
                                    style={[styles.gridRowHalf, { top: hour * hourHeight + hourHeight / 2 }]}
                                />
                            ))}
                            <CurrentTimeLine hourHeight={hourHeight} />

                            {/* 事件块：PanResponder 在 EventBlock 上，同一触摸完成长按+拖动 */}
                            {scheduledActions.map((action) => (
                                <EventBlock
                                    key={action.id}
                                    action={action}
                                    onPress={onActionPress}
                                    hourHeight={hourHeight}
                                    onDragBegin={handleEventDragBegin}
                                    onDragMove={handleEventDragMove}
                                    onDragEnd={handleEventDragEnd}
                                    isDragging={draggingEvent && draggingEvent.action.id === action.id}
                                />
                            ))}

                            {/* Apple 日历事件（半透明只读叠加） */}
                            {appleEvents.filter(e => !e.isAllDay && e.start_time && e.end_time).map((event) => {
                                const startMin = timeToMinutes(event.start_time);
                                const endMin = timeToMinutes(event.end_time);
                                const duration = endMin - startMin;
                                if (duration <= 0) return null;
                                const evColor = event.calendarColor || '#8E8E93';
                                return (
                                    <View
                                        key={event.id}
                                        style={{
                                            position: 'absolute',
                                            top: (startMin / 60) * hourHeight,
                                            height: Math.max((duration / 60) * hourHeight, 30),
                                            left: 4,
                                            right: 4,
                                            backgroundColor: evColor + '15',
                                            borderLeftWidth: 3,
                                            borderLeftColor: evColor + '60',
                                            borderRadius: 8,
                                            borderStyle: 'dashed',
                                            borderWidth: 1,
                                            borderColor: evColor + '30',
                                            paddingHorizontal: 8,
                                            paddingVertical: 4,
                                            zIndex: 50,
                                        }}
                                        pointerEvents="none"
                                    >
                                        <Text style={{ fontSize: 11, color: evColor + 'AA', fontWeight: '500' }} numberOfLines={1}>
                                            📅 {event.title}
                                        </Text>
                                        <Text style={{ fontSize: 10, color: evColor + '80', marginTop: 1 }}>
                                            {event.start_time} - {event.end_time} · {event.calendarName}
                                        </Text>
                                    </View>
                                );
                            })}

                            {/* 正在拖动的事件块（半透明投影，显示目标位置） */}
                            {draggingEvent && (() => {
                                const dragSoulColor = draggingEvent.action._soul?.color;
                                const dragColor = dragSoulColor || draggingEvent.action.custom_color || COLORS.eventDefault;
                                return (
                                    <View
                                        style={{
                                            position: 'absolute',
                                            top: (draggingEvent.startMinutes / 60) * hourHeight,
                                            height: Math.max((draggingEvent.duration / 60) * hourHeight, 44),
                                            left: 2,
                                            right: 2,
                                            backgroundColor: dragColor + '40',
                                            borderLeftWidth: 3,
                                            borderLeftColor: dragColor,
                                            borderRadius: 6,
                                            paddingHorizontal: 8,
                                            paddingVertical: 4,
                                            zIndex: 200,
                                            shadowColor: '#000',
                                            shadowOffset: { width: 0, height: 4 },
                                            shadowOpacity: 0.15,
                                            shadowRadius: 5,
                                            elevation: 5,
                                        }}
                                        pointerEvents="none"
                                    >
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: dragColor }}>
                                            {draggingEvent.action.title}
                                        </Text>
                                        <Text style={{ fontSize: 11, color: dragColor, marginTop: 2 }}>
                                            {minutesToTimeStr(draggingEvent.startMinutes)} - {minutesToTimeStr(draggingEvent.endMinutes)}
                                        </Text>
                                    </View>
                                );
                            })()}

                            {/* 长按创建的内联事件块 */}
                            {creatingBlock && (
                                <View
                                    style={{
                                        position: 'absolute',
                                        top: (creatingBlock.startMinutes / 60) * hourHeight,
                                        height: ((creatingBlock.endMinutes - creatingBlock.startMinutes) / 60) * hourHeight,
                                        left: 2,
                                        right: 2,
                                        backgroundColor: 'rgba(175, 82, 222, 0.35)',
                                        borderLeftWidth: 3,
                                        borderLeftColor: '#AF52DE',
                                        borderRadius: 6,
                                        paddingHorizontal: 8,
                                        paddingVertical: 4,
                                        zIndex: 100,
                                    }}
                                    pointerEvents="none"
                                >
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#AF52DE' }}>
                                        新建行动
                                    </Text>
                                    <Text style={{ fontSize: 11, color: '#AF52DE', marginTop: 2 }}>
                                        {minutesToTimeStr(creatingBlock.startMinutes)} - {minutesToTimeStr(creatingBlock.endMinutes)}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>
                </GestureDetector>
            </ScrollView>


        </View>
    );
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

export default ActionCalendarView;
