import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, Image, TextInput, Keyboard, Platform, ActionSheetIOS } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomCalendarModal from './CustomCalendarModal';
import CalendarHeatmap from './CalendarHeatmap';
import { getSoulAttribute, SOUL_COLORS } from '../constants';
import ContextPicker from './ContextPicker';
import { getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit } from '../../database';

const { width } = Dimensions.get('window');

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
    // Project/Item Picker
    const [showContextPicker, setShowContextPicker] = useState(false);
    const [pickerMode, setPickerMode] = useState('context'); // 'context' | 'item'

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
                            {/* Breadcrumbs - Clickable in Create Mode */}
                            {/* Breadcrumbs - Enable editing in both modes */}
                            <TouchableOpacity
                                style={styles.breadcrumbRow}
                                onPress={() => {
                                    setPickerMode('context');
                                    setShowContextPicker(true);
                                }}
                            >
                                <Ionicons name="flag-outline" size={13} color="#999" />
                                <Text style={styles.breadcrumbText} numberOfLines={1}>
                                    {displayParent ? displayParent.title : '关联个人项目...'}
                                </Text>
                                <Ionicons name="chevron-forward" size={12} color="#999" style={{ marginLeft: 4 }} />
                            </TouchableOpacity>

                            {/* Title Row */}
                            <View style={styles.titleRow}>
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
                                    <Text style={styles.projectTitle}>{localHabit?.title || titleInput}</Text>
                                )}
                                {!isCreateMode && (
                                    <View style={[styles.statusPill, { backgroundColor: isCheckedToday ? '#E8F5E9' : '#F2F2F7' }]}>
                                        <Ionicons name={isCheckedToday ? "checkmark-circle" : "ellipse-outline"} size={14} color={isCheckedToday ? "#34C759" : "#999"} style={{ marginRight: 4 }} />
                                        <Text style={[styles.statusText, { color: isCheckedToday ? "#34C759" : "#999" }]}>
                                            {isCheckedToday ? "今日已打卡" : "今日未打卡"}
                                        </Text>
                                    </View>
                                )}
                            </View>

                            {/* Divider - only show in Detail Mode */}
                            {!isCreateMode && <View style={styles.divider} />}

                            {/* Stats Row - Only show in Detail Mode */}
                            {!isCreateMode && (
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
                                    <TouchableOpacity style={styles.statItem} onPress={() => setIsEditingFreq(!isEditingFreq)}>
                                        <View style={{ alignItems: 'center' }}>
                                            <Text style={styles.statValue}>{getDetailedFreqText()}</Text>
                                            <Text style={[styles.statLabel, { color: isEditingFreq ? '#007AFF' : '#999' }]}>频率</Text>
                                        </View>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Heatmap Section - Only show in Detail Mode */}
                            {!isCreateMode && (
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
                            )}
                        </View>

                        {/* Action Button */}


                        {/* Create Mode / Edit Freq: 日期和频率设置区域 */}
                        {(isCreateMode || isEditingFreq) && (
                            <View style={[styles.card, { marginTop: 16 }]}>
                                <Text style={styles.sectionLabel}>计划周期与频率</Text>

                                {/* 日期范围 (仅创建模式显示，编辑模式暂不支持修改日期) */}
                                {isCreateMode && (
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
                                )}

                                {/* 频率设置区域 - Inline */}
                                <View style={{ marginTop: 16 }}>
                                    <View style={styles.freqLabelRow}>
                                        <Ionicons name="repeat-outline" size={16} color="#666" />
                                        <Text style={styles.sectionLabelWithIcon}>打卡频率</Text>
                                    </View>

                                    {/* Type Segment */}
                                    <View style={styles.freqTypeSegment}>
                                        {[
                                            { label: '每日', value: 'daily' },
                                            { label: '每周', value: 'weekly' },
                                            { label: '间隔', value: 'interval' }
                                        ].map((opt) => {
                                            const isActive = tempFreqType === opt.value;
                                            return (
                                                <TouchableOpacity
                                                    key={opt.value}
                                                    style={[styles.freqTypeBtn, isActive && styles.freqTypeBtnActive]}
                                                    onPress={() => {
                                                        setTempFreqType(opt.value);
                                                        setTempFreqValue(opt.value === 'daily' ? '' : ''); // Reset value
                                                        if (!isCreateMode) updatePlanFrequency(habit.id, opt.value, '');
                                                    }}
                                                >
                                                    <Text style={[styles.freqTypeText, isActive && styles.freqTypeTextActive]}>{opt.label}</Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>

                                    {/* Specific Config UI */}
                                    {tempFreqType === 'weekly' && (
                                        <View style={styles.weekContainer}>
                                            <Text style={styles.subLabel}>选择需要打卡的日子:</Text>
                                            <View style={styles.weekRow}>
                                                {[
                                                    { l: '一', v: '1' }, { l: '二', v: '2' }, { l: '三', v: '3' },
                                                    { l: '四', v: '4' }, { l: '五', v: '5' }, { l: '六', v: '6' }, { l: '日', v: '0' }
                                                ].map((d) => {
                                                    const selected = tempFreqValue.split(',').includes(d.v);
                                                    return (
                                                        <TouchableOpacity
                                                            key={d.v}
                                                            style={[styles.weekBtn, selected && styles.weekBtnActive]}
                                                            onPress={() => {
                                                                const current = tempFreqValue ? tempFreqValue.split(',').filter(x => x) : [];
                                                                let next;
                                                                if (current.includes(d.v)) next = current.filter(x => x !== d.v);
                                                                else next = [...current, d.v];
                                                                const newVal = next.sort().join(',');
                                                                setTempFreqValue(newVal);
                                                                if (!isCreateMode) updatePlanFrequency(habit.id, 'weekly', newVal);
                                                            }}
                                                        >
                                                            <Text style={[styles.weekBtnText, selected && styles.weekBtnTextActive]}>{d.l}</Text>
                                                        </TouchableOpacity>
                                                    )
                                                })}
                                            </View>
                                        </View>
                                    )}

                                    {tempFreqType === 'interval' && (
                                        <View style={styles.intervalRow}>
                                            <Text style={{ color: '#333' }}>每隔</Text>
                                            <TextInput
                                                style={styles.intervalInput}
                                                keyboardType="number-pad"
                                                placeholder="1"
                                                value={tempFreqValue}
                                                onChangeText={(t) => {
                                                    setTempFreqValue(t);
                                                    if (!isCreateMode) updatePlanFrequency(habit.id, 'interval', t);
                                                }}
                                            />
                                            <Text style={{ color: '#333' }}>天打卡一次</Text>
                                        </View>
                                    )}
                                </View>

                                {/* 总次数计算 */}
                                {calculateTotalTimes() !== null && (
                                    <View style={styles.totalTimesRow}>
                                        <Text style={styles.totalTimesLabel}>预计完成次数</Text>
                                        <Text style={styles.totalTimesValue}>{calculateTotalTimes()} 次</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* Linked Items Card */}
                        <View style={[styles.card, { marginTop: 16 }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="cube-outline" size={16} color="#999" />
                                    <Text style={styles.sectionLabelWithIcon}>关联物品</Text>
                                </View>
                                <TouchableOpacity onPress={() => {
                                    setPickerMode('item');
                                    setShowContextPicker(true);
                                }}>
                                    <View style={{ backgroundColor: '#F2F2F7', padding: 6, borderRadius: 12 }}>
                                        <Ionicons name="add" size={18} color="#34C759" />
                                    </View>
                                </TouchableOpacity>
                            </View>

                            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                                {(isCreateMode ? createLinkedItems : linkedItems).map((item, index) => (
                                    <View key={item.id + '_' + index} style={styles.itemChip}>
                                        <Text style={styles.itemChipText}>{item.title}</Text>
                                        <TouchableOpacity onPress={() => {
                                            if (isCreateMode) {
                                                setCreateLinkedItems(prev => prev.filter((_, i) => i !== index));
                                            } else {
                                                // Call prop to remove
                                                if (onUpdateItems) {
                                                    const newItems = linkedItems.filter(i => i.id !== item.id);
                                                    onUpdateItems(newItems);
                                                }
                                            }
                                        }}>
                                            <Ionicons name="close-circle" size={16} color="#C7C7CC" style={{ marginLeft: 6 }} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                                {(isCreateMode ? createLinkedItems : linkedItems).length === 0 && (
                                    <Text style={{ color: '#C7C7CC', fontSize: 13, fontStyle: 'italic' }}>暂无关联物品</Text>
                                )}
                            </View>
                        </View>

                        {/* Action Button (Moved here) */}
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
                    if (createEndDate && date > createEndDate) {
                        setCreateEndDate(null); // Reset end date if start is later
                    }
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
                    if (date < createStartDate) {
                        Alert.alert('日期无效', '截止日期不能早于开始日期');
                        return;
                    }
                    setCreateEndDate(date);
                    setShowEndDatePicker(false);
                }}
                selectedDate={createEndDate}
                title="选择截止日期"
            />

            {/* Picker (Context or Item) */}
            <ContextPicker
                visible={showContextPicker}
                onClose={() => setShowContextPicker(false)}
                onSelect={(ctx) => {
                    if (pickerMode === 'context') {
                        // Project Mode
                        if (isCreateMode) {
                            setCreateParent(ctx);
                        } else {
                            // Edit Mode: Update Parent Logic?
                            if (onUpdateParent) onUpdateParent(ctx);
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
                selectedId={pickerMode === 'context' ? createParent?.id : null}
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

    // Premium Card - 统一与主页面卡片样式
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
        borderWidth: 1,
        borderColor: '#F0F0F0'
    },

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
});

export default ActionDetailModal;
