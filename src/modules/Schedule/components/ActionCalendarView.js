/**
 * ActionCalendarView.js
 * 
 * 行动日历视图 - 仿苹果日历风格的时间表视图
 * 使用简化的手势处理实现缩放
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TouchableWithoutFeedback,
    StyleSheet,
    Dimensions,
    Modal,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { updatePlanTime, updatePlanSchedule } from '../../../../database';
import { getSoulAttribute, SOUL_COLORS } from '../../../../screens/constants'; // Corrected import path

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_HOUR_HEIGHT = 40;
const MIN_HOUR_HEIGHT = 20;
const MAX_HOUR_HEIGHT = 100;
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
 * 待安排池 - 优化版
 */
const UnscheduledPool = ({ actions, onSchedule }) => {
    if (!actions || actions.length === 0) return null;

    return (
        <View style={styles.unscheduledContainer}>
            <View style={styles.unscheduledHeader}>
                <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                <Text style={styles.unscheduledTitle}>待安排</Text>
                <Text style={styles.unscheduledCount}>{actions.length}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 16 }}>
                {actions.map((action) => (
                    <TouchableOpacity
                        key={action.id}
                        style={styles.unscheduledChip}
                        onPress={() => onSchedule(action)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.unscheduledChipDot, { backgroundColor: action.custom_color || COLORS.eventDefault }]} />
                        <Text style={styles.unscheduledChipText} numberOfLines={1}>
                            {action.title}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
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
 * 事件块 - 优化版带阴影和渐变
 */
const EventBlock = ({ action, onPress, onLongPress, hourHeight }) => {
    const startMinutes = timeToMinutes(action.start_time);
    const endMinutes = timeToMinutes(action.end_time);
    const duration = endMinutes - startMinutes;

    const top = (startMinutes / 60) * hourHeight;
    const height = Math.max((duration / 60) * hourHeight, 44); // 增加最小高度
    const eventColor = action.custom_color || COLORS.eventDefault;
    const isCompact = height < 60; // 紧凑模式

    return (
        <TouchableOpacity
            style={[
                styles.eventBlock,
                {
                    top,
                    height,
                    backgroundColor: eventColor + '18',
                    borderLeftColor: eventColor,
                },
            ]}
            onPress={() => onPress(action)}
            onLongPress={() => onLongPress && onLongPress(action)}
            activeOpacity={0.85}
        >
            <View style={[styles.eventBlockInner, isCompact && styles.eventBlockInnerCompact]}>
                <Text
                    style={[styles.eventTitle, { color: eventColor }]}
                    numberOfLines={isCompact ? 1 : 2}
                >
                    {action.title}
                </Text>
                {!isCompact && (
                    <Text style={styles.eventTime}>
                        {action.start_time} - {action.end_time}
                    </Text>
                )}
            </View>
        </TouchableOpacity>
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
const ActionCalendarView = ({ actions, onActionPress, onRefresh, onCreateAction, COLORS: themeColors }) => {
    const scrollViewRef = useRef(null);
    // const [timePickerVisible, setTimePickerVisible] = useState(false); // Removed
    const [selectedAction, setSelectedAction] = useState(null);
    const [longPressMenuVisible, setLongPressMenuVisible] = useState(false);
    const [longPressTime, setLongPressTime] = useState('09:00');
    const [initialTime, setInitialTime] = useState(null);
    const [hourHeight, setHourHeight] = useState(DEFAULT_HOUR_HEIGHT);

    // 触摸状态
    const touchRef = useRef({
        touches: [],
        initialDistance: 0,
        initialHourHeight: DEFAULT_HOUR_HEIGHT,
        longPressTimer: null,
        startY: 0,
        focalY: 0,
        initialScrollY: 0,
    });

    // ... (logic for separating actions, scroll, touch, etc. remains same)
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

        // 假设ScrollView可见高度约为400 (在ScheduleView中设置的高度)
        // 我们希望当前时间在屏幕中间，所以减去一半的高度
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

    // ... (rest of touch logic unchanged)
    // 计算两点距离
    const getDistance = (touches) => {
        if (touches.length < 2) return 0;
        const dx = touches[0].pageX - touches[1].pageX;
        const dy = touches[0].pageY - touches[1].pageY;
        return Math.sqrt(dx * dx + dy * dy);
    };

    // 计算两点中心Y坐标
    const getFocalY = (touches) => {
        if (touches.length < 2) return 0;
        return (touches[0].pageY + touches[1].pageY) / 2;
    };

    // 处理触摸开始
    const handleTouchStart = (e) => {
        const touches = e.nativeEvent.touches;
        touchRef.current.touches = touches;

        if (touches.length === 1) {
            // 单指触摸 - 准备长按
            touchRef.current.startY = touches[0].pageY;
            touchRef.current.longPressTimer = setTimeout(() => {
                const y = touches[0].pageY - 180 + scrollYRef.current;
                const hour = Math.floor(y / hourHeight);
                const minutes = Math.round((y % hourHeight) / hourHeight * 60 / 15) * 15;
                const time = `${Math.max(0, Math.min(23, hour)).toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                setLongPressTime(time);
                setLongPressMenuVisible(true);
            }, 500);
        } else if (touches.length === 2) {
            // 双指触摸 - 准备缩放
            clearTimeout(touchRef.current.longPressTimer);
            touchRef.current.initialDistance = getDistance(touches);
            touchRef.current.initialHourHeight = hourHeight;
            touchRef.current.focalY = getFocalY(touches);
            touchRef.current.initialScrollY = scrollYRef.current;
        }
    };

    // 处理触摸移动
    const handleTouchMove = (e) => {
        const touches = e.nativeEvent.touches;

        // 清除长按计时器
        if (touchRef.current.longPressTimer) {
            clearTimeout(touchRef.current.longPressTimer);
            touchRef.current.longPressTimer = null;
        }

        if (touches.length === 2 && touchRef.current.initialDistance > 0) {
            // 双指缩放
            const currentDistance = getDistance(touches);
            const scale = currentDistance / touchRef.current.initialDistance;
            const newHeight = Math.min(
                MAX_HOUR_HEIGHT,
                Math.max(MIN_HOUR_HEIGHT, touchRef.current.initialHourHeight * scale)
            );

            // 计算新的滚动位置以保持焦点不变
            const headerHeight = 180;
            const focalYInGrid = touchRef.current.focalY - headerHeight + touchRef.current.initialScrollY;
            const timeAtFocal = focalYInGrid / touchRef.current.initialHourHeight;
            const newFocalYInGrid = timeAtFocal * newHeight;
            const newScrollY = newFocalYInGrid - (touchRef.current.focalY - headerHeight);

            setHourHeight(newHeight);

            if (scrollViewRef.current) {
                scrollViewRef.current.scrollTo({
                    y: Math.max(0, newScrollY),
                    animated: false
                });
            }
        }
    };

    // 处理触摸结束
    const handleTouchEnd = () => {
        if (touchRef.current.longPressTimer) {
            clearTimeout(touchRef.current.longPressTimer);
        }
        touchRef.current.initialDistance = 0;
    };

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

    // 处理点击已安排行动 -> 查看详情
    const handleEventPress = (action) => {
        if (onActionPress) {
            onActionPress(action);
        }
    };

    // 处理长按已安排行动 -> 查看详情 (Same as press now)
    const handleEventLongPress = (action) => {
        if (onActionPress) {
            onActionPress(action);
        }
    };

    // 处理选择待安排行动
    const handleSelectUnscheduledAction = (action) => {
        setLongPressMenuVisible(false);
        // Pre-fill time for the action if possibly supported by parent state, 
        // or just open detail. For now just open detail.
        // Ideally we would want to set the time, but without changing parent state logic
        // we can't easily pass "initialTime" to ActionDetailModal unless we modify ScheduleScreen
        // to accept it. Assuming onActionPress sets active habit.
        if (onActionPress) {
            // Check if we can mutate action temporarily
            // const actionWithTime = { ...action, start_time: longPressTime, end_time: incrementTime(longPressTime) };
            // onActionPress(actionWithTime); 
            // Let's stick to safe implementation: just open it.
            onActionPress(action);
        }
    };

    // 处理创建新行动
    const handleCreateNew = () => {
        setLongPressMenuVisible(false);
        if (onCreateAction) {
            onCreateAction(longPressTime);
        } else {
            Alert.prompt('创建新行动', '请输入行动名称', (title) => {
                if (title && title.trim()) {
                    Alert.alert('提示', `将创建行动"${title}"并设置时间为 ${longPressTime}`);
                }
            });
        }
    };

    // 时间网格渲染
    const hours = Array.from({ length: 24 }, (_, i) => i);

    return (
        <View style={styles.container}>
            {/* 待安排池 */}
            <UnscheduledPool actions={unscheduledActions} onSchedule={handleScheduleAction} />

            {/* 时间网格 */}
            <ScrollView
                ref={scrollViewRef}
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={handleScroll}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                <View style={[styles.gridContainer, { height: 24 * hourHeight }]}>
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
                        {scheduledActions.map((action) => (
                            <EventBlock
                                key={action.id}
                                action={action}
                                onPress={handleEventPress}
                                onLongPress={handleEventLongPress}
                                hourHeight={hourHeight}
                            />
                        ))}
                    </View>
                </View>
            </ScrollView>

            {/* Long Press Menu Modal */}
            <LongPressMenuModal
                visible={longPressMenuVisible}
                time={longPressTime}
                unscheduledActions={unscheduledActions}
                onClose={() => setLongPressMenuVisible(false)}
                onSelectAction={handleSelectUnscheduledAction}
                onCreateNew={handleCreateNew}
            />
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
