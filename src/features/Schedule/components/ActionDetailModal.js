import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Image, TextInput, Platform, ActionSheetIOS, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import WheelPicker, { HOURS, MINUTES } from '@shared/components/ui/WheelPicker';

import { getSoulAttribute, SOUL_COLORS, CUSTOM_PALETTE_OPTIONS } from '@shared/theme/constants';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit, getPlanLogs, addPlanLog, updatePlanThinking, syncMentionLinks, getPlanById, updateHabitItemUnit, getHabitLinkedItems, updatePlanSchedule, updatePlanParent, farewellPlan, updatePlanColorType, updatePlanLocation, getCustomColorLabels, addColorLabel, deleteColorLabel } from '@shared/database';
import { calculateStreak as calculateStreakFn } from '../utils/actionHelpers';
import styles from './ActionDetailModal.styles';

// WheelPicker, HOURS, MINUTES → @shared/components/ui/WheelPicker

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
    const [createEndDate, setCreateEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [createNote, setCreateNote] = useState('');
    // 日期选择器状态
    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);
    // Project/Item Picker
    const [showContextPicker, setShowContextPicker] = useState(false);
    const [pickerMode, setPickerMode] = useState('context'); // 'context' | 'item'
    const [showDateSection, setShowDateSection] = useState(false); // 日期展开区域
    const [showUnitPicker, setShowUnitPicker] = useState(null);   // 当前正在设置单位的实体ID
    const [locationText, setLocationText] = useState(habit?.location || '');

    // Thought Template State (Specific Thinking)
    const [content, setContent] = useState('');
    const [images, setImages] = useState([]);


    // 告别 (Farewell)
    const [showFarewellModal, setShowFarewellModal] = useState(false);
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [customColorInput, setCustomColorInput] = useState('');
    const [customLabelInput, setCustomLabelInput] = useState('');
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);

    // 加载用户自定义颜色标签
    const loadUserLabels = async () => {
        const rows = await getCustomColorLabels();
        setUserLabels(rows || []);
    };
    useEffect(() => { loadUserLabels(); }, []);
    const [farewellText, setFarewellText] = useState('');

    // 专注 (Focus Timer)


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
            // 默认结束日期 = 当天（不要默认长期）
            setCreateEndDate(new Date().toISOString().split('T')[0]);
            setCreateNote('');
            setIsEditingTitle(true);
            setIsEditingFreq(true);
            setLocalHabit({ title: '新建行动', color_type: 'pure' });
            setFullLogs([]);
            setContent('');
            setImages([]);
            setLocationText('');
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
                setLocationText(habit.location || '');
                try {
                    setImages(habit.images ? JSON.parse(habit.images) : []);
                } catch (e) {
                    setImages([]);
                }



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

        }
    }, [visible, habit?.id, isCreateMode]);



    const logs = useMemo(() => {
        if (isCreateMode) return new Set();
        if (fullLogs !== null) return new Set(fullLogs.map(l => l.date));
        return habitLogs || new Set();
    }, [fullLogs, habitLogs, isCreateMode]);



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
        // 行动打卡数据直接从 habit_logs 聚合查询，不再为每个关联实体插入冗余 item_logs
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
    const themeColor = soul?.color || '#333';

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
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose} presentationStyle="overFullScreen">
            <Pressable style={styles.overlay} onPress={onClose}>
                <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
                <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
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

                    <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 16, paddingTop: 4 }} bounces={false}>

                        {/* ── Badge + Title (统一风格) ── */}
                        {(() => {
                            const currentColor = localHabit?.color_type || habit?.color_type || 'pure';
                            const attr = getSoulAttribute(currentColor);
                            return (
                                <TouchableOpacity
                                    onPress={() => setShowColorPicker(true)}
                                    style={{
                                        flexDirection: 'row', alignItems: 'center', alignSelf: 'center',
                                        backgroundColor: attr.color + '15',
                                        paddingHorizontal: 12, paddingVertical: 5,
                                        borderRadius: 20, marginBottom: 10,
                                        borderWidth: 1, borderColor: attr.color + '30',
                                    }}
                                >
                                    <Ionicons name="flash" size={10} color={attr.color} style={{ marginRight: 4 }} />
                                    <Text style={{ fontSize: 11, fontWeight: '700', color: attr.color, letterSpacing: 1.2 }}>
                                        {attr.label} · 行动
                                    </Text>
                                    <Ionicons name="chevron-down" size={12} color={attr.color} style={{ marginLeft: 4 }} />
                                </TouchableOpacity>
                            );
                        })()}

                        {/* Title */}
                        {isEditingTitle || isCreateMode ? (
                            <TextInput
                                style={{
                                    fontSize: 24, fontWeight: '800', color: '#1C1C1E',
                                    textAlign: 'center', letterSpacing: -0.3, lineHeight: 32,
                                    marginBottom: 12, padding: 0,
                                }}
                                value={titleInput}
                                onChangeText={setTitleInput}
                                autoFocus={isEditingTitle}
                                onBlur={handleSaveTitle}
                                onSubmitEditing={handleSaveTitle}
                                returnKeyType="done"
                                placeholder="输入行动名称..."
                                placeholderTextColor="#C7C7CC"
                            />
                        ) : (
                            <TouchableOpacity onPress={() => setIsEditingTitle(true)}>
                                <Text style={{
                                    fontSize: 24, fontWeight: '800', color: '#1C1C1E',
                                    textAlign: 'center', letterSpacing: -0.3, lineHeight: 32,
                                    marginBottom: 12,
                                }}>
                                    {localHabit?.title || titleInput}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* Breadcrumb (关联项目) */}
                        <TouchableOpacity
                            onPress={() => { setPickerMode('context'); setShowContextPicker(true); }}
                            style={{
                                flexDirection: 'row', alignItems: 'center', alignSelf: 'center',
                                marginBottom: 16,
                            }}
                        >
                            <Ionicons name="flag-outline" size={13} color={displayParent ? "#999" : "#007AFF"} />
                            <Text style={{ fontSize: 13, color: displayParent ? '#999' : '#007AFF', marginLeft: 4 }} numberOfLines={1}>
                                {displayParent ? displayParent.title : '关联个人项目'}
                            </Text>
                            <Ionicons name="chevron-forward" size={12} color="#CCC" style={{ marginLeft: 2 }} />
                        </TouchableOpacity>

                        {/* ── Single Continuous Detail Card ── */}
                        <View style={[styles.card, { marginTop: 10 }]}>

                            {/* Calendar & Stats - 仅当有关联项目(displayParent存在)时才显示 */}
                            {!isCreateMode && !!displayParent && (
                                <View>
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

                                    {/* Compact Dot Calendar */}
                                    {(() => {
                                        const year = currentMonth.getFullYear();
                                        const month = currentMonth.getMonth();
                                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                                        const soulAttr = getSoulAttribute(localHabit?.color_type || habit?.color_type || 'pure');
                                        const dotColor = soulAttr.color || '#34C759';
                                        const days = [];
                                        for (let d = 1; d <= daysInMonth; d++) {
                                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                                            const isChecked = logs.has(dateStr);
                                            const isToday = dateStr === new Date().toISOString().split('T')[0];
                                            days.push(
                                                <View key={d} style={{ alignItems: 'center', width: 12 }}>
                                                    <View style={{
                                                        width: 8, height: 8, borderRadius: 4,
                                                        backgroundColor: isChecked ? dotColor : '#ECECEC',
                                                        borderWidth: isToday ? 1.5 : 0,
                                                        borderColor: isToday ? dotColor : 'transparent',
                                                    }} />
                                                </View>
                                            );
                                        }
                                        return (
                                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, justifyContent: 'flex-start' }}>
                                                {days}
                                            </View>
                                        );
                                    })()}
                                </View>
                            )}



                            {/* Plan Info Section */}
                            {!isCreateMode && !!displayParent && <View style={{ height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 }} />}
                            <Text style={[styles.cardHeaderTitle, { marginTop: 8 }]}>详情信息</Text>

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

                            {/* 地点 */}
                            <TouchableOpacity
                                style={[styles.infoRow, { borderBottomWidth: 0 }]}
                                onPress={() => {
                                    if (Platform.OS === 'ios') {
                                        Alert.prompt('设置地点', '请输入行动地点', [
                                            {
                                                text: '清除', style: 'destructive', onPress: async () => {
                                                    setLocationText('');
                                                    if (!isCreateMode && habit?.id) {
                                                        await updatePlanLocation(habit.id, null);
                                                        onUpdate && onUpdate();
                                                    }
                                                }
                                            },
                                            { text: '取消', style: 'cancel' },
                                            {
                                                text: '确定', onPress: async (text) => {
                                                    if (text && text.trim()) {
                                                        setLocationText(text.trim());
                                                        if (!isCreateMode && habit?.id) {
                                                            await updatePlanLocation(habit.id, text.trim());
                                                            onUpdate && onUpdate();
                                                        }
                                                    }
                                                }
                                            }
                                        ], 'plain-text', locationText);
                                    }
                                }}
                            >
                                <View style={styles.infoIconBox}><Ionicons name="location-outline" size={22} color="#FF6B6B" /></View>
                                <Text style={styles.infoLabel}>地点</Text>
                                <Text style={[styles.infoValue, { flex: 1 }]}>{locationText || '未设置'}</Text>
                                <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                            </TouchableOpacity>

                            {/* 分割线 */}
                            <View style={{ height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 }} />

                            {/* Linked Items Section */}
                            <View style={{ marginTop: 8 }}>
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
                        </View>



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

                    {/* 颜色标签选择器 Modal */}
                    <Modal visible={showColorPicker} transparent animationType="fade" onRequestClose={() => setShowColorPicker(false)}>
                        <TouchableOpacity
                            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
                            activeOpacity={1}
                            onPress={() => setShowColorPicker(false)}
                        >
                            <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 34, paddingTop: 20, paddingHorizontal: 20 }}>
                                <Text style={{ fontSize: 17, fontWeight: '700', color: '#1C1C1E', marginBottom: 16, textAlign: 'center' }}>🎨 选择颜色标签</Text>

                                {/* 预设 + 用户自定义标签（统一展示） */}
                                <Text style={{ fontSize: 13, color: '#999', marginBottom: 10 }}>标签（长按删除自定义标签）</Text>
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                                    {/* 系统预设 */}
                                    {Object.entries(SOUL_COLORS).map(([key, val]) => {
                                        const currentColor = localHabit?.color_type || habit?.color_type || 'pure';
                                        return (
                                            <TouchableOpacity
                                                key={key}
                                                onPress={async () => {
                                                    setLocalHabit(prev => ({ ...prev, color_type: key }));
                                                    if (!isCreateMode && habit?.id) {
                                                        await updatePlanColorType(habit.id, key);
                                                        onUpdate && onUpdate();
                                                    }
                                                    setShowColorPicker(false);
                                                }}
                                                style={{
                                                    flexDirection: 'row', alignItems: 'center',
                                                    paddingHorizontal: 12, paddingVertical: 8,
                                                    borderRadius: 20,
                                                    backgroundColor: currentColor === key ? val.color + '20' : '#F5F5F5',
                                                    borderWidth: currentColor === key ? 1.5 : 0,
                                                    borderColor: val.color,
                                                }}
                                            >
                                                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: val.color, marginRight: 6 }} />
                                                <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{val.label}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* 用户自定义标签 */}
                                    {userLabels.map(ul => {
                                        const currentColor = localHabit?.color_type || habit?.color_type || 'pure';
                                        const ulKey = `custom|${ul.color}|${ul.label}`;
                                        return (
                                            <TouchableOpacity
                                                key={ul.key}
                                                onPress={async () => {
                                                    setLocalHabit(prev => ({ ...prev, color_type: ulKey }));
                                                    if (!isCreateMode && habit?.id) {
                                                        await updatePlanColorType(habit.id, ulKey);
                                                        onUpdate && onUpdate();
                                                    }
                                                    setShowColorPicker(false);
                                                }}
                                                onLongPress={() => {
                                                    Alert.alert('删除标签', `确定删除「${ul.label}」？`, [
                                                        { text: '取消', style: 'cancel' },
                                                        {
                                                            text: '删除', style: 'destructive', onPress: async () => {
                                                                await deleteColorLabel(ul.key);
                                                                loadUserLabels();
                                                            }
                                                        },
                                                    ]);
                                                }}
                                                style={{
                                                    flexDirection: 'row', alignItems: 'center',
                                                    paddingHorizontal: 12, paddingVertical: 8,
                                                    borderRadius: 20,
                                                    backgroundColor: currentColor === ulKey ? ul.color + '20' : '#F5F5F5',
                                                    borderWidth: currentColor === ulKey ? 1.5 : 0,
                                                    borderColor: ul.color,
                                                }}
                                            >
                                                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: ul.color, marginRight: 6 }} />
                                                <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{ul.label}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                    {/* + 添加 按钮 */}
                                    <TouchableOpacity
                                        onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                                        style={{
                                            flexDirection: 'row', alignItems: 'center',
                                            paddingHorizontal: 12, paddingVertical: 8,
                                            borderRadius: 20,
                                            backgroundColor: '#F5F5F5',
                                            borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed',
                                        }}
                                    >
                                        <Ionicons name="add" size={16} color="#999" />
                                        <Text style={{ fontSize: 13, color: '#999', marginLeft: 2 }}>添加</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* 新增标签区（点击 + 后展开）*/}
                                {showAddSection && (
                                    <View>
                                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                                            {CUSTOM_PALETTE_OPTIONS.map((c) => (
                                                <TouchableOpacity
                                                    key={c}
                                                    onPress={() => { setCustomColorInput(c); setCustomLabelInput(''); }}
                                                    style={{
                                                        width: 32, height: 32, borderRadius: 16, backgroundColor: c,
                                                        borderWidth: customColorInput === c ? 3 : 0, borderColor: '#1C1C1E',
                                                    }}
                                                />
                                            ))}
                                        </View>

                                        {customColorInput ? (
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                                                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: customColorInput, marginRight: 10 }} />
                                                <TextInput
                                                    style={{ flex: 1, height: 40, borderRadius: 10, backgroundColor: '#F5F5F5', paddingHorizontal: 12, fontSize: 14, color: '#1C1C1E' }}
                                                    placeholder="输入标签名称…"
                                                    placeholderTextColor="#C7C7CC"
                                                    value={customLabelInput}
                                                    onChangeText={setCustomLabelInput}
                                                    returnKeyType="done"
                                                    onSubmitEditing={async () => {
                                                        if (customLabelInput.trim()) {
                                                            const labelName = customLabelInput.trim();
                                                            const key = `ul_${Date.now()}`;
                                                            await addColorLabel(key, customColorInput, labelName);
                                                            await loadUserLabels();
                                                            // 同时选中这个新标签
                                                            const val = `custom|${customColorInput}|${labelName}`;
                                                            setLocalHabit(prev => ({ ...prev, color_type: val }));
                                                            if (!isCreateMode && habit?.id) {
                                                                await updatePlanColorType(habit.id, val);
                                                                onUpdate && onUpdate();
                                                            }
                                                            setCustomColorInput(''); setCustomLabelInput('');
                                                        }
                                                    }}
                                                />
                                                <TouchableOpacity
                                                    onPress={async () => {
                                                        if (customLabelInput.trim()) {
                                                            const labelName = customLabelInput.trim();
                                                            const key = `ul_${Date.now()}`;
                                                            await addColorLabel(key, customColorInput, labelName);
                                                            await loadUserLabels();
                                                            const val = `custom|${customColorInput}|${labelName}`;
                                                            setLocalHabit(prev => ({ ...prev, color_type: val }));
                                                            if (!isCreateMode && habit?.id) {
                                                                await updatePlanColorType(habit.id, val);
                                                                onUpdate && onUpdate();
                                                            }
                                                            setCustomColorInput(''); setCustomLabelInput('');
                                                        }
                                                    }}
                                                    style={{ marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: customColorInput, borderRadius: 8 }}
                                                >
                                                    <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>添加</Text>
                                                </TouchableOpacity>
                                            </View>
                                        ) : null}
                                    </View>
                                )}

                                <TouchableOpacity
                                    onPress={() => setShowColorPicker(false)}
                                    style={{ paddingVertical: 12, alignItems: 'center' }}
                                >
                                    <Text style={{ fontSize: 15, color: '#999' }}>取消</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    </Modal>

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

                </Pressable >
            </Pressable >
        </Modal >
    );
};


export default ActionDetailModal;
