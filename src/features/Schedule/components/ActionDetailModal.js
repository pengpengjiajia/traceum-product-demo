import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Image, TextInput, Platform, ActionSheetIOS } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import CalendarHeatmap from '@shared/components/charts/CalendarHeatmap';
import { getSoulAttribute, SOUL_COLORS } from '@shared/theme/constants';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit, getPlanLogs, addPlanLog, updatePlanThinking, syncMentionLinks, getPlanById, addItemLogFromCheckIn, updateHabitItemUnit, getHabitLinkedItems, updatePlanSchedule, updatePlanParent, updatePlanRoot, farewellPlan, getTodayFocusStats } from '@shared/database';
import { calculateStreak as calculateStreakFn } from '../utils';
import FocusTimer from './FocusTimer';

// Helper: Wheel Picker
const WheelPicker = ({ data, selectedValue, onValueChange, visible }) => {
    const ITEM_HEIGHT = 40;
    const VISIBLE_ITEMS = 3;
    const scrollViewRef = useRef(null);
    const selectedIndex = data.indexOf(selectedValue) >= 0 ? data.indexOf(selectedValue) : 0;

    useEffect(() => {
        if (visible) {
            setTimeout(() => {
                scrollViewRef.current?.scrollTo({
                    y: selectedIndex * ITEM_HEIGHT,
                    animated: false,
                });
            }, 50);
        }
    }, [visible]);

    const handleMomentumScrollEnd = (event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const index = Math.round(offsetY / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
        if (data[clampedIndex] !== selectedValue) {
            onValueChange(data[clampedIndex]);
        }
    };

    return (
        <View style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS, overflow: 'hidden', width: 70 }}>
            <View style={{ position: 'absolute', top: ITEM_HEIGHT, height: ITEM_HEIGHT, width: '100%', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: '#fafafa' }} />
            <ScrollView
                ref={scrollViewRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumScrollEnd}
                contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
            >
                {data.map((item, index) => (
                    <View key={index} style={{ height: ITEM_HEIGHT, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, color: item === selectedValue ? '#007AFF' : '#ccc', fontWeight: item === selectedValue ? '600' : '400' }}>
                            {item}
                        </Text>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
};

// Data Generation
const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));

const ActionDetailModal = ({
    visible,
    onClose,
    habit,
    parentPlan,      // Associated Goal/Project
    habitLogs,
    linkedItems = [],
    onCheckIn,
    onUpdate,
    onDelete,
    onUpdateParent,
    onUpdateItems,

    // Create Mode Props
    isCreateMode = false,
    onCreate,
    initialTime,     // 从日历长按传入的预设时间 "HH:mm"
}) => {
    // 导航 — 用于跳转到 BioDetailScreen
    const navigation = useNavigation();
    // Standard State
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [fullLogs, setFullLogs] = useState(null);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');

    const [isEditingFreq, setIsEditingFreq] = useState(false);
    const [tempFreqType, setTempFreqType] = useState('daily');
    const [tempFreqValue, setTempFreqValue] = useState('');
    const [tempUnit, setTempUnit] = useState('');

    // Time Editing State
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [timeTarget, setTimeTarget] = useState('start'); // 'start' | 'end'
    const [tempStartHour, setTempStartHour] = useState('09');
    const [tempStartMinute, setTempStartMinute] = useState('00');
    const [tempEndHour, setTempEndHour] = useState('10');
    const [tempEndMinute, setTempEndMinute] = useState('00');

    // Create Mode State
    const [createParent, setCreateParent] = useState(null);
    const [createLinkedItems, setCreateLinkedItems] = useState([]);
    const [createColorType, setCreateColorType] = useState('pure');
    const [createStartDate, setCreateStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [createEndDate, setCreateEndDate] = useState(null);
    const [createNote, setCreateNote] = useState('');
    // 日期选择器状态
    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);
    // Project/Item Picker
    const [showContextPicker, setShowContextPicker] = useState(false);
    const [pickerMode, setPickerMode] = useState('context'); // 'context' | 'item'
    const [showDateSection, setShowDateSection] = useState(false); // 日期展开区域
    const [showUnitPicker, setShowUnitPicker] = useState(null);   // 当前正在设置单位的实体ID

    // Thought Template State (Specific Thinking)
    const [content, setContent] = useState('');
    const [images, setImages] = useState([]);

    // 行动的根 (Action Root)
    const [showRootSection, setShowRootSection] = useState(false);
    const [rootText, setRootText] = useState('');
    // 告别 (Farewell)
    const [showFarewellModal, setShowFarewellModal] = useState(false);
    const [farewellText, setFarewellText] = useState('');

    // 专注 (Focus Timer)
    const [showFocusTimer, setShowFocusTimer] = useState(false);
    const [focusStats, setFocusStats] = useState({ count: 0, totalMinutes: 0 });

    // Optimistic UI
    const [localHabit, setLocalHabit] = useState(habit);
    const [localParent, setLocalParent] = useState(parentPlan); // Local state for parent to update instantly

    useEffect(() => {
        if (isCreateMode) {
            setTitleInput('');
            setTempFreqType('daily');
            setTempFreqValue('');
            setTempUnit('');
            setCreateParent(parentPlan || null);
            setCreateLinkedItems([]);
            setCreateColorType('pure');
            setCreateStartDate(new Date().toISOString().split('T')[0]);
            // 如果是从日历长按创建，默认开始和结束都是当天（单次行动）
            setCreateEndDate(initialTime ? new Date().toISOString().split('T')[0] : null);
            setCreateNote('');
            setIsEditingTitle(true);
            setIsEditingFreq(true);
            setLocalHabit({ title: '新建行动', color_type: 'pure' });
            setFullLogs([]);
            setContent('');
            setImages([]);
            // 如果有从日历长按传入的预设时间，使用它
            if (initialTime) {
                const [h, m] = initialTime.split(':');
                setTempStartHour(h || '09');
                setTempStartMinute(m || '00');
                // 结束时间 = 开始时间 + 1小时
                const endH = (parseInt(h || '9') + 1) % 24;
                setTempEndHour(endH.toString().padStart(2, '0'));
                setTempEndMinute(m || '00');
            } else {
                // Default Times
                setTempStartHour('09'); setTempStartMinute('00');
                setTempEndHour('10'); setTempEndMinute('00');
            }
        } else {
            setLocalHabit(habit);
            if (habit) {
                setTitleInput(habit.title);
                setTempFreqType(habit.frequency_type || 'daily');
                setTempFreqValue(habit.frequency_value || '');
                setTempUnit(habit.unit_template || '');
                setIsEditingTitle(false);
                setIsEditingFreq(false);

                // Initialize localParent for display
                if (parentPlan) {
                    setLocalParent(parentPlan);
                } else if (habit.parent_id) {
                    getPlanById(habit.parent_id).then(p => {
                        if (p) setLocalParent(p);
                    });
                } else {
                    setLocalParent(null);
                }

                // Load Content & Images
                setContent(habit.content || '');
                try {
                    setImages(habit.images ? JSON.parse(habit.images) : []);
                } catch (e) {
                    setImages([]);
                }

                // 加载行动的根
                setRootText(habit.root_text || '');
                // 如果有根内容，默认展开根区域
                if (habit.root_text) setShowRootSection(true);

                // Load Times for editing
                if (habit.start_time) {
                    const [h, m] = habit.start_time.split(':');
                    setTempStartHour(h); setTempStartMinute(m);
                }
                if (habit.end_time) {
                    const [h, m] = habit.end_time.split(':');
                    setTempEndHour(h); setTempEndMinute(m);
                }
            }
        }
    }, [habit, isCreateMode, visible, initialTime]);

    // Logs & Heatmap
    useEffect(() => {
        if (!isCreateMode && visible && habit?.id) {
            getHabitLogs(habit.id).then(logs => setFullLogs(logs || []));
            getTodayFocusStats(habit.id).then(setFocusStats);
        }
    }, [visible, habit?.id, isCreateMode]);



    const logs = useMemo(() => {
        if (isCreateMode) return new Set();
        if (fullLogs !== null) return new Set(fullLogs.map(l => l.date));
        return habitLogs || new Set();
    }, [fullLogs, habitLogs, isCreateMode]);

    const heatmapValues = useMemo(() => {
        if (isCreateMode) return {};
        const map = {};
        logs.forEach(dateStr => {
            if (!map[dateStr]) map[dateStr] = [];
            const cType = localHabit?.color_type || habit?.color_type || 'pure';
            map[dateStr].push(cType);
        });
        return map;
    }, [logs, localHabit?.color_type, habit?.color_type, isCreateMode]);

    // Handlers
    const handleSaveTime = async () => {
        const startTime = `${tempStartHour}:${tempStartMinute}`;
        const endTime = `${tempEndHour}:${tempEndMinute}`;

        if (!isCreateMode && habit) {
            await updatePlanSchedule(habit.id, {
                start_time: startTime,
                end_time: endTime
            });
            // 即时更新本地UI状态
            setLocalHabit(prev => ({ ...prev, start_time: startTime, end_time: endTime }));
            onUpdate && onUpdate();
        }
        setShowTimePicker(false);
    };

    const openTimePicker = (target) => {
        setTimeTarget(target);
        setShowTimePicker(true);
    };

    const handleSaveTitle = async () => {
        if (isCreateMode) return;
        if (!titleInput.trim()) return Alert.alert('提示', '标题不能为空');
        if (titleInput.trim() !== habit.title) {
            await updatePlanTitle(habit.id, titleInput.trim());
            onUpdate && onUpdate();
        }
        setIsEditingTitle(false);
    };

    const handleCreateHabit = async () => {
        if (!titleInput.trim()) return Alert.alert('提示', '请输入行动标题');
        if (onCreate) {
            // 构建时间字符串
            const startTime = `${tempStartHour}:${tempStartMinute}`;
            const endTime = `${tempEndHour}:${tempEndMinute}`;
            await onCreate(
                titleInput.trim(),
                createParent?.id || null,
                createStartDate,
                createEndDate,
                createNote,
                createColorType,
                tempUnit,
                tempFreqType,
                tempFreqValue,
                createLinkedItems,
                startTime,    // 传入开始时间
                endTime       // 传入结束时间
            );
        }
        onClose();
    };

    const handleLocalCheckIn = () => {
        if (isCreateMode) return;
        if (onCheckIn) {
            const today = new Date().toISOString().split('T')[0];
            const currentLogs = fullLogs || (habitLogs ? Array.from(habitLogs).map(d => ({ date: d })) : []);
            const isDoneLocally = currentLogs.some(l => l.date === today);

            if (!isDoneLocally && habit.unit_template) {
                Alert.prompt('量化打卡', `请输入本次完成的数值 (单位: ${habit.unit_template})`, [
                    { text: '取消', style: 'cancel' },
                    { text: '确定', onPress: (val) => executeCheckIn(val ? parseFloat(val) : null, habit.unit_template) }
                ], 'plain-text', '');
            } else {
                executeCheckIn();
            }
        }
    };

    const executeCheckIn = async (val, unit) => {
        const today = new Date().toISOString().split('T')[0];
        await onCheckIn(habit.id, today, val, unit);
        if (habit?.id) getHabitLogs(habit.id).then(l => setFullLogs(l || []));

        // 行动小记：为每个关联实体写入一条打卡记录
        if (linkedItems && linkedItems.length > 0) {
            for (const item of linkedItems) {
                // 读取该关联上的自定义单位，优先使用关联单位，否则用打卡单位
                const itemUnit = item.link_unit || unit || '次';
                await addItemLogFromCheckIn(
                    item.id,
                    habit.id,
                    today,
                    val || 1,       // 默认记录1次
                    itemUnit,
                    null,           // 思考内容（未来可扩展）
                    null            // 照片（未来可扩展）
                );
            }
        }
    };

    const handleMoreOptions = () => {
        if (Platform.OS === 'ios') {
            // 已告别的行动不显示告别选项
            const isFarewell = habit?.status === 'farewell';
            const options = isFarewell
                ? ['取消', '编辑标题', '删除行动']
                : ['取消', '编辑标题', '告别行动', '删除行动'];
            const destructiveIndex = isFarewell ? 2 : 3;
            ActionSheetIOS.showActionSheetWithOptions(
                { options, destructiveButtonIndex: destructiveIndex, cancelButtonIndex: 0 },
                async (idx) => {
                    if (idx === 1) {
                        setIsEditingTitle(true);
                    } else if (!isFarewell && idx === 2) {
                        // 告别行动
                        setShowFarewellModal(true);
                    } else if ((isFarewell && idx === 2) || (!isFarewell && idx === 3)) {
                        // 删除行动
                        Alert.alert('删除', '确定删除该行动吗？', [{ text: '取消' }, { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(habit.id); onClose(); } }]);
                    }
                }
            );
        }
    };

    // 确认告别
    const handleConfirmFarewell = async () => {
        if (!habit?.id) return;
        await farewellPlan(habit.id, farewellText);
        setShowFarewellModal(false);
        Alert.alert('🍂 已告别', '这段经历已被珍藏。', [{
            text: '好的',
            onPress: () => {
                onUpdate && onUpdate();
                onClose();
            }
        }]);
    };




    // Data Calculation
    const displayParent = isCreateMode ? createParent : localParent;
    const soul = isCreateMode ? getSoulAttribute('pure') : getSoulAttribute(localHabit?.color_type || habit?.color_type);
    const themeColor = soul?.main || '#333';

    // 使用共享的 calculateStreak（统一实现，避免重复代码）
    const streak = useMemo(() => {
        if (isCreateMode || logs.size === 0) return 0;
        // 将本地 logs (Set) 适配为 calculateStreak 需要的 { planId: Set } 格式
        const habitId = habit?.id || 'temp';
        return calculateStreakFn(habitId, { [habitId]: logs });
    }, [logs, habit?.id, isCreateMode]);
    const isCheckedToday = logs.has(new Date().toISOString().split('T')[0]);

    // Frequency Text
    const getDetailedFreqText = () => {
        const type = tempFreqType || 'daily';
        const val = tempFreqValue;
        if (type === 'daily') return '每日';
        if (type === 'interval') return `每 ${val} 天`;
        if (type === 'weekly') {
            if (!val) return '每周';
            const dayMap = { '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '0': '日' };
            const days = val.split(',').map(d => dayMap[d]).join('、');
            return `周${days}`;
        }
        return '每日';
    };

    // 计算总次数
    const calculateTotalTimes = () => {
        const startDate = isCreateMode ? createStartDate : (habit?.start_date || createStartDate);
        const endDate = isCreateMode ? createEndDate : (habit?.end_date || createEndDate);

        if (!startDate || !endDate) return null;

        const start = new Date(startDate);
        const end = new Date(endDate);
        const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

        if (totalDays <= 0) return 0;

        const type = tempFreqType || 'daily';
        const val = tempFreqValue;

        if (type === 'daily') return totalDays;
        if (type === 'interval') {
            const interval = parseInt(val) || 1;
            return Math.ceil(totalDays / interval);
        }
        if (type === 'weekly' && val) {
            // 计算在日期范围内的指定星期几出现次数
            const selectedDays = val.split(',').map(d => parseInt(d));
            let count = 0;
            // 修复：使用独立变量遍历日期，避免修改 start 对象
            const current = new Date(start);
            while (current <= end) {
                if (selectedDays.includes(current.getDay())) count++;
                current.setDate(current.getDate() + 1);
            }
            return count;
        }
        return totalDays;
    };



    // Calculate Duration in Hours
    const calculateDuration = () => {
        const sTime = isCreateMode ? (tempStartHour ? `${tempStartHour}:${tempStartMinute}` : null) : habit?.start_time;
        const eTime = isCreateMode ? (tempEndHour ? `${tempEndHour}:${tempEndMinute}` : null) : habit?.end_time;

        if (!sTime || !eTime) return 0;

        const [sh, sm] = sTime.split(':').map(Number);
        const [eh, em] = eTime.split(':').map(Number);

        let minutes = (eh * 60 + em) - (sh * 60 + sm);
        if (minutes < 0) minutes += 24 * 60; // Simple overnight handling
        return parseFloat((minutes / 60).toFixed(1));
    };

    const dailyDuration = calculateDuration();
    const totalCount = calculateTotalTimes() || 1; // Avoid division by zero
    const completionRate = Math.round((logs.size / totalCount) * 100);
    const totalHours = Math.round(logs.size * dailyDuration);

    if (!visible) return null;
    if (!isCreateMode && !habit) return null;

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="chevron-down" size={28} color="#C7C7CC" />
                        </TouchableOpacity>
                        {!isCreateMode && (
                            <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                                <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                            </TouchableOpacity>
                        )}
                    </View>

                    <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 100 }}>

                        {/* Top Section: Title & Stats */}
                        <View style={styles.card}>
                            {/* Breadcrumb Capsule */}
                            <TouchableOpacity
                                style={styles.breadcrumbPill}
                                onPress={() => {
                                    setPickerMode('context');
                                    setShowContextPicker(true);
                                }}
                            >
                                <Ionicons name="flag" size={12} color="#666" style={{ marginRight: 4 }} />
                                <Text style={styles.breadcrumbText} numberOfLines={1}>
                                    {displayParent ? displayParent.title : '关联个人项目...'}
                                </Text>
                                <Ionicons name="chevron-forward" size={12} color="#CCC" style={{ marginLeft: 4 }} />
                            </TouchableOpacity>

                            {/* Title Row */}
                            <View style={styles.titleRow}>
                                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                                    {isEditingTitle || isCreateMode ? (
                                        <TextInput
                                            style={styles.inputTitle}
                                            value={titleInput}
                                            onChangeText={setTitleInput}
                                            autoFocus={isEditingTitle}
                                            onBlur={handleSaveTitle}
                                            onSubmitEditing={handleSaveTitle}
                                            returnKeyType="done"
                                            placeholder="输入行动名称..."
                                            placeholderTextColor="#999"
                                        />
                                    ) : (
                                        <TouchableOpacity onPress={() => setIsEditingTitle(true)} style={{ flex: 1 }}>
                                            <Text style={styles.projectTitle}>{localHabit?.title || titleInput}</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>

                            {/* Thought Template Card - 点击跳转 BioDetailScreen */}
                            {!isCreateMode && (
                                <TouchableOpacity
                                    onPress={() => {
                                        // 先关闭当前 Modal，避免 Modal 与导航器冲突
                                        onClose && onClose();
                                        // 延时导航，等 Modal 关闭动画结束后再跳转
                                        setTimeout(() => {
                                            navigation.navigate('BioDetail', {
                                                bioItem: {
                                                    id: habit.id,
                                                    title: localHabit?.title || titleInput,
                                                    content: content,
                                                    date: habit?.start_date || new Date().toISOString().split('T')[0],
                                                    images: images || [],
                                                },
                                                onSave: async (newItem) => {
                                                    // 保存标题、内容、图片到 habit
                                                    await updatePlanTitle(habit.id, newItem.title);
                                                    await updatePlanThinking(habit.id, newItem.content, newItem.images || []);
                                                    // 同步 @提及 → 关系图谱链接
                                                    await syncMentionLinks(habit.id, 'plan', newItem.content || '');
                                                    onUpdate && onUpdate();
                                                },
                                                onDelete: null,
                                            });
                                        }, 350);
                                    }}
                                    style={styles.thoughtsContainer}
                                >
                                    <View style={styles.thoughtsHeader}>
                                        <Ionicons name="sparkles" size={14} color="#FF9500" style={{ marginRight: 6 }} />
                                        <Text style={styles.thoughtsTitle}>思考与规划</Text>
                                        <Ionicons name="create-outline" size={14} color="#FFCC80" style={{ marginLeft: 'auto' }} />
                                    </View>
                                    <Text style={styles.thoughtsContent} numberOfLines={3}>
                                        {content || '点击编辑项目详情...'}
                                    </Text>
                                    {/* Display Images if any */}
                                    {images && images.length > 0 && (
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                                            {images.map((img, idx) => (
                                                <Image
                                                    key={idx}
                                                    source={{ uri: img }}
                                                    style={{ width: 60, height: 60, borderRadius: 8, marginRight: 8, backgroundColor: '#EEE' }}
                                                />
                                            ))}
                                        </ScrollView>
                                    )}
                                </TouchableOpacity>
                            )}


                        </View>

                        {/* Calendar & Stats Card - 仅当有关联项目(displayParent存在)时才显示 */}
                        {!isCreateMode && !!displayParent && (
                            <View style={[styles.card, { marginTop: 10 }]}>
                                {/* Header & Month Nav */}
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                    <Text style={styles.cardHeaderTitle}>打卡记录</Text>
                                    <View style={styles.monthNav}>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))} style={styles.navBtn}>
                                            <Ionicons name="chevron-back" size={18} color="#666" />
                                        </TouchableOpacity>
                                        <Text style={styles.monthLabel}>
                                            {currentMonth.getFullYear()}.{currentMonth.getMonth() + 1}
                                        </Text>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))} style={styles.navBtn}>
                                            <Ionicons name="chevron-forward" size={18} color="#666" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Stats Info (Merged here) */}
                                <View style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'space-between', // Use space-between with flex:1 children
                                    marginBottom: 16,
                                    backgroundColor: '#F9F9F9',
                                    borderRadius: 12,
                                    paddingVertical: 12
                                }}>
                                    <View style={[styles.statBox, { flex: 1 }]}>
                                        <Text style={styles.statBigValue}>{completionRate}<Text style={styles.statUnit}>%</Text></Text>
                                        <Text style={styles.statLabel}>完成率</Text>
                                    </View>
                                    <View style={styles.statDivider} />
                                    <View style={[styles.statBox, { flex: 1 }]}>
                                        <Text style={styles.statBigValue}>{totalHours}<Text style={styles.statUnit}>h</Text></Text>
                                        <Text style={styles.statLabel}>累计投入</Text>
                                    </View>
                                    <View style={styles.statDivider} />
                                    <View style={[styles.statBox, { flex: 1 }]}>
                                        <Text style={styles.statBigValue}>{streak}</Text>
                                        <Text style={styles.statLabel}>连续天数</Text>
                                    </View>
                                </View>

                                {/* Calendar Heatmap (Smaller Size) */}
                                <CalendarHeatmap
                                    values={heatmapValues}
                                    mode="month"
                                    endDate={currentMonth}
                                    boxSize={16} // Reduced to match list view
                                    onDayPress={() => { }}
                                />
                            </View>
                        )}



                        {/* Plan Info Card */}
                        <View style={[styles.card, { marginTop: 10 }]}>
                            <Text style={styles.cardHeaderTitle}>计划周期与频率</Text>

                            {/* Date Range - 可展开的日期选择区域 */}
                            <TouchableOpacity style={styles.infoRow} onPress={() => setShowDateSection(!showDateSection)}>
                                <View style={styles.infoIconBox}><Ionicons name="calendar-outline" size={22} color="#007AFF" /></View>
                                <Text style={styles.infoLabel}>日期</Text>
                                <Text style={[styles.infoValue, { flex: 1 }]}>
                                    {(() => {
                                        const startD = isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date || '未设置');
                                        const endD = isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date);
                                        if (!endD) return `${startD} - 长期`;
                                        if (startD === endD) return `${startD} (当天)`;
                                        return `${startD} - ${endD}`;
                                    })()}
                                </Text>
                                <Ionicons name={showDateSection ? "chevron-up" : "chevron-forward"} size={16} color={showDateSection ? '#007AFF' : '#C7C7CC'} />
                            </TouchableOpacity>

                            {/* 展开的日期设置 */}
                            {showDateSection && (
                                <View style={{ paddingLeft: 40, paddingRight: 8, paddingBottom: 8 }}>
                                    <TouchableOpacity
                                        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
                                        onPress={() => setShowStartDatePicker(true)}
                                    >
                                        <Text style={{ fontSize: 14, color: '#666', flex: 1 }}>开始日期</Text>
                                        <Text style={{ fontSize: 14, color: '#007AFF', fontWeight: '500' }}>
                                            {isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date || '未设置')}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
                                        onPress={() => setShowEndDatePicker(true)}
                                    >
                                        <Text style={{ fontSize: 14, color: '#666', flex: 1 }}>截止日期</Text>
                                        <Text style={{ fontSize: 14, color: '#007AFF', fontWeight: '500' }}>
                                            {(isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date)) || '长期'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Daily Time */}
                            <TouchableOpacity style={styles.infoRow} onPress={() => openTimePicker('start')}>
                                <View style={styles.infoIconBox}><Ionicons name="time-outline" size={22} color="#FF9500" /></View>
                                <Text style={styles.infoLabel}>每日时间</Text>
                                <Text style={[styles.infoValue, { flex: 1 }]}>
                                    {(isCreateMode ? tempStartHour : habit?.start_time) ? `${isCreateMode ? (tempStartHour + ':' + tempStartMinute) : habit?.start_time} - ${isCreateMode ? (tempEndHour + ':' + tempEndMinute) : habit?.end_time}` : '全天'}
                                </Text>
                                <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                            </TouchableOpacity>

                            {/* Frequency */}
                            <TouchableOpacity style={styles.infoRow} onPress={() => setIsEditingFreq(!isEditingFreq)}>
                                <View style={styles.infoIconBox}><Ionicons name="repeat-outline" size={22} color="#AF52DE" /></View>
                                <Text style={styles.infoLabel}>打卡频率</Text>
                                <Text style={[styles.infoValue, { flex: 1 }]}>{getDetailedFreqText()}</Text>
                                {isEditingFreq ? <Ionicons name="chevron-up" size={16} color="#007AFF" /> : <Ionicons name="chevron-down" size={16} color="#C7C7CC" />}
                            </TouchableOpacity>

                            {/* Freq Edit UI (Conditional) */}
                            {isEditingFreq && (
                                <View style={styles.freqEditContainer}>
                                    {/* 频率类型选择器 */}
                                    <View style={styles.freqTypeSegment}>
                                        {[
                                            { label: '每日', value: 'daily' },
                                            { label: '每周', value: 'weekly' },
                                            { label: '间隔', value: 'interval' }
                                        ].map((opt) => (
                                            <TouchableOpacity
                                                key={opt.value}
                                                style={[styles.freqTypeBtn, tempFreqType === opt.value && styles.freqTypeBtnActive]}
                                                onPress={() => {
                                                    setTempFreqType(opt.value);
                                                    setTempFreqValue('');
                                                    // 修复：切换类型时不立即清空数据库，等用户设置完 value 后再持久化
                                                    // daily 无需额外 value，直接持久化
                                                    if (!isCreateMode && opt.value === 'daily') {
                                                        updatePlanFrequency(habit.id, 'daily', '');
                                                    }
                                                }}
                                            >
                                                <Text style={[styles.freqTypeText, tempFreqType === opt.value && styles.freqTypeTextActive]}>{opt.label}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    {/* 每周：星期选择器 */}
                                    {tempFreqType === 'weekly' && (
                                        <View style={styles.weekContainer}>
                                            <Text style={styles.subLabel}>选择打卡的星期</Text>
                                            <View style={styles.weekRow}>
                                                {[
                                                    { label: '日', value: '0' },
                                                    { label: '一', value: '1' },
                                                    { label: '二', value: '2' },
                                                    { label: '三', value: '3' },
                                                    { label: '四', value: '4' },
                                                    { label: '五', value: '5' },
                                                    { label: '六', value: '6' },
                                                ].map((day) => {
                                                    const selected = tempFreqValue.split(',').filter(Boolean).includes(day.value);
                                                    return (
                                                        <TouchableOpacity
                                                            key={day.value}
                                                            style={[styles.weekBtn, selected && styles.weekBtnActive]}
                                                            onPress={() => {
                                                                // 切换选中态
                                                                const current = tempFreqValue.split(',').filter(Boolean);
                                                                let updated;
                                                                if (selected) {
                                                                    updated = current.filter(d => d !== day.value);
                                                                } else {
                                                                    updated = [...current, day.value].sort();
                                                                }
                                                                const newVal = updated.join(',');
                                                                setTempFreqValue(newVal);
                                                                // 编辑模式实时持久化
                                                                if (!isCreateMode) {
                                                                    updatePlanFrequency(habit.id, 'weekly', newVal);
                                                                }
                                                            }}
                                                        >
                                                            <Text style={[styles.weekBtnText, selected && styles.weekBtnTextActive]}>{day.label}</Text>
                                                        </TouchableOpacity>
                                                    );
                                                })}
                                            </View>
                                        </View>
                                    )}

                                    {/* 间隔：天数输入 */}
                                    {tempFreqType === 'interval' && (
                                        <View style={styles.intervalRow}>
                                            <Text style={{ fontSize: 14, color: '#666' }}>每</Text>
                                            <TextInput
                                                style={styles.intervalInput}
                                                value={tempFreqValue}
                                                onChangeText={(text) => {
                                                    // 只允许数字
                                                    const num = text.replace(/[^0-9]/g, '');
                                                    setTempFreqValue(num);
                                                }}
                                                onBlur={() => {
                                                    // 失焦时持久化
                                                    if (!isCreateMode && tempFreqValue) {
                                                        updatePlanFrequency(habit.id, 'interval', tempFreqValue);
                                                    }
                                                }}
                                                keyboardType="number-pad"
                                                placeholder="2"
                                                placeholderTextColor="#CCC"
                                                maxLength={3}
                                            />
                                            <Text style={{ fontSize: 14, color: '#666' }}>天一次</Text>
                                        </View>
                                    )}
                                </View>
                            )}

                            {/* 打卡单位 */}
                            <TouchableOpacity
                                style={styles.infoRow}
                                onPress={() => {
                                    if (Platform.OS === 'ios') {
                                        ActionSheetIOS.showActionSheetWithOptions(
                                            {
                                                options: ['取消', '次', 'km', 'h', 'min', '页', '自定义...'],
                                                cancelButtonIndex: 0,
                                            },
                                            async (idx) => {
                                                const units = ['', '次', 'km', 'h', 'min', '页'];
                                                if (idx >= 1 && idx <= 5) {
                                                    const u = units[idx];
                                                    setTempUnit(u);
                                                    if (!isCreateMode) {
                                                        await updatePlanUnit(habit.id, u);
                                                        onUpdate && onUpdate();
                                                    }
                                                } else if (idx === 6) {
                                                    // 自定义单位
                                                    Alert.prompt('自定义单位', '请输入打卡单位名称', [
                                                        { text: '取消', style: 'cancel' },
                                                        {
                                                            text: '确定',
                                                            onPress: async (text) => {
                                                                if (text && text.trim()) {
                                                                    setTempUnit(text.trim());
                                                                    if (!isCreateMode) {
                                                                        await updatePlanUnit(habit.id, text.trim());
                                                                        onUpdate && onUpdate();
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    ], 'plain-text', '');
                                                }
                                            }
                                        );
                                    }
                                }}
                            >
                                <View style={styles.infoIconBox}><Ionicons name="speedometer-outline" size={22} color="#34C759" /></View>
                                <Text style={styles.infoLabel}>打卡单位</Text>
                                <Text style={[styles.infoValue, { flex: 1 }]}>{tempUnit || '无 (仅打卡)'}</Text>
                                <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                            </TouchableOpacity>

                            {/* 预计完成次数 */}
                            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                                <View style={styles.infoIconBox}><Ionicons name="flag" size={16} color="#8E8E93" /></View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.infoLabel}>预计完成次数</Text>
                                </View>
                                <Text style={[styles.infoValue, { color: '#34C759', fontWeight: 'bold' }]}>{calculateTotalTimes()} 次</Text>
                            </View>
                        </View>

                        {/* 🧘 专注卡片 — 仅非创建模式 */}
                        {!isCreateMode && (
                            <View style={[styles.card, { marginTop: 16 }]}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Ionicons name="flame" size={18} color="#FF9500" style={{ marginRight: 6 }} />
                                        <Text style={styles.cardHeaderTitle}>专注</Text>
                                    </View>
                                    <Text style={{ fontSize: 13, color: '#8E8E93' }}>
                                        今日 {focusStats.totalMinutes} 分钟（{focusStats.count} 次）
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={{
                                        marginTop: 14,
                                        backgroundColor: themeColor,
                                        borderRadius: 12,
                                        paddingVertical: 12,
                                        alignItems: 'center',
                                        flexDirection: 'row',
                                        justifyContent: 'center',
                                        gap: 8,
                                    }}
                                    onPress={() => setShowFocusTimer(true)}
                                >
                                    <Ionicons name="play" size={18} color="#FFF" />
                                    <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '600' }}>开始专注</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Linked Items Card */}
                        <View style={[styles.card, { marginTop: 16 }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="cube" size={18} color="#34C759" style={{ marginRight: 6 }} />
                                    <Text style={styles.cardHeaderTitle}>关联实体</Text>
                                </View>
                                <TouchableOpacity onPress={() => {
                                    setPickerMode('item');
                                    setShowContextPicker(true);
                                }}>
                                    <Ionicons name="add-circle" size={24} color="#E0E0E0" />
                                </TouchableOpacity>
                            </View>

                            <View>
                                {(isCreateMode ? createLinkedItems : linkedItems).length === 0 ? (
                                    <Text style={styles.emptyLogText}>暂无关联实体</Text>
                                ) : (
                                    (isCreateMode ? createLinkedItems : linkedItems).map((item, index) => (
                                        <View key={item.id + index}>
                                            <View style={styles.linkedItemRow}>
                                                <View style={styles.linkedItemIcon}>
                                                    {item.image ? (
                                                        <Image source={{ uri: item.image }} style={{ width: '100%', height: '100%' }} />
                                                    ) : (
                                                        <Ionicons name="image-outline" size={20} color="#CCC" />
                                                    )}
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.linkedItemTitle}>{item.title}</Text>
                                                    {/* 显示当前单位 */}
                                                    <TouchableOpacity
                                                        onPress={() => {
                                                            if (isCreateMode) return;
                                                            setShowUnitPicker(showUnitPicker === item.id ? null : item.id);
                                                        }}
                                                    >
                                                        <Text style={styles.linkedItemSubtitle}>
                                                            📏 单位: {item.link_unit || '次'}
                                                        </Text>
                                                    </TouchableOpacity>
                                                </View>
                                                <TouchableOpacity onPress={() => {
                                                    // Remove logic
                                                }}>
                                                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                                                </TouchableOpacity>
                                            </View>

                                            {/* 单位选择器 */}
                                            {showUnitPicker === item.id && !isCreateMode && (
                                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingLeft: 50, paddingBottom: 10, gap: 8 }}>
                                                    {['次', 'km', 'h', 'min', '页', '千米'].map(u => (
                                                        <TouchableOpacity
                                                            key={u}
                                                            style={[
                                                                { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F5F5F5' },
                                                                item.link_unit === u && { backgroundColor: '#007AFF' }
                                                            ]}
                                                            onPress={async () => {
                                                                await updateHabitItemUnit(habit.id, item.id, u);
                                                                // 刷新linkedItems
                                                                if (onUpdate) onUpdate();
                                                                setShowUnitPicker(null);
                                                            }}
                                                        >
                                                            <Text style={[
                                                                { fontSize: 12, color: '#666' },
                                                                item.link_unit === u && { color: '#FFF', fontWeight: '600' }
                                                            ]}>{u}</Text>
                                                        </TouchableOpacity>
                                                    ))}
                                                    {/* 自定义单位 */}
                                                    <TouchableOpacity
                                                        style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed' }}
                                                        onPress={() => {
                                                            Alert.prompt('自定义单位', '请输入单位名称', [
                                                                { text: '取消', style: 'cancel' },
                                                                {
                                                                    text: '确定', onPress: async (text) => {
                                                                        if (text && text.trim()) {
                                                                            await updateHabitItemUnit(habit.id, item.id, text.trim());
                                                                            if (onUpdate) onUpdate();
                                                                            setShowUnitPicker(null);
                                                                        }
                                                                    }
                                                                }
                                                            ], 'plain-text', '');
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 12, color: '#999' }}>+ 自定义</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    ))
                                )}
                            </View>
                        </View>

                        {/* 🌿 行动的根 - 仅非创建模式显示 */}
                        {!isCreateMode && (
                            <View style={[styles.card, { marginTop: 16 }]}>
                                <TouchableOpacity
                                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                                    onPress={() => setShowRootSection(!showRootSection)}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Ionicons name="leaf" size={18} color="#4CAF50" style={{ marginRight: 6 }} />
                                        <Text style={styles.cardHeaderTitle}>行动的根</Text>
                                    </View>
                                    <Ionicons
                                        name={showRootSection ? 'chevron-up' : 'chevron-down'}
                                        size={16}
                                        color={showRootSection ? '#4CAF50' : '#C7C7CC'}
                                    />
                                </TouchableOpacity>
                                {showRootSection && (
                                    <View style={{ marginTop: 12 }}>
                                        <Text style={{ fontSize: 13, color: '#999', marginBottom: 8, fontStyle: 'italic' }}>
                                            为什么做这件事？根是被发现的，不是被制造的。
                                        </Text>
                                        <TextInput
                                            style={{
                                                fontSize: 15,
                                                color: '#4A4A4A',
                                                backgroundColor: '#F9FBF7',
                                                borderRadius: 10,
                                                padding: 12,
                                                minHeight: 80,
                                                textAlignVertical: 'top',
                                                borderWidth: 1,
                                                borderColor: '#E8F5E9',
                                            }}
                                            value={rootText}
                                            onChangeText={setRootText}
                                            onBlur={() => {
                                                // 失焦时自动保存根文字
                                                if (habit?.id) {
                                                    updatePlanRoot(habit.id, rootText);
                                                }
                                            }}
                                            placeholder="写下你坚持的理由..."
                                            placeholderTextColor="#C8E6C9"
                                            multiline
                                            returnKeyType="done"
                                        />
                                    </View>
                                )}
                            </View>
                        )}

                        {/* 告别状态标记 */}
                        {!isCreateMode && (habit?.status === 'farewell') && (
                            <View style={[styles.card, { marginTop: 16, backgroundColor: '#FAFAFA', borderWidth: 1, borderColor: '#E0E0E0' }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                    <Ionicons name="leaf" size={18} color="#9E9E9E" style={{ marginRight: 6 }} />
                                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#9E9E9E' }}>🍂 已告别</Text>
                                </View>
                                {habit.farewell_reflection ? (
                                    <Text style={{ fontSize: 14, color: '#999', fontStyle: 'italic', lineHeight: 20 }}>
                                        「{habit.farewell_reflection}」
                                    </Text>
                                ) : (
                                    <Text style={{ fontSize: 13, color: '#CCC' }}>无告别感悟</Text>
                                )}
                            </View>
                        )}

                        {/* Create Button (only create mode) */}
                        {isCreateMode && (
                            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#34C759', marginTop: 20 }]} onPress={handleCreateHabit}>
                                <Text style={styles.actionBtnText}>创建行动</Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>

                    {/* Suggestions List (MOVED TO EDIT MODAL) */}
                    {/* 开始日期选择器 */}
                    <CustomCalendarModal
                        visible={showStartDatePicker}
                        onClose={() => setShowStartDatePicker(false)}
                        onDateSelect={async (date) => {
                            if (isCreateMode) {
                                if (createEndDate && date > createEndDate) {
                                    setCreateEndDate(null);
                                }
                                setCreateStartDate(date);
                            } else {
                                await updatePlanSchedule(habit.id, { start_date: date });
                                // 立即更新本地状态，无需重新打开页面
                                setLocalHabit(prev => ({ ...prev, start_date: date }));
                                onUpdate && onUpdate();
                            }
                            setShowStartDatePicker(false);
                        }}
                        selectedDate={isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date)}
                        title="选择开始日期"
                    />

                    {/* 结束日期选择器 */}
                    <CustomCalendarModal
                        visible={showEndDatePicker}
                        onClose={() => setShowEndDatePicker(false)}
                        onDateSelect={async (date) => {
                            if (isCreateMode) {
                                if (date < createStartDate) {
                                    Alert.alert('日期无效', '截止日期不能早于开始日期');
                                    return;
                                }
                                setCreateEndDate(date);
                            } else {
                                await updatePlanSchedule(habit.id, { end_date: date });
                                // 立即更新本地状态
                                setLocalHabit(prev => ({ ...prev, end_date: date }));
                                onUpdate && onUpdate();
                            }
                            setShowEndDatePicker(false);
                        }}
                        selectedDate={isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date)}
                        title="选择截止日期"
                    />

                    {/* Time Picker Modal */}
                    < Modal visible={showTimePicker} transparent animationType="fade" >
                        <View style={styles.pickerOverlay}>
                            <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowTimePicker(false)} />
                            <View style={styles.pickerContainer}>
                                <View style={styles.pickerHeader}>
                                    <Text style={styles.pickerTitle}>
                                        {timeTarget === 'start' ? '开始时间' : '结束时间'}
                                    </Text>
                                    <TouchableOpacity onPress={handleSaveTime}>
                                        <Text style={styles.pickerDone}>完成</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.wheelRow}>
                                    <WheelPicker
                                        data={HOURS}
                                        selectedValue={timeTarget === 'start' ? tempStartHour : tempEndHour}
                                        onValueChange={timeTarget === 'start' ? setTempStartHour : setTempEndHour}
                                        visible={showTimePicker}
                                    />
                                    <Text style={styles.colon}>:</Text>
                                    <WheelPicker
                                        data={MINUTES}
                                        selectedValue={timeTarget === 'start' ? tempStartMinute : tempEndMinute}
                                        onValueChange={timeTarget === 'start' ? setTempStartMinute : setTempEndMinute}
                                        visible={showTimePicker}
                                    />
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 20 }}>
                                    <TouchableOpacity onPress={() => setTimeTarget('start')} style={{ padding: 10, opacity: timeTarget === 'start' ? 1 : 0.5 }}>
                                        <Text style={{ color: '#007AFF', fontWeight: '600' }}>设置开始</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => setTimeTarget('end')} style={{ padding: 10, opacity: timeTarget === 'end' ? 1 : 0.5 }}>
                                        <Text style={{ color: '#007AFF', fontWeight: '600' }}>设置结束</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal >

                    {/* 内嵌编辑 Modal 已移除 — 现在直接导航到 BioDetailScreen */}

                    {/* Picker (Context or Item) */}
                    < ContextPicker
                        visible={showContextPicker}
                        onClose={() => setShowContextPicker(false)}
                        onSelect={async (ctx) => {
                            if (pickerMode === 'context') {
                                // Project Mode
                                if (isCreateMode) {
                                    setCreateParent(ctx);
                                } else {
                                    // Edit Mode: Update Parent Logic
                                    if (ctx) {
                                        await updatePlanParent(habit.id, ctx.id);
                                        // 立即更新本地状态
                                        setLocalParent(ctx);
                                        if (onUpdateParent) {
                                            // Fallback to prop if provided
                                            onUpdateParent(ctx);
                                        } else {
                                            // 强制覆盖 localHabit 或重新加载
                                            setLocalHabit(prev => ({ ...prev, parent_id: ctx.id }));
                                            if (onUpdate) onUpdate();
                                        }
                                    } else {
                                        // 选择了 "无关联"
                                        await updatePlanParent(habit.id, null);
                                        setLocalHabit(prev => ({ ...prev, parent_id: null }));
                                        setLocalParent(null);
                                        if (onUpdate) onUpdate();
                                    }
                                }
                            } else {
                                // Item Mode
                                if (!ctx) return;
                                if (isCreateMode) {
                                    if (!createLinkedItems.some(i => i.id === ctx.id)) {
                                        setCreateLinkedItems([...createLinkedItems, ctx]);
                                    }
                                } else {
                                    // Edit Mode
                                    if (!linkedItems.some(i => i.id === ctx.id)) {
                                        if (onUpdateItems) onUpdateItems([...linkedItems, ctx]);
                                    }
                                }
                            }
                        }}
                        mode={pickerMode}
                        selectedId={pickerMode === 'context' ? (isCreateMode ? createParent?.id : (localHabit?.parent_id || habit?.parent_id)) : null}
                    />

                    {/* 告别反思 Modal */}
                    <Modal visible={showFarewellModal} transparent animationType="fade">
                        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
                            <View style={{ backgroundColor: '#FFF', borderRadius: 16, padding: 24, width: '85%', maxWidth: 360 }}>
                                <Text style={{ fontSize: 18, fontWeight: '700', color: '#5D4037', textAlign: 'center', marginBottom: 4 }}>🍂 告别这个行动</Text>
                                <Text style={{ fontSize: 14, color: '#999', textAlign: 'center', marginBottom: 16 }}>
                                    这段经历教会了你什么？
                                </Text>
                                <TextInput
                                    style={{
                                        fontSize: 15,
                                        color: '#4A4A4A',
                                        backgroundColor: '#FFF8E1',
                                        borderRadius: 10,
                                        padding: 12,
                                        minHeight: 100,
                                        textAlignVertical: 'top',
                                        borderWidth: 1,
                                        borderColor: '#FFE0B2',
                                        marginBottom: 16,
                                    }}
                                    value={farewellText}
                                    onChangeText={setFarewellText}
                                    placeholder="写下你的感悟...（可留空）"
                                    placeholderTextColor="#FFCC80"
                                    multiline
                                    autoFocus
                                />
                                <View style={{ flexDirection: 'row', gap: 12 }}>
                                    <TouchableOpacity
                                        style={{ flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10 }}
                                        onPress={() => { setShowFarewellModal(false); setFarewellText(''); }}
                                    >
                                        <Text style={{ fontSize: 16, color: '#999' }}>取消</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={{ flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#5D4037', borderRadius: 10 }}
                                        onPress={handleConfirmFarewell}
                                    >
                                        <Text style={{ fontSize: 16, color: '#FFF', fontWeight: '600' }}>确认告别</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal>
                    {/* 专注计时器 */}
                    <FocusTimer
                        visible={showFocusTimer}
                        onClose={() => setShowFocusTimer(false)}
                        habit={habit}
                        onCheckIn={onCheckIn}
                        onComplete={() => {
                            // 刷新日志和专注统计
                            if (habit?.id) {
                                getHabitLogs(habit.id).then(l => setFullLogs(l || []));
                                getTodayFocusStats(habit.id).then(setFocusStats);
                            }
                        }}
                    />
                </View >
            </View >
        </Modal >
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { backgroundColor: '#F4F5F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

    // Premium Card
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },

    // Thinking Editor Styles
    thinkingSection: {
        marginTop: 16,
        marginBottom: 16,
        backgroundColor: '#F7F7F7',
        borderRadius: 12,
        padding: 12,
    },
    thinkingInput: {
        fontSize: 15,
        lineHeight: 22,
        color: '#333',
        minHeight: 80,
    },
    imageGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 12,
        gap: 8,
    },
    imageWrapper: {
        width: 60,
        height: 60,
        borderRadius: 8,
        position: 'relative',
    },
    imageThumb: {
        width: '100%',
        height: '100%',
        borderRadius: 8,
    },
    removeImageBtn: {
        position: 'absolute',
        top: -6,
        right: -6,
        backgroundColor: '#FFF',
        borderRadius: 10,
    },
    addImageBtn: {
        width: 60,
        height: 60,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#DDD',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFF',
    },

    // Suggestion Styles
    suggestionsContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255,255,255,0.98)',
        borderTopWidth: 1,
        borderColor: '#EEE',
        maxHeight: 200,
        paddingBottom: 20, // visible with keyboard
        zIndex: 100,
    },
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#F9F9F9',
    },
    groupTitle: {
        fontSize: 12,
        fontWeight: '600',
    },
    suggestionItem: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#EEE',
    },
    suggestionText: {
        fontSize: 15,
        color: '#333',
    },

    breadcrumbPill: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: '#F2F2F7', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
    breadcrumbText: { fontSize: 12, color: '#666', fontWeight: '500' },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
    projectTitle: { fontSize: 26, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 10, letterSpacing: -0.5 },
    inputTitle: { fontSize: 26, fontWeight: '700', color: '#1C1C1E', flex: 1, borderBottomWidth: 1, borderBottomColor: '#CCC' },

    statusPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
    statusText: { fontSize: 12, fontWeight: '700' },

    divider: { height: 1, backgroundColor: '#F5F5F5', marginBottom: 20 },

    statsGrid: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginBottom: 10 },
    statItem: { alignItems: 'center' },
    statValue: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 4 },
    statLabel: { fontSize: 12, color: '#999' },
    statSeparator: { width: 1, height: 30, backgroundColor: '#F0F0F0' },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600' },

    actionBtn: { marginHorizontal: 20, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 10 },
    actionBtnText: { fontSize: 16, fontWeight: '700' },

    // 日期范围设置样式
    dateRangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
    datePickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
    datePickerText: { fontSize: 14, color: '#333', marginLeft: 6 },
    frequencyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F2F2F7', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
    frequencyBtnText: { fontSize: 15, color: '#333', marginLeft: 8 },
    totalTimesRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E5E5EA' },
    totalTimesLabel: { fontSize: 14, color: '#666' },
    totalTimesValue: { fontSize: 18, fontWeight: '700', color: '#34C759' },

    // Inline Frequency Styles
    freqLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    sectionLabelWithIcon: { fontSize: 13, color: '#999', fontWeight: '600', marginLeft: 6 },

    freqTypeSegment: { flexDirection: 'row', backgroundColor: '#F2F2F7', borderRadius: 10, padding: 3, marginBottom: 16 },
    freqTypeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
    freqTypeBtnActive: { backgroundColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
    freqTypeText: { fontSize: 13, color: '#666', fontWeight: '500' },
    freqTypeTextActive: { color: '#000', fontWeight: '600' },

    weekContainer: { marginVertical: 8 },
    subLabel: { fontSize: 12, color: '#666', marginBottom: 8 },
    weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
    weekBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },
    weekBtnActive: { backgroundColor: '#007AFF' },
    weekBtnText: { fontSize: 14, color: '#666' },
    weekBtnTextActive: { color: '#FFF', fontWeight: '600' },

    intervalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
    intervalInput: { backgroundColor: '#F2F2F7', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, width: 60, textAlign: 'center', marginHorizontal: 10, fontSize: 16 },

    // Linked Items Styles
    itemChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8 },
    itemChipText: { fontSize: 13, color: '#333' },

    // Time Info Styles
    timeInfoContainer: { backgroundColor: '#F2F2F7', borderRadius: 12, padding: 12, marginVertical: 12 },
    timeInfoRow: { flexDirection: 'row', alignItems: 'center' },
    timeInfoLabel: { fontSize: 13, color: '#666', marginLeft: 6, fontWeight: '500' },
    timeInfoValue: { fontSize: 14, color: '#333', fontWeight: '600', marginLeft: 'auto' },

    // Pickers
    pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
    pickerContainer: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 40 },
    pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    pickerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
    pickerDone: { fontSize: 16, color: '#007AFF', fontWeight: '600' },
    wheelRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20 },
    colon: { fontSize: 24, marginHorizontal: 10, fontWeight: 'bold', color: '#333' },

    // Redesign Styles
    checkInBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24 },
    checkInBtnText: { fontSize: 14, fontWeight: '700' },

    statsBand: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 8, backgroundColor: '#FAFAFA', borderRadius: 16, paddingVertical: 16 },
    statBox: { alignItems: 'center' },
    statBigValue: { fontSize: 20, fontWeight: '800', color: '#1C1C1E', fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto' },
    statUnit: { fontSize: 12, fontWeight: '600', color: '#999', marginLeft: 2 },
    statDivider: { width: 1, height: 32, backgroundColor: '#E5E5EA' },

    cardHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },
    monthNav: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 16, padding: 4 },
    navBtn: { padding: 4 },
    monthLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginHorizontal: 8, minWidth: 60, textAlign: 'center' },

    // Logs
    logInputContainer: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#F9F9F9', borderRadius: 16, padding: 12, marginTop: 8, minHeight: 80 },
    logInput: { flex: 1, fontSize: 15, color: '#333', paddingVertical: 4, textAlignVertical: 'top', lineHeight: 22 },
    logSendBtn: { backgroundColor: '#34C759', width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginLeft: 8, marginBottom: 4 },
    emptyLogText: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 24, fontStyle: 'italic', marginBottom: 12 },

    logItem: { flexDirection: 'row', marginBottom: 0 },
    logLeft: { alignItems: 'center', width: 24, marginRight: 12 },
    logDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759', marginTop: 7, zIndex: 1 },
    logLine: { width: 2, backgroundColor: '#F2F2F7', position: 'absolute', top: 15, bottom: -15, left: 3 },
    logContent: { flex: 1, paddingBottom: 20 },
    logDate: { fontSize: 11, color: '#AAA', marginBottom: 3, fontWeight: '500' },
    logText: { fontSize: 15, color: '#333', lineHeight: 22 },

    // Plan Info Row Styles (Refined)
    infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 0.5, borderBottomColor: '#F0F0F0' },
    infoIconBox: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center', marginRight: 12 }, // Removed bg, adjusted size
    infoLabel: { fontSize: 15, color: '#333', fontWeight: '500' },
    infoValue: { fontSize: 15, color: '#666', marginRight: 8, textAlign: 'right' },

    freqEditContainer: { backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12, marginBottom: 12 },

    linkedItemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FAFAFA', borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#F5F5F5' },
    linkedItemIcon: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#EEE', marginRight: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    linkedItemTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
    linkedItemSubtitle: { fontSize: 12, color: '#999', marginTop: 2 },

    // Thoughts Card Styles (Ported from ProjectDetailModal)
    thoughtsContainer: { marginBottom: 16, backgroundColor: '#FFF9F0', borderRadius: 16, padding: 16 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, color: '#DC863B', fontWeight: '700' },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24 },
});

export default ActionDetailModal;
