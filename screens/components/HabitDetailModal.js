import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, Alert, Image, TextInput, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomCalendarModal from './CustomCalendarModal';
import CalendarHeatmap from './CalendarHeatmap';
import { getSoulAttribute, SOUL_COLORS } from '../constants';
import ContextPicker from './ContextPicker';
import { getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit } from '../../database';
// COLORS defined locally below

const { width } = Dimensions.get('window');

/**
 * 习惯/任务详情模态框 - 重新设计版
 * 支持关联: 长期目标、项目、物品
 */
const COLORS = { accent: '#FF6B6B' }; // Define locally if not imported

const HabitDetailModal = ({
    visible,
    onClose,
    habit,
    parentPlan,      // 关联的长期目标/项目
    habitLogs,
    linkedItems = [], // 关联的物品列表
    onCheckIn,
    onUpdate,
    onDelete,
    onUpdateParent,   // 更新关联目标
    onUpdateItems,    // 更新关联物品

    // Create Mode Props
    isCreateMode = false,
    onCreate, // (title, parentId, targetVal, colorType, unitTemplate, freqType, freqValue, linkedItems) => Promise
}) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [isParentPickerVisible, setIsParentPickerVisible] = useState(false);
    const [isItemPickerVisible, setIsItemPickerVisible] = useState(false);
    const [fullLogs, setFullLogs] = useState(null);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');

    const [isEditingFreq, setIsEditingFreq] = useState(false);
    const [tempFreqType, setTempFreqType] = useState('daily');
    const [tempFreqValue, setTempFreqValue] = useState('');
    const [tempUnit, setTempUnit] = useState('');

    // Create Mode Local State
    const [createParent, setCreateParent] = useState(null);
    const [createLinkedItems, setCreateLinkedItems] = useState([]);
    const [createTargetValue, setCreateTargetValue] = useState('');
    const [createColorType, setCreateColorType] = useState('pure');

    // Target Date Logic
    const [createTargetGoalType, setCreateTargetGoalType] = useState('days'); // 'days' | 'date'
    const [createTargetDate, setCreateTargetDate] = useState(null);
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);

    // Optimistic UI state
    const [localHabit, setLocalHabit] = useState(habit);

    useEffect(() => {
        if (isCreateMode) {
            // Initialize for Creation
            setTitleInput('');
            setTempFreqType('daily');
            setTempFreqValue('');
            setTempUnit('');
            setCreateParent(parentPlan || null); // Can pass initial parent
            setCreateLinkedItems([]);
            setCreateTargetValue('');
            setCreateColorType('pure');
            setIsEditingTitle(true); // Auto focus title
            setIsEditingFreq(true);  // Show freq settings
            setLocalHabit({ title: '新建习惯', color_type: 'pure' }); // Dummy for UI
            setFullLogs([]);
        } else {
            // Initialize for Editing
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
    }, [habit, isCreateMode, visible]); // Reset on visibility change

    // Derive logs Set and Heatmap Data (Hooks must be unconditional)
    const logs = useMemo(() => {
        if (isCreateMode) return new Set();
        if (fullLogs !== null) {
            return new Set(fullLogs.map(l => l.date));
        }
        return habitLogs || new Set();
    }, [fullLogs, habitLogs, isCreateMode]);

    const heatmapValues = useMemo(() => {
        if (isCreateMode) return {};
        const map = {};
        logs.forEach(dateStr => {
            if (!map[dateStr]) map[dateStr] = [];
            if (habit?.color_type) map[dateStr].push(habit.color_type);
        });
        return map;
    }, [logs, habit?.color_type, isCreateMode]);

    // 获取完整日志数据（仅编辑模式）
    useEffect(() => {
        if (!isCreateMode && visible && habit?.id) {
            getHabitLogs(habit.id).then(logs => setFullLogs(logs || []));
        }
    }, [visible, habit?.id, isCreateMode]);

    if (!visible) return null;
    if (!isCreateMode && !habit) return null;

    // Handle Title Save (Edit Mode)
    const handleSaveTitle = async () => {
        if (isCreateMode) return; // In create mode, just update state
        if (!titleInput.trim()) {
            Alert.alert('提示', '标题不能为空');
            return;
        }
        if (titleInput.trim() !== habit.title) {
            await updatePlanTitle(habit.id, titleInput.trim());
            onUpdate && onUpdate();
        }
        setIsEditingTitle(false);
    };

    const handleSaveFreq = async () => {
        if (isCreateMode) {
            // In create mode, just collapse. Content is saved on "Create"
            setIsEditingFreq(false);
            return;
        }
        // ... (Existing Edit Logic)
        setLocalHabit(prev => ({
            ...prev,
            frequency_type: tempFreqType,
            frequency_value: tempFreqValue,
            unit_template: tempUnit
        }));

        await updatePlanFrequency(habit.id, tempFreqType, tempFreqValue);
        await updatePlanUnit(habit.id, tempUnit);
        onUpdate && onUpdate();
        setIsEditingFreq(false);
    };

    // Handle Create Action
    const handleCreateHabit = async () => {
        if (!titleInput.trim()) {
            Alert.alert('提示', '请输入习惯标题');
            return;
        }
        if (onCreate) {
            await onCreate(
                titleInput.trim(),
                createParent?.id || null,
                createTargetValue,
                createColorType,
                tempUnit,
                tempFreqType,
                tempFreqValue,
                createLinkedItems
            );
        }
        onClose();
    };

    // Helper to get current display data
    const displayParent = isCreateMode ? createParent : parentPlan;
    const displayLinkedItems = isCreateMode ? createLinkedItems : linkedItems;
    const displaySoul = isCreateMode ? getSoulAttribute(createColorType) : getSoulAttribute(localHabit?.color_type || habit?.color_type);

    // Get Human Readable Frequency
    const getFreqText = () => {
        const type = tempFreqType || 'daily';
        const val = tempFreqValue;
        if (type === 'daily') return '每日';
        if (type === 'interval') return `每隔 ${val} 天`;
        if (type === 'weekly') {
            const days = (val || '').split(',')
                .filter(Boolean)
                .sort((a, b) => {
                    const da = a === '0' ? 7 : parseInt(a);
                    const db = b === '0' ? 7 : parseInt(b);
                    return da - db;
                })
                .map(d => {
                    const map = { '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '0': '日', '7': '日' };
                    return map[d];
                })
                .join('、');
            return `每周${days}`;
        }
        return '未知';
    };

    // --- Statistics Logic (Edit Mode Only) ---
    const totalDays = logs.size;
    const getMonthStats = () => {
        // ... (Same as before)
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        let count = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            if (logs.has(dateStr)) count++;
        }
        return Math.round((count / daysInMonth) * 100);
    };
    const monthCompletion = isCreateMode ? 0 : getMonthStats();

    const getValueStats = () => {
        if (isCreateMode) return null;
        if (!habit.unit_template || !fullLogs || fullLogs.length === 0) return null;
        // ... (Same logic, simple copy)
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        let monthTotal = 0;
        let allTotal = 0;
        (fullLogs || []).forEach(log => {
            const val = parseFloat(log.value);
            if (!isNaN(val)) {
                allTotal += val;
                const logDate = new Date(log.date);
                if (logDate.getFullYear() === year && logDate.getMonth() === month) {
                    monthTotal += val;
                }
            }
        });
        return { monthTotal, allTotal, unit: habit.unit_template };
    };
    const valueStats = getValueStats();

    const calculateStreak = () => {
        if (isCreateMode || logs.size === 0) return 0;
        // ... (Same logic)
        let streak = 0;
        let current = new Date();
        let currentStr = current.toISOString().split('T')[0];
        if (!logs.has(currentStr)) {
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

    // Sprint Progress
    const target = isCreateMode ? (parseInt(createTargetValue) || 30) : habit.target_value;
    const hasTarget = !!(target && target > 0);
    const progress = isCreateMode ? 0 : (hasTarget ? Math.min(totalDays / target, 1) : 0);

    const soul = displaySoul;
    const isCheckedToday = logs.has(new Date().toISOString().split('T')[0]);

    // Handle Local CheckIn (Edit Mode Only)
    const handleLocalCheckIn = () => {
        if (isCreateMode) return;

        if (onCheckIn) {
            const today = new Date().toISOString().split('T')[0];
            const currentLogs = fullLogs || (habitLogs ? Array.from(habitLogs).map(d => ({ date: d })) : []);
            const isDoneLocally = currentLogs.some(l => l.date === today);

            if (!isDoneLocally && habit.unit_template) {
                Alert.prompt(
                    '量化打卡',
                    `请输入本次完成的数值 (单位: ${habit.unit_template})`,
                    [
                        { text: '取消', style: 'cancel' },
                        {
                            text: '确定',
                            onPress: (val) => {
                                const numVal = parseFloat(val);
                                executeCheckIn(val ? numVal : null, habit.unit_template);
                            }
                        }
                    ],
                    'plain-text',
                    ''
                );
            } else {
                executeCheckIn();
            }
        }
    };

    const executeCheckIn = async (value = null, unit = null) => {
        const today = new Date().toISOString().split('T')[0];
        const currentLogs = fullLogs || (habitLogs ? Array.from(habitLogs).map(d => ({ date: d })) : []);
        const isDoneLocally = currentLogs.some(l => l.date === today);
        let newLogs;
        if (isDoneLocally) {
            newLogs = currentLogs.filter(l => l.date !== today);
        } else {
            newLogs = [...currentLogs, { date: today, value, unit }];
        }
        setFullLogs(newLogs);
        await onCheckIn(habit.id, value, unit);
        const fetched = await getHabitLogs(habit.id);
        setFullLogs(fetched || []);
    };

    // Delete Handle
    const handleDelete = () => {
        // ... (Same)
        Alert.alert(
            '删除任务',
            `确定要删除「${habit.title}」吗？所有的打卡记录也将被删除，且无法恢复。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: () => onDelete(habit.id)
                }
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.container, isCreateMode && { height: '85%' }]}>
                    {/* ===== Header ===== */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="chevron-down" size={28} color="#666" />
                        </TouchableOpacity>
                        {isCreateMode && (
                            <Text style={{ fontSize: 17, fontWeight: '600', flex: 1, textAlign: 'center' }}>新建习惯</Text>
                        )}
                        <View style={{ flex: 1 }} />
                        {!isCreateMode && (
                            <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                            </TouchableOpacity>
                        )}
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                        {/* ===== Title Card ===== */}
                        {/* Support Color Type Selection in Create Mode */}
                        <View style={[styles.card, { backgroundColor: soul.color + '15', borderColor: soul.color + '30' }]}>
                            <View style={styles.titleRow}>
                                {/* Soul Icon / Color Picker Trigger */}
                                <TouchableOpacity
                                    style={[styles.soulIcon, { backgroundColor: soul.color }]}
                                    disabled={!isCreateMode}
                                    onPress={() => {
                                        // Simple Color Toggle for Create Mode Demo
                                        const keys = Object.keys(SOUL_COLORS);
                                        const currentIndex = keys.indexOf(createColorType);
                                        const nextIndex = (currentIndex + 1) % keys.length;
                                        setCreateColorType(keys[nextIndex]);
                                    }}
                                >
                                    <Ionicons name="flame" size={20} color="#FFF" />
                                </TouchableOpacity>

                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    {isEditingTitle ? (
                                        <TextInput
                                            style={[styles.habitTitle, { borderBottomWidth: 1, borderBottomColor: '#CCC', paddingVertical: 0 }]}
                                            value={titleInput}
                                            onChangeText={setTitleInput}
                                            placeholder="习惯标题 (如: 晨跑)"
                                            autoFocus={isCreateMode} // Auto focus on create
                                            onBlur={() => !isCreateMode && handleSaveTitle()}
                                            onSubmitEditing={() => !isCreateMode && handleSaveTitle()}
                                            returnKeyType="done"
                                        />
                                    ) : (
                                        <TouchableOpacity onPress={() => setIsEditingTitle(true)}>
                                            <Text style={styles.habitTitle}>{titleInput || habit.title}</Text>
                                        </TouchableOpacity>
                                    )}
                                    <View style={styles.tagRow}>
                                        <View style={[styles.tag, { backgroundColor: soul.color }]}>
                                            <Text style={styles.tagText}>{soul.label}</Text>
                                        </View>
                                        <Text style={styles.tagDesc}>{isCreateMode ? '点击图标切换' : soul.desc}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Action Context Chips (Moved to Header) */}
                            {!isCreateMode && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, paddingLeft: 56, gap: 8 }}>
                                    {/* Project Chip */}
                                    <TouchableOpacity
                                        onPress={() => setIsParentPickerVisible(true)}
                                        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: displayParent ? '#FFF9C4' : 'rgba(255,255,255,0.6)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: displayParent ? '#FBC02D' : 'rgba(0,0,0,0.05)' }}
                                    >
                                        <Ionicons name="star" size={12} color={displayParent ? "#FBC02D" : "#999"} style={{ marginRight: 4 }} />
                                        <Text style={{ fontSize: 12, color: displayParent ? "#F57F17" : "#999", fontWeight: '500' }}>
                                            {displayParent ? displayParent.title : "关联项目"}
                                        </Text>
                                    </TouchableOpacity>

                                    {/* Items Chip */}
                                    <TouchableOpacity
                                        onPress={() => setIsItemPickerVisible(true)}
                                        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: displayLinkedItems.length > 0 ? '#E8F5E9' : 'rgba(255,255,255,0.6)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: displayLinkedItems.length > 0 ? '#43A047' : 'rgba(0,0,0,0.05)' }}
                                    >
                                        <Ionicons name="cube" size={12} color={displayLinkedItems.length > 0 ? "#43A047" : "#999"} style={{ marginRight: 4 }} />
                                        <Text style={{ fontSize: 12, color: displayLinkedItems.length > 0 ? "#2E7D32" : "#999", fontWeight: '500' }}>
                                            {displayLinkedItems.length > 0 ? `${displayLinkedItems.length}个物品` : "关联物品"}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>




                        {/* ===== Challenge / Target (Editable in Create Mode) ===== */}
                        {(isCreateMode || hasTarget) && (
                            <View style={styles.card}>
                                <View style={styles.cardHeader}>
                                    <Ionicons name="compass" size={18} color="#FF9500" />
                                    <Text style={styles.cardTitle}>行动规划</Text>
                                </View>
                                {isCreateMode ? (
                                    <View style={{ marginTop: 8 }}>
                                        {/* Toggle: Days vs Date */}
                                        <View style={{ flexDirection: 'row', marginBottom: 12, backgroundColor: '#F2F2F7', borderRadius: 8, padding: 2 }}>
                                            <TouchableOpacity
                                                onPress={() => setCreateTargetGoalType('days')}
                                                style={{ flex: 1, paddingVertical: 6, alignItems: 'center', backgroundColor: createTargetGoalType === 'days' ? '#FFF' : 'transparent', borderRadius: 6, shadowColor: createTargetGoalType === 'days' ? '#000' : 'transparent', shadowOpacity: 0.1, shadowRadius: 2 }}
                                            >
                                                <Text style={{ fontSize: 13, fontWeight: createTargetGoalType === 'days' ? '600' : '400', color: createTargetGoalType === 'days' ? '#333' : '#999' }}>按天数</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => setCreateTargetGoalType('date')}
                                                style={{ flex: 1, paddingVertical: 6, alignItems: 'center', backgroundColor: createTargetGoalType === 'date' ? '#FFF' : 'transparent', borderRadius: 6, shadowColor: createTargetGoalType === 'date' ? '#000' : 'transparent', shadowOpacity: 0.1, shadowRadius: 2 }}
                                            >
                                                <Text style={{ fontSize: 13, fontWeight: createTargetGoalType === 'date' ? '600' : '400', color: createTargetGoalType === 'date' ? '#333' : '#999' }}>按日期</Text>
                                            </TouchableOpacity>
                                        </View>

                                        {createTargetGoalType === 'days' ? (
                                            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 8, padding: 8 }}>
                                                <TextInput
                                                    style={{ flex: 1, fontSize: 16, color: '#333' }}
                                                    placeholder="目标天数 (如: 30)"
                                                    keyboardType="numeric"
                                                    value={createTargetValue}
                                                    onChangeText={setCreateTargetValue}
                                                />
                                                <Text style={{ color: '#666', marginLeft: 8 }}>天</Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                onPress={() => {
                                                    Keyboard.dismiss();
                                                    setIsCalendarVisible(true);
                                                }}
                                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 8, padding: 12 }}
                                            >
                                                <Ionicons name="calendar-outline" size={20} color="#999" />
                                                <Text style={{ flex: 1, marginLeft: 8, fontSize: 16, color: createTargetDate ? '#333' : '#999' }}>
                                                    {createTargetDate ? `截止至: ${createTargetDate}` : '选择截止日期'}
                                                </Text>
                                                {createTargetDate && <Text style={{ fontSize: 12, color: COLORS.accent }}>(共 {createTargetValue} 天)</Text>}
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                ) : (
                                    <>
                                        <View style={styles.progressWrap}>
                                            <View style={styles.progressBg}>
                                                <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: soul.color }]} />
                                            </View>
                                            <Text style={styles.progressLabel}>{totalDays} / {target}</Text>
                                        </View>
                                        <Text style={styles.motivationText}>
                                            {progress < 0.2 ? "万事开头难，冲！行动起来 🚀" :
                                                progress < 0.5 ? "保持节奏，你的行动很有力！💪" :
                                                    progress < 0.8 ? "胜利在望，继续行动！🏔️" :
                                                        "即将达成成就，你是行动派！🏆"}
                                        </Text>
                                    </>
                                )}

                                <View style={{ height: 1, backgroundColor: '#EEE', marginVertical: 20 }} />

                                {/* Frequency Section */}
                                <View>
                                    <Text style={{ fontSize: 13, color: '#666', marginBottom: 8, fontWeight: '600' }}>
                                        行动频率 (Frequency)
                                    </Text>

                                    {!isEditingFreq ? (
                                        <TouchableOpacity onPress={() => setIsEditingFreq(true)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12 }}>
                                            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#E5E5EA', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                                                <Ionicons name={tempFreqType === 'daily' ? 'calendar' : tempFreqType === 'weekly' ? 'calendar-number' : 'hourglass'} size={18} color="#666" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 13, color: '#999', marginBottom: 2 }}>当前设置</Text>
                                                <Text style={{ fontSize: 16, color: '#333', fontWeight: '600' }}>{getFreqText()}</Text>
                                            </View>
                                            <Ionicons name="chevron-down" size={16} color="#CCC" />
                                        </TouchableOpacity>
                                    ) : (
                                        <View style={{ backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12 }}>
                                            {/* Frequency Buttons */}
                                            <View style={{ flexDirection: 'row', backgroundColor: '#E5E5EA', borderRadius: 10, padding: 3, marginBottom: 15 }}>
                                                {['daily', 'interval', 'weekly'].map((type) => (
                                                    <TouchableOpacity
                                                        key={type}
                                                        onPress={() => setTempFreqType(type)}
                                                        style={{
                                                            flex: 1, paddingVertical: 8, alignItems: 'center',
                                                            backgroundColor: tempFreqType === type ? '#FFF' : 'transparent',
                                                            borderRadius: 8,
                                                            shadowColor: tempFreqType === type ? '#000' : 'transparent',
                                                            shadowOpacity: tempFreqType === type ? 0.1 : 0,
                                                            shadowRadius: 2,
                                                            shadowOffset: { width: 0, height: 1 }
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 13, fontWeight: tempFreqType === type ? '600' : '500', color: tempFreqType === type ? '#000' : '#8E8E93' }}>
                                                            {type === 'daily' ? '每日' : type === 'interval' ? '间隔' : '每周'}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>

                                            {tempFreqType === 'interval' && (
                                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 15 }}>
                                                    <Text style={{ fontSize: 15, color: '#333' }}>每隔</Text>
                                                    <TextInput
                                                        style={{
                                                            fontSize: 24, fontWeight: '700', color: COLORS.accent,
                                                            borderBottomWidth: 2, borderBottomColor: COLORS.accent + '40',
                                                            paddingHorizontal: 4, marginHorizontal: 12, textAlign: 'center', minWidth: 60,
                                                            backgroundColor: 'transparent'
                                                        }}
                                                        value={tempFreqValue}
                                                        onChangeText={setTempFreqValue}
                                                        placeholder="1"
                                                        placeholderTextColor="#CCC"
                                                        keyboardType="numeric"
                                                    />
                                                    <Text style={{ fontSize: 15, color: '#333' }}>天</Text>
                                                </View>
                                            )}

                                            {tempFreqType === 'weekly' && (
                                                <View style={{ marginBottom: 15 }}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                                        {['一', '二', '三', '四', '五', '六', '日'].map((day, index) => {
                                                            const jsDayIndex = (index + 1) % 7;
                                                            const isSelected = (tempFreqValue || '').split(',').includes(String(jsDayIndex));
                                                            return (
                                                                <TouchableOpacity
                                                                    key={index}
                                                                    onPress={() => {
                                                                        let vals = (tempFreqValue || '').split(',').filter(v => v);
                                                                        if (isSelected) vals = vals.filter(v => v !== String(jsDayIndex));
                                                                        else vals.push(String(jsDayIndex));
                                                                        setTempFreqValue(vals.join(','));
                                                                    }}
                                                                    style={{
                                                                        width: 32, height: 32, borderRadius: 16,
                                                                        backgroundColor: isSelected ? COLORS.accent : '#FFF',
                                                                        borderWidth: 1, borderColor: isSelected ? COLORS.accent : '#E5E5EA',
                                                                        justifyContent: 'center', alignItems: 'center'
                                                                    }}
                                                                >
                                                                    <Text style={{ fontSize: 12, color: isSelected ? '#FFF' : '#333', fontWeight: isSelected ? '600' : '400' }}>{day}</Text>
                                                                </TouchableOpacity>
                                                            );
                                                        })}
                                                    </View>
                                                </View>
                                            )}

                                            <View style={{ marginBottom: 15 }}>
                                                <Text style={{ fontSize: 13, color: '#666', marginBottom: 8, fontWeight: '600' }}>行动单位 (Unit)</Text>
                                                <TextInput
                                                    style={{
                                                        backgroundColor: '#FFF', borderRadius: 8, padding: 10, fontSize: 14, color: '#333', borderWidth: 1, borderColor: '#E5E5EA'
                                                    }}
                                                    placeholder="如: 公里、页"
                                                    placeholderTextColor="#CCC"
                                                    value={tempUnit}
                                                    onChangeText={setTempUnit}
                                                />
                                            </View>

                                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
                                                {!isCreateMode && (
                                                    <TouchableOpacity onPress={() => setIsEditingFreq(false)} style={{ padding: 10, marginRight: 8 }}>
                                                        <Text style={{ color: '#8E8E93', fontSize: 14, fontWeight: '500' }}>取消</Text>
                                                    </TouchableOpacity>
                                                )}
                                                {!isCreateMode && (
                                                    <TouchableOpacity onPress={handleSaveFreq} style={{ backgroundColor: COLORS.accent, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 }}>
                                                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>保存</Text>
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                    )}
                                </View>
                            </View>
                        )}




                        {/* ===== Data Statistics Card (Stats + Calendar) ===== */}
                        {!isCreateMode && (
                            <View style={styles.card}>
                                <View style={styles.cardHeader}>
                                    <Ionicons name="bar-chart" size={18} color="#FF9500" />
                                    <Text style={styles.cardTitle}>数据统计</Text>
                                </View>

                                {/* Integrated Stats Row */}
                                <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 }}>
                                    <View style={{ alignItems: 'center' }}>
                                        <Text style={{ fontSize: 24, fontWeight: '800', color: soul.color }}>{streak}</Text>
                                        <Text style={{ fontSize: 11, color: '#8E8E93', marginTop: 4 }}>🔥 连续坚持 (天)</Text>
                                    </View>
                                    <View style={{ width: 1, backgroundColor: '#F0F0F0' }} />
                                    <View style={{ alignItems: 'center' }}>
                                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#007AFF' }}>{monthCompletion}%</Text>
                                        <Text style={{ fontSize: 11, color: '#8E8E93', marginTop: 4 }}>📊 本月完成</Text>
                                    </View>
                                    <View style={{ width: 1, backgroundColor: '#F0F0F0' }} />
                                    <View style={{ alignItems: 'center' }}>
                                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#34C759' }}>{totalDays}</Text>
                                        <Text style={{ fontSize: 11, color: '#8E8E93', marginTop: 4 }}>📅 累计天数</Text>
                                    </View>
                                </View>

                                <View style={{ height: 1, backgroundColor: '#F0F0F0', marginBottom: 16 }} />

                                <CalendarHeatmap
                                    values={heatmapValues}
                                    currentMonth={currentMonth}
                                    onMonthChange={(delta) => {
                                        const newDate = new Date(currentMonth);
                                        newDate.setMonth(newDate.getMonth() + delta);
                                        setCurrentMonth(newDate);
                                    }}
                                />
                            </View>
                        )}

                    </ScrollView>

                    {/* ===== Bottom CTA ===== */}
                    <View style={styles.bottomBar}>
                        {isCreateMode ? (
                            <TouchableOpacity
                                style={[styles.checkInBtn, { backgroundColor: '#007AFF' }]}
                                onPress={handleCreateHabit}
                            >
                                <Ionicons name="add-circle" size={24} color="#FFF" style={{ marginRight: 8 }} />
                                <Text style={[styles.checkInText, { color: '#FFF' }]}>创建习惯</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[
                                    styles.checkInBtn,
                                    { backgroundColor: isCheckedToday ? '#E5E5EA' : soul.color }
                                ]}
                                onPress={handleLocalCheckIn}
                                disabled={false}
                            >
                                <Ionicons
                                    name={isCheckedToday ? "checkmark-circle" : "add-circle"}
                                    size={24}
                                    color={isCheckedToday ? '#666' : '#FFF'}
                                    style={{ marginRight: 8 }}
                                />
                                <Text style={[styles.checkInText, { color: isCheckedToday ? '#666' : '#FFF' }]}>
                                    {isCheckedToday ? "今日已完成" : "今日打卡"}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* ===== Pickers ===== */}
                    <ContextPicker
                        visible={isParentPickerVisible}
                        onClose={() => setIsParentPickerVisible(false)}
                        mode="context"
                        onSelect={(ctx) => {
                            if (isCreateMode) {
                                setCreateParent(ctx);
                            } else {
                                if (onUpdateParent) {
                                    onUpdateParent(habit.id, ctx?.id || null);
                                }
                            }
                            setIsParentPickerVisible(false);
                        }}
                        selectedId={displayParent?.id}
                    />

                    <ContextPicker
                        visible={isItemPickerVisible}
                        onClose={() => setIsItemPickerVisible(false)}
                        mode="item"
                        onSelect={(item) => {
                            if (isCreateMode) {
                                // Add Unique Item
                                setCreateLinkedItems(prev => {
                                    if (prev.find(i => i.id === item.id)) return prev;
                                    return [...prev, item];
                                });
                            } else {
                                if (onUpdateItems && item) {
                                    onUpdateItems(habit.id, item.id);
                                }
                            }
                            setIsItemPickerVisible(false);
                        }}
                        selectedId={displayLinkedItems[0]?.id}
                    />

                    {/* Target Date Picker (reusing CustomCalendarModal) */}
                    <CustomCalendarModal
                        visible={isCalendarVisible}
                        onClose={() => setIsCalendarVisible(false)}
                        onDateSelect={(dateStr) => {
                            setCreateTargetDate(dateStr);
                            // Auto calc days
                            const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
                            setCreateTargetValue(diff > 0 ? diff.toString() : '0');
                            setIsCalendarVisible(false);
                        }}
                        selectedDate={createTargetDate || new Date().toISOString().split('T')[0]}
                        title="选择挑战截止日期"
                    />
                </View>
            </View >
        </Modal >
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#F2F2F7',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        height: '92%',
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
    },
    closeBtn: {
        padding: 4,
    },
    deleteBtn: {
        padding: 8,
        backgroundColor: '#FFE5E5',
        borderRadius: 20,
    },

    // Cards
    card: {
        backgroundColor: '#FFF',
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#333',
        marginLeft: 8,
    },

    // Title Card
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    soulIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    habitTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1C1C1E',
        marginBottom: 4,
    },
    tagRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tag: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    tagText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#FFF',
    },
    tagDesc: {
        fontSize: 12,
        color: '#8E8E93',
        marginLeft: 8,
    },

    // Stats Row
    statsRow: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginBottom: 16,
        gap: 10,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#FFF',
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
    },
    statNumber: {
        fontSize: 28,
        fontWeight: '800',
    },
    statUnit: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: -4,
    },
    statDesc: {
        fontSize: 11,
        color: '#8E8E93',
        marginTop: 4,
    },

    // Progress
    progressWrap: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    progressBg: {
        flex: 1,
        height: 10,
        backgroundColor: '#E5E5EA',
        borderRadius: 5,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 5,
    },
    progressLabel: {
        marginLeft: 10,
        fontSize: 13,
        fontWeight: '600',
        color: '#666',
    },
    motivationText: {
        marginTop: 10,
        fontSize: 13,
        color: '#34C759',
        fontStyle: 'italic',
    },

    // Link Rows
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
    },
    linkIcon: {
        width: 32,
        height: 32,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    linkLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 2,
    },
    linkValue: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1C1C1E',
    },
    divider: {
        height: 1,
        backgroundColor: '#F2F2F7',
        marginVertical: 4,
    },
    itemChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 4,
    },
    itemChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    itemChipText: {
        fontSize: 12,
        color: '#2E7D32',
        marginLeft: 4,
        fontWeight: '500',
    },
    moreText: {
        fontSize: 12,
        color: '#8E8E93',
        marginLeft: 4,
    },

    // Bottom Bar
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#F2F2F7',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 34, // Safe area
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    checkInBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 16,
        borderRadius: 16,
    },
    checkInText: {
        fontSize: 18,
        fontWeight: '700',
    },

    // Value Stats (累计数值统计)
    valueStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: 8,
    },
    valueStatItem: {
        flex: 1,
        alignItems: 'center',
    },
    valueStatNumber: {
        fontSize: 28,
        fontWeight: '800',
        color: '#FF9500',
    },
    valueStatLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 4,
    },
    valueStatDivider: {
        width: 1,
        height: 40,
        backgroundColor: '#E5E5EA',
    },
});

export default HabitDetailModal;
