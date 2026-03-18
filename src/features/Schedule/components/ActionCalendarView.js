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

    ScrollView,
    PanResponder,
    Animated,
    Dimensions,

    Alert,
} from 'react-native';
// Gesture + GestureDetector 仅用于空白长按创建和缩放（不涉及 Pan+ScrollView 冲突）
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_HOUR_HEIGHT = 60;
const MIN_HOUR_HEIGHT = 20;
const MAX_HOUR_HEIGHT = 120;
const TIME_LABEL_WIDTH = 60;

// 颜色常量与样式从独立文件导入
import styles, { COLORS } from './ActionCalendarView.styles';
import WheelPicker, { HOURS, MINUTES } from '@shared/components/ui/WheelPicker';

// WheelPicker, HOURS, MINUTES → @shared/components/ui/WheelPicker

const timeToMinutes = (time) => {
    if (!time) return 0;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + (minutes || 0);
};

// 将分钟数转换为 "HH:mm" 格式
const minutesToTimeStr = (totalMinutes) => {
    const clamped = Math.max(0, Math.min(1439, totalMinutes));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

// 将分钟数吸附到最近的15分钟刻度
const snapTo15 = (totalMinutes) => Math.round(totalMinutes / 15) * 15;

// 24小时数组（模块级常量，避免每次 render 重建）
const HOURS_ARRAY = Array.from({ length: 24 }, (_, i) => i);


/**
 * 当前时间指示线 - 优化版带发光效果
 */
const CurrentTimeLine = React.memo(({ hourHeight, isToday }) => {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        if (!isToday) return;
        const interval = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(interval);
    }, [isToday]);

    if (!isToday) return null;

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
});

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
const EventBlock = React.memo(({ action, onPress, hourHeight, onDragBegin, onDragMove, onDragEnd, isDragging, nativeGestureRef, colIndex = 0, colTotal = 1 }) => {
    const startMinutes = timeToMinutes(action.start_time);
    const endMinutes = timeToMinutes(action.end_time);
    const duration = endMinutes - startMinutes;

    const top = (startMinutes / 60) * hourHeight;
    const height = Math.max((duration / 60) * hourHeight, 44);

    // 并列布局：根据列索引和总列数计算 left/width 百分比
    const GAP = 2; // 列间距 px
    const colWidthPct = 100 / colTotal;
    const leftPct = `${colIndex * colWidthPct}%`;
    const widthPct = `${colWidthPct}%`;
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

    // Gesture.Native() 告知 RNGH：这个区域由 RN PanResponder 管理，不要抢夺触摸
    const nativeGesture = useMemo(() => {
        const g = Gesture.Native().disallowInterruption(true);
        if (nativeGestureRef) {
            g.withRef(nativeGestureRef);
        }
        return g;
    }, []);

    return (
        <GestureDetector gesture={nativeGesture}>
            <View
                {...panResponder.panHandlers}
                style={[
                    styles.eventBlock,
                    {
                        top,
                        height,
                        left: leftPct,
                        width: widthPct,
                        paddingRight: colIndex < colTotal - 1 ? GAP : 0,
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
        </GestureDetector>
    );
});



/**
 * 内联创建卡片 — 从小到大弹出动画
 * 长按空白区域后，在时间轴对应位置显示 1 小时蓝色卡片，
 * spring 动画结束后自动打开新增行动详情页。
 */
const CreatingBlockCard = React.memo(({ creatingBlock, hourHeight }) => {
    const scaleAnim = useRef(new Animated.Value(0.3)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                damping: 12,
                stiffness: 200,
                mass: 0.6,
            }),
            Animated.timing(opacityAnim, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const top = (creatingBlock.startMinutes / 60) * hourHeight;
    const height = ((creatingBlock.endMinutes - creatingBlock.startMinutes) / 60) * hourHeight;

    return (
        <Animated.View
            style={{
                position: 'absolute',
                top,
                height,
                left: 4,
                right: 4,
                zIndex: 150,
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
                transformOrigin: 'left top',
            }}
        >
            <View
                style={{
                    flex: 1,
                    backgroundColor: 'rgba(0, 122, 255, 0.12)',
                    borderLeftWidth: 4,
                    borderLeftColor: '#007AFF',
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    shadowColor: '#007AFF',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.2,
                    shadowRadius: 12,
                    elevation: 4,
                }}
            >
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#007AFF' }}>
                    新建行动
                </Text>
                <Text style={{ fontSize: 12, color: '#007AFF', marginTop: 3, fontVariant: ['tabular-nums'] }}>
                    {minutesToTimeStr(creatingBlock.startMinutes)} - {minutesToTimeStr(creatingBlock.endMinutes)}
                </Text>
            </View>
        </Animated.View>
    );
});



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
const ActionCalendarView = ({ actions, appleEvents = [], onActionPress, onRefresh, onCreateAction, onEventTimeUpdate, COLORS: themeColors, selectedDate, onDateChange }) => {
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

    // ── 重叠检测：计算每个事件的列索引和总列数 ──
    const overlapLayout = useMemo(() => {
        const layout = {}; // { [actionId]: { colIndex, colTotal } }
        const sorted = [...scheduledActions].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
        // 用贪心算法分配列
        const columns = []; // 每列的结束时间
        const colAssign = []; // 每个事件分配到的列

        // 记录每个事件属于哪个"cluster"（一组互相重叠的事件）
        const clusters = []; // [{ events: [idx...], colCount }]
        let cStart = -1, cEnd = -1, cIndices = [];

        sorted.forEach((action, i) => {
            const s = timeToMinutes(action.start_time);
            const e = timeToMinutes(action.end_time);
            // 分配到第一个可用列
            let placed = false;
            for (let c = 0; c < columns.length; c++) {
                if (columns[c] <= s) {
                    columns[c] = e;
                    colAssign[i] = c;
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                colAssign[i] = columns.length;
                columns.push(e);
            }
            // cluster 管理：如果此事件和上一个 cluster 重叠，合并
            if (s < cEnd) {
                cEnd = Math.max(cEnd, e);
                cIndices.push(i);
            } else {
                // 结束上一个 cluster
                if (cIndices.length > 0) {
                    const maxCol = Math.max(...cIndices.map(idx => colAssign[idx])) + 1;
                    clusters.push({ indices: cIndices, colCount: maxCol });
                }
                cStart = s;
                cEnd = e;
                cIndices = [i];
            }
        });
        // 最后一个 cluster
        if (cIndices.length > 0) {
            const maxCol = Math.max(...cIndices.map(idx => colAssign[idx])) + 1;
            clusters.push({ indices: cIndices, colCount: maxCol });
        }

        // 写入 layout map
        clusters.forEach(cl => {
            cl.indices.forEach(idx => {
                layout[sorted[idx].id] = { colIndex: colAssign[idx], colTotal: cl.colCount };
            });
        });

        return layout;
    }, [scheduledActions]);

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
    const handleScroll = useCallback((e) => {
        scrollYRef.current = e.nativeEvent.contentOffset.y;
    }, []);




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
    const blankAreaLongPressGesture = useMemo(() =>
        Gesture.LongPress()
            .minDuration(600)
            .onStart((e) => {
                // 如果已有事件在拖动中，不创建新块
                if (draggingEventRef.current) return;

                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                // 计算长按位置对应的时间（吸附 15 分钟刻度）
                const hh = hourHeightRef.current;
                const totalMinutes = (e.y / hh) * 60;
                const startMin = Math.max(0, Math.round(totalMinutes / 15) * 15);
                const endMin = Math.min(1440, startMin + 60);

                // 1️⃣ 在时间轴上弹出蓝色卡片（spring 动画）
                setCreatingBlock({ startMinutes: startMin, endMinutes: endMin });

                // 2️⃣ 动画播放后自动打开新增行动详情页
                const startTime = minutesToTimeStr(startMin);
                setTimeout(() => {
                    if (onCreateActionRef.current) onCreateActionRef.current(startTime);
                }, 350);
            }),
        []);

    // --- 双指缩放手势 ---
    const pinchRafId = useRef(null);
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
                // 节流：用 rAF 批量更新，避免 60fps React re-render
                if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
                pinchRafId.current = requestAnimationFrame(() => {
                    const headerHeight = 180;
                    const focalYInGrid = pinchRef.current.focalY - headerHeight + pinchRef.current.baseScrollY;
                    const timeAtFocal = focalYInGrid / pinchRef.current.baseHourHeight;
                    const newFocalYInGrid = timeAtFocal * newHeight;
                    const newScrollY = newFocalYInGrid - (pinchRef.current.focalY - headerHeight);
                    setHourHeight(newHeight);
                    scrollViewRef.current?.scrollTo({ y: Math.max(0, newScrollY), animated: false });
                });
            })
            .onEnd(() => {
                if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
            }),
        []);

    // 组合网格区域手势：空白长按 + 双指Pinch 同时生效
    const gridGesture = useMemo(() =>
        Gesture.Simultaneous(blankAreaLongPressGesture, pinchGesture),
        [blankAreaLongPressGesture, pinchGesture]);

    // ===================== 水平滑动切换天 =====================
    const isToday = selectedDate === new Date().toISOString().split('T')[0];

    // gridArea 的滑动动画（只移动事件区域，时间标签不动）
    const gridSlideX = useRef(new Animated.Value(0)).current;
    const SCREEN_W = Dimensions.get('window').width;
    const GRID_W = SCREEN_W - 60; // gridArea 宽度 = 屏幕宽 - 时间标签宽度

    const changeDateByDeltaRef = useRef(null);
    changeDateByDeltaRef.current = (delta) => {
        if (!selectedDate || !onDateChange) return;
        const current = new Date(selectedDate + 'T00:00:00');
        current.setDate(current.getDate() + delta);
        const newDate = current.toISOString().split('T')[0];
        onDateChange(newDate);
    };

    const swipeGesture = useMemo(() =>
        Gesture.Pan()
            .maxPointers(1)                  // ← 关键！只响应单指，双指 pinch 不触发
            .activeOffsetX([-20, 20])
            .failOffsetY([-15, 15])
            .onUpdate((e) => {
                // 手指拖动时，事件区域跟随移动（有阻尼感）
                gridSlideX.setValue(e.translationX * 0.4);
            })
            .onEnd((e) => {
                const THRESHOLD = 60;
                if (Math.abs(e.translationX) > THRESHOLD) {
                    const direction = e.translationX > 0 ? 1 : -1; // 1=向右滑, -1=向左滑
                    // ① 当前内容滑出去
                    Animated.timing(gridSlideX, {
                        toValue: direction * GRID_W,
                        duration: 150,
                        useNativeDriver: true,
                    }).start(() => {
                        // ② 切换日期
                        changeDateByDeltaRef.current(direction > 0 ? -1 : 1);
                        // ③ 新内容从反方向滑入
                        gridSlideX.setValue(-direction * GRID_W);
                        Animated.timing(gridSlideX, {
                            toValue: 0,
                            duration: 200,
                            useNativeDriver: true,
                        }).start();
                    });
                } else {
                    // 没过阈值，回弹
                    Animated.spring(gridSlideX, {
                        toValue: 0,
                        useNativeDriver: true,
                        damping: 20,
                        stiffness: 200,
                    }).start();
                }
            }),
        []);

    // 水平滑动 和 网格手势(长按+缩放) 互斥
    const composedGesture = useMemo(() =>
        Gesture.Race(swipeGesture, gridGesture),
        [swipeGesture, gridGesture]);

    // 缩放按钮处理
    const handleZoomIn = useCallback(() => {
        setHourHeight(prev => Math.min(MAX_HOUR_HEIGHT, prev + 15));
    }, []);

    const handleZoomOut = useCallback(() => {
        setHourHeight(prev => Math.max(MIN_HOUR_HEIGHT, prev - 15));
    }, []);

    // 处理点击待安排行动
    const handleScheduleAction = useCallback((action) => {
        if (onActionPress) onActionPress(action);
    }, [onActionPress]);

    // 预计算过滤后的 Apple 日历事件（避免 JSX 中 .filter().map()）
    const filteredAppleEvents = useMemo(() =>
        appleEvents.filter(e => !e.isAllDay && e.start_time && e.end_time),
        [appleEvents]
    );

    // 拖动事件的投影视图（避免 JSX 中 IIFE）
    const dragOverlay = useMemo(() => {
        if (!draggingEvent) return null;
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
    }, [draggingEvent, hourHeight]);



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
                <GestureDetector gesture={composedGesture}>
                    <View style={[styles.gridContainer, { height: 24 * hourHeight }]} collapsable={false}>
                        {/* 时间标签 */}
                        <View style={styles.timeLabels}>
                            {HOURS_ARRAY.map((hour) => (
                                <View key={hour} style={[styles.timeLabelRow, { height: hourHeight }]}>
                                    <Text style={styles.timeLabelText}>
                                        {hour.toString().padStart(2, '0')}:00
                                    </Text>
                                </View>
                            ))}
                        </View>

                        {/* 网格区域（滑动动画仅作用于此区域） */}
                        <Animated.View style={[styles.gridArea, { transform: [{ translateX: gridSlideX }] }]}>
                            {/* 整点线 */}
                            {HOURS_ARRAY.map((hour) => (
                                <View key={hour} style={[styles.gridRow, { top: hour * hourHeight }]} />
                            ))}
                            {/* 半点虚线 */}
                            {HOURS_ARRAY.map((hour) => (
                                <View
                                    key={`half-${hour}`}
                                    style={[styles.gridRowHalf, { top: hour * hourHeight + hourHeight / 2 }]}
                                />
                            ))}
                            <CurrentTimeLine hourHeight={hourHeight} isToday={isToday} />

                            {/* 事件块：PanResponder 在 EventBlock 上，同一触摸完成长按+拖动 */}
                            {scheduledActions.map((action) => {
                                const ol = overlapLayout[action.id] || { colIndex: 0, colTotal: 1 };
                                return (
                                <EventBlock
                                    key={action.id}
                                    action={action}
                                    onPress={onActionPress}
                                    hourHeight={hourHeight}
                                    onDragBegin={handleEventDragBegin}
                                    onDragMove={handleEventDragMove}
                                    onDragEnd={handleEventDragEnd}
                                    isDragging={draggingEvent && draggingEvent.action.id === action.id}
                                    colIndex={ol.colIndex}
                                    colTotal={ol.colTotal}
                                />);
                            })}

                            {/* Apple 日历事件（半透明只读叠加） */}
                            {filteredAppleEvents.map((event) => {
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

                            {/* 正在拖动的事件块（半透明投影） */}
                            {dragOverlay}

                            {/* 长按创建的内联事件块 — 弹出动画 */}
                            {creatingBlock && (
                                <CreatingBlockCard
                                    creatingBlock={creatingBlock}
                                    hourHeight={hourHeight}
                                />
                            )}
                        </Animated.View>
                    </View>
                </GestureDetector>
            </ScrollView>
        </View>
    );
};


export default ActionCalendarView;
