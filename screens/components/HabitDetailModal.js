import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, Image, TextInput, Keyboard, Platform, ActionSheetIOS } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomCalendarModal from './CustomCalendarModal';
import CalendarHeatmap from './CalendarHeatmap';
import { getSoulAttribute, SOUL_COLORS } from '../constants';
import ContextPicker from './ContextPicker';
import { getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit } from '../../database';

const { width } = Dimensions.get('window');

const HabitDetailModal = ({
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
}) => {
    // Standard State
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [fullLogs, setFullLogs] = useState(null);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');

    const [isEditingFreq, setIsEditingFreq] = useState(false);
    const [tempFreqType, setTempFreqType] = useState('daily');
    const [tempFreqValue, setTempFreqValue] = useState('');
    const [tempUnit, setTempUnit] = useState('');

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

    // Optimistic UI
    const [localHabit, setLocalHabit] = useState(habit);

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
            setCreateEndDate(null);
            setCreateNote('');
            setIsEditingTitle(true);
            setIsEditingFreq(true);
            setLocalHabit({ title: '新建行动', color_type: 'pure' });
            setFullLogs([]);
        } else {
            setLocalHabit(habit);
            if (habit) {
                setTitleInput(habit.title);
                setTempFreqType(habit.frequency_type || 'daily');
                setTempFreqValue(habit.frequency_value || '');
                setTempUnit(habit.unit_template || '');
                setIsEditingTitle(false);
                setIsEditingFreq(false);
            }
        }
    }, [habit, isCreateMode, visible]);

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
                createLinkedItems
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
        if (habit?.id) getHabitLogs(habit.id).then(l => setFullLogs(l || [])); // Refresh logs
    };

    const handleMoreOptions = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options: ['取消', '编辑标题', '删除行动'], destructiveButtonIndex: 2, cancelButtonIndex: 0 },
                async (idx) => {
                    if (idx === 1) setIsEditingTitle(true);
                    else if (idx === 2) {
                        Alert.alert('删除', '确定删除该行动吗？', [{ text: '取消' }, { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(habit.id); onClose(); } }]);
                    }
                }
            );
        }
    };

    // Data Calculation
    const displayParent = isCreateMode ? createParent : parentPlan;
    const soul = isCreateMode ? getSoulAttribute('pure') : getSoulAttribute(localHabit?.color_type || habit?.color_type);
    const themeColor = soul?.main || '#333';

    // Stats
    const calculateStreak = () => {
        if (isCreateMode || logs.size === 0) return 0;
        let streak = 0;
        let current = new Date();
        let currentStr = current.toISOString().split('T')[0];
        if (!logs.has(currentStr)) { // Check yesterday if not today
            current.setDate(current.getDate() - 1);
            currentStr = current.toISOString().split('T')[0];
            if (!logs.has(currentStr)) return 0;
        }
        while (logs.has(current.toISOString().split('T')[0])) {
            streak++;
            current.setDate(current.getDate() - 1);
        }
        return streak;
    };
    const streak = calculateStreak();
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
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                if (selectedDays.includes(d.getDay())) count++;
            }
            return count;
        }
        return totalDays;
    };

    const handleFrequencyPress = () => {
        const options = ['取消', '🗓 每日', '📅 每周 (指定日期)', '⏳ 间隔 (每隔几天)'];
        ActionSheetIOS.showActionSheetWithOptions(
            { options, cancelButtonIndex: 0 },
            async (buttonIndex) => {
                if (buttonIndex === 1) {
                    setTempFreqType('daily');
                    setTempFreqValue('');
                    if (!isCreateMode) await updatePlanFrequency(habit.id, 'daily', '');
                } else if (buttonIndex === 2) {
                    showWeeklyPicker();
                } else if (buttonIndex === 3) {
                    Alert.prompt('设置间隔', '每隔几天进行一次？(输入数字)', (val) => {
                        if (val && !isNaN(val)) {
                            setTempFreqType('interval');
                            setTempFreqValue(val);
                            if (!isCreateMode) updatePlanFrequency(habit.id, 'interval', val);
                        }
                    }, 'plain-text', tempFreqValue, 'numeric');
                }
                if (!isCreateMode && buttonIndex !== 0) onUpdate && onUpdate();
            }
        );
    };

    const showWeeklyPicker = () => {
        const days = [
            { label: '周一', value: '1' }, { label: '周二', value: '2' }, { label: '周三', value: '3' },
            { label: '周四', value: '4' }, { label: '周五', value: '5' }, { label: '周六', value: '6' }, { label: '周日', value: '0' }
        ];

        // Simple approach: ActionSheet multiple times or a dedicated UI? 
        // For consistency and simplicity, let's use a systematic prompt or a simpler sequential picker if needed.
        // Actually, the user wants "select which days". I'll use a prompt with a list instructions or a simpler ActionSheet loop.
        // Better: implement a simple manual picker or just Alert.prompt for comma separated for now? No, that's bad UX.
        // Let's use ActionSheet for single select + "Done" or a simple predefined sets.

        const currentDays = tempFreqValue ? tempFreqValue.split(',') : [];
        const options = ['完成选择', ...days.map(d => `${currentDays.includes(d.value) ? '✅ ' : ''}${d.label}`)];

        ActionSheetIOS.showActionSheetWithOptions(
            { options, cancelButtonIndex: -1 },
            async (idx) => {
                if (idx === 0) {
                    if (currentDays.length === 0) return Alert.alert('提示', '请至少选择一天');
                    setTempFreqType('weekly');
                    if (!isCreateMode) await updatePlanFrequency(habit.id, 'weekly', tempFreqValue);
                    onUpdate && onUpdate();
                } else if (idx > 0) {
                    const dayVal = days[idx - 1].value;
                    let newDays = [...currentDays];
                    if (newDays.includes(dayVal)) newDays = newDays.filter(d => d !== dayVal);
                    else newDays.push(dayVal);
                    setTempFreqValue(newDays.sort().join(','));
                    // Re-trigger to allow multi-select
                    setTimeout(showWeeklyPicker, 300);
                }
            }
        );
    };

    if (!visible) return null;
    if (!isCreateMode && !habit) return null;

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header */}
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

                        {/* Premium Card: Info Block */}
                        <View style={styles.card}>
                            {/* Breadcrumbs */}
                            {displayParent && (
                                <View style={styles.breadcrumbRow}>
                                    <Ionicons name="flag-outline" size={13} color="#999" />
                                    <Text style={styles.breadcrumbText} numberOfLines={1}>
                                        {displayParent.title}
                                    </Text>
                                </View>
                            )}

                            {/* Title Row */}
                            <View style={styles.titleRow}>
                                {isEditingTitle ? (
                                    <TextInput
                                        style={styles.inputTitle}
                                        value={titleInput}
                                        onChangeText={setTitleInput}
                                        autoFocus
                                        onBlur={handleSaveTitle}
                                        onSubmitEditing={handleSaveTitle}
                                        returnKeyType="done"
                                    />
                                ) : (
                                    <Text style={styles.projectTitle}>{localHabit?.title || titleInput}</Text>
                                )}
                                <View style={[styles.statusPill, { backgroundColor: isCheckedToday ? '#E8F5E9' : '#F2F2F7' }]}>
                                    <Ionicons name={isCheckedToday ? "checkmark-circle" : "ellipse-outline"} size={14} color={isCheckedToday ? "#34C759" : "#999"} style={{ marginRight: 4 }} />
                                    <Text style={[styles.statusText, { color: isCheckedToday ? "#34C759" : "#999" }]}>
                                        {isCheckedToday ? "今日已打卡" : "今日未打卡"}
                                    </Text>
                                </View>
                            </View>

                            {/* Divider */}
                            <View style={styles.divider} />

                            {/* Stats Row */}
                            <View style={styles.statsGrid}>
                                <View style={styles.statItem}>
                                    <Text style={styles.statValue}>{streak}</Text>
                                    <Text style={styles.statLabel}>连续打卡(天)</Text>
                                </View>
                                <View style={styles.statSeparator} />
                                <View style={styles.statItem}>
                                    <Text style={styles.statValue}>{logs.size}</Text>
                                    <Text style={styles.statLabel}>累计(次)</Text>
                                </View>
                                <View style={styles.statSeparator} />
                                <TouchableOpacity style={styles.statItem} onPress={handleFrequencyPress}>
                                    <Text style={styles.statValue}>{getDetailedFreqText()}</Text>
                                    <Text style={styles.statLabel}>频率</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Heatmap Section */}
                            <View style={{ marginTop: 20 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center' }}>
                                    <Text style={styles.sectionLabel}>打卡记录</Text>
                                    <View style={{ flexDirection: 'row' }}>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}>
                                            <Ionicons name="chevron-back" size={20} color="#999" />
                                        </TouchableOpacity>
                                        <Text style={{ marginHorizontal: 12, color: '#666', fontWeight: '500' }}>
                                            {currentMonth.getFullYear()}.{currentMonth.getMonth() + 1}
                                        </Text>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}>
                                            <Ionicons name="chevron-forward" size={20} color="#999" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <CalendarHeatmap
                                    data={heatmapValues}
                                    currentMonth={currentMonth}
                                    onDayPress={() => { }} // Could invoke manual date check-in
                                />
                            </View>
                        </View>

                        {/* Action Button */}
                        {!isCreateMode && (
                            <TouchableOpacity
                                style={[styles.actionBtn, { backgroundColor: isCheckedToday ? '#E0E0E0' : '#34C759' }]}
                                onPress={handleLocalCheckIn}
                                disabled={isCheckedToday} // Disable if done? Or allow multi-punch? Usually disable for simplicity
                            >
                                <Text style={[styles.actionBtnText, { color: isCheckedToday ? '#999' : '#FFF' }]}>
                                    {isCheckedToday ? '今日任务已完成' : '完成今日打卡'}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* Create Mode: 日期和频率设置区域 */}
                        {isCreateMode && (
                            <View style={[styles.card, { marginTop: 16 }]}>
                                <Text style={styles.sectionLabel}>计划周期与频率</Text>

                                {/* 日期范围 */}
                                <View style={styles.dateRangeRow}>
                                    <TouchableOpacity
                                        style={styles.datePickerBtn}
                                        onPress={() => setShowStartDatePicker(true)}
                                    >
                                        <Ionicons name="calendar-outline" size={16} color="#666" />
                                        <Text style={styles.datePickerText}>
                                            {createStartDate ? createStartDate.replace(/-/g, '.') : '开始日期'}
                                        </Text>
                                    </TouchableOpacity>

                                    <Text style={{ color: '#999', marginHorizontal: 8 }}>至</Text>

                                    <TouchableOpacity
                                        style={styles.datePickerBtn}
                                        onPress={() => setShowEndDatePicker(true)}
                                    >
                                        <Ionicons name="calendar-outline" size={16} color="#666" />
                                        <Text style={[styles.datePickerText, { color: createEndDate ? '#333' : '#999' }]}>
                                            {createEndDate ? createEndDate.replace(/-/g, '.') : '截止日期'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* 频率选择 */}
                                <TouchableOpacity
                                    style={styles.frequencyBtn}
                                    onPress={handleFrequencyPress}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Ionicons name="repeat-outline" size={18} color="#007AFF" />
                                        <Text style={styles.frequencyBtnText}>频率: {getDetailedFreqText()}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={18} color="#CCC" />
                                </TouchableOpacity>

                                {/* 总次数计算 */}
                                {calculateTotalTimes() !== null && (
                                    <View style={styles.totalTimesRow}>
                                        <Text style={styles.totalTimesLabel}>预计完成次数</Text>
                                        <Text style={styles.totalTimesValue}>{calculateTotalTimes()} 次</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {isCreateMode && (
                            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#34C759' }]} onPress={handleCreateHabit}>
                                <Text style={styles.actionBtnText}>创建行动</Text>
                            </TouchableOpacity>
                        )}

                    </ScrollView>
                </View>
            </View>

            {/* 开始日期选择器 */}
            <CustomCalendarModal
                visible={showStartDatePicker}
                onClose={() => setShowStartDatePicker(false)}
                onDateSelect={(date) => {
                    setCreateStartDate(date);
                    setShowStartDatePicker(false);
                }}
                selectedDate={createStartDate}
                title="选择开始日期"
            />

            {/* 结束日期选择器 */}
            <CustomCalendarModal
                visible={showEndDatePicker}
                onClose={() => setShowEndDatePicker(false)}
                onDateSelect={(date) => {
                    setCreateEndDate(date);
                    setShowEndDatePicker(false);
                }}
                selectedDate={createEndDate}
                title="选择截止日期"
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { backgroundColor: '#F9F9F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

    // Premium Card
    card: { backgroundColor: '#FFF', borderRadius: 24, padding: 24, marginBottom: 28, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },

    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, opacity: 0.8 },
    breadcrumbText: { fontSize: 13, color: '#666', marginLeft: 6, fontWeight: '500', letterSpacing: 0.2 },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    projectTitle: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 10, letterSpacing: -0.5 },
    inputTitle: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', flex: 1, borderBottomWidth: 1, borderBottomColor: '#CCC' },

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
    dateRangeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 12,
    },
    datePickerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
    },
    datePickerText: {
        fontSize: 14,
        color: '#333',
        marginLeft: 6,
    },
    frequencyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F2F2F7',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 10,
        marginTop: 8,
    },
    frequencyBtnText: {
        fontSize: 15,
        color: '#333',
        marginLeft: 8,
    },
    totalTimesRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    totalTimesLabel: {
        fontSize: 14,
        color: '#666',
    },
    totalTimesValue: {
        fontSize: 18,
        fontWeight: '700',
        color: '#34C759',
    },
});

export default HabitDetailModal;
