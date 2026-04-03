/**
 * useActionDetail — ActionDetailModal 的数据逻辑 Hook
 *
 * 提取自 ActionDetailModal.js（P0 性能拆分）
 * 包含：所有 useState、useEffect、handlers、computed values
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Platform, ActionSheetIOS } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSoulAttribute } from '@shared/theme/constants';
import {
    getHabitLogs, updatePlanTitle, updatePlanFrequency, updatePlanUnit,
    getPlanLogs, addPlanLog, syncMentionLinks,
    getPlanById, updateHabitItemUnit, getHabitLinkedItems,
    updatePlanSchedule, updatePlanParent, updatePlanColorType,
    updatePlanLocation, getCustomColorLabels, addColorLabel, deleteColorLabel,
} from '@shared/database';
import { calculateStreak as calculateStreakFn } from '../utils/actionHelpers';
import { syncActionToCalendar, syncActionToReminder } from '@shared/services/appleSync';

export default function useActionDetail({
    visible,
    onClose,
    habit,
    parentPlan,
    habitLogs,
    linkedItems = [],
    onCheckIn,
    onUpdate,
    onDelete,
    onUpdateParent,
    onUpdateItems,
    isCreateMode = false,
    onCreate,
    initialTime,
}) {
    // ===== State =====
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [fullLogs, setFullLogs] = useState(null);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');

    const [isEditingFreq, setIsEditingFreq] = useState(false);
    const [tempFreqType, setTempFreqType] = useState('none');
    const [tempFreqValue, setTempFreqValue] = useState('');
    const [tempUnit, setTempUnit] = useState('');

    // Time
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [timeTarget, setTimeTarget] = useState('start');
    const [tempStartHour, setTempStartHour] = useState('09');
    const [tempStartMinute, setTempStartMinute] = useState('00');
    const [tempEndHour, setTempEndHour] = useState('10');
    const [tempEndMinute, setTempEndMinute] = useState('00');

    // 四象限开关：时间定时 / 频率重复
    const [timeEnabled, setTimeEnabled] = useState(false);
    const [freqEnabled, setFreqEnabled] = useState(false);

    // Create Mode
    const [createParent, setCreateParent] = useState(null);
    const [createLinkedItems, setCreateLinkedItems] = useState([]);
    const [createColorType, setCreateColorType] = useState('health');
    const [createStartDate, setCreateStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [createEndDate, setCreateEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [createNote, setCreateNote] = useState('');

    // UI toggles
    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);
    const [showContextPicker, setShowContextPicker] = useState(false);
    const [pickerMode, setPickerMode] = useState('context');
    const [showDateSection, setShowDateSection] = useState(false);
    const [showUnitPicker, setShowUnitPicker] = useState(null);
    const [locationText, setLocationText] = useState(habit?.location || '');

    // Thought Template
    const [content, setContent] = useState('');
    const [images, setImages] = useState([]);

    const [showColorPicker, setShowColorPicker] = useState(false);
    const [customColorInput, setCustomColorInput] = useState('');
    const [customLabelInput, setCustomLabelInput] = useState('');
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);

    // Optimistic UI
    const [localHabit, setLocalHabit] = useState(habit);
    const [localParent, setLocalParent] = useState(parentPlan);

    // ===== Effects =====
    const loadUserLabels = useCallback(async () => {
        const rows = await getCustomColorLabels();
        setUserLabels(rows || []);
    }, []);

    useEffect(() => { loadUserLabels(); }, []);

    useEffect(() => {
        if (isCreateMode) {
            setTitleInput('');
            setTempFreqType('none');
            setTempFreqValue('');
            setTempUnit('');
            setCreateParent(parentPlan || null);
            setCreateLinkedItems([]);
            setCreateColorType(parentPlan?.color_type || 'health');
            setCreateStartDate(new Date().toISOString().split('T')[0]);
            setCreateEndDate(new Date().toISOString().split('T')[0]);
            setCreateNote('');
            setIsEditingTitle(true);
            setIsEditingFreq(false);
            setLocalHabit({ title: '新建行动', color_type: parentPlan?.color_type || 'health' });
            setFullLogs([]);
            setContent('');
            setImages([]);
            setLocationText('');
            // 创建模式：默认关闭时间和频率（纯待办）
            setTimeEnabled(!!initialTime);
            setFreqEnabled(false);
            if (initialTime) {
                const [h, m] = initialTime.split(':');
                setTempStartHour(h || '09');
                setTempStartMinute(m || '00');
                const endH = (parseInt(h || '9') + 1) % 24;
                setTempEndHour(endH.toString().padStart(2, '0'));
                setTempEndMinute(m || '00');
            } else {
                setTempStartHour('09'); setTempStartMinute('00');
                setTempEndHour('10'); setTempEndMinute('00');
            }
        } else {
            setLocalHabit(habit);
            if (habit) {
                setTitleInput(habit.title);
                setTempFreqType(habit.frequency_type || 'none');
                setTempFreqValue(habit.frequency_value || '');
                setTempUnit(habit.unit_template || '');
                setIsEditingTitle(false);
                setIsEditingFreq(false);
                if (parentPlan) {
                    setLocalParent(parentPlan);
                } else if (habit.parent_id) {
                    getPlanById(habit.parent_id).then(p => { if (p) setLocalParent(p); });
                } else {
                    setLocalParent(null);
                }
                setContent(habit.content || '');
                setLocationText(habit.location || '');
                // 编辑模式：根据已有数据自动判断开关状态
                setTimeEnabled(!!habit.start_time);
                setFreqEnabled(habit.frequency_type && habit.frequency_type !== 'none');
                try {
                    setImages(habit.images ? JSON.parse(habit.images) : []);
                } catch (e) { setImages([]); }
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

    useEffect(() => {
        if (!isCreateMode && visible && habit?.id) {
            getHabitLogs(habit.id).then(logs => setFullLogs(logs || []));
        }
    }, [visible, habit?.id, isCreateMode]);

    // ===== Computed =====
    const logs = useMemo(() => {
        if (isCreateMode) return new Set();
        if (fullLogs !== null) return new Set(fullLogs.map(l => l.date));
        return habitLogs || new Set();
    }, [fullLogs, habitLogs, isCreateMode]);

    const displayParent = isCreateMode ? createParent : localParent;
    const soul = isCreateMode ? getSoulAttribute(createColorType) : getSoulAttribute(localHabit?.color_type || habit?.color_type);
    const themeColor = soul?.color || '#333';

    const streak = useMemo(() => {
        if (isCreateMode || logs.size === 0) return 0;
        const habitId = habit?.id || 'temp';
        return calculateStreakFn(habitId, { [habitId]: logs });
    }, [logs, habit?.id, isCreateMode]);

    const isCheckedToday = logs.has(new Date().toISOString().split('T')[0]);

    const getDetailedFreqText = useCallback(() => {
        const type = tempFreqType || 'none';
        const val = tempFreqValue;
        if (type === 'none') return '无';
        if (type === 'daily') return '每日';
        if (type === 'interval') return `每 ${val} 天`;
        if (type === 'weekly') {
            if (!val) return '每周';
            const dayMap = { '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '0': '日' };
            const days = val.split(',').map(d => dayMap[d]).join('、');
            return `周${days}`;
        }
        return '无';
    }, [tempFreqType, tempFreqValue]);

    const calculateTotalTimes = useCallback(() => {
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
            const selectedDays = val.split(',').map(d => parseInt(d));
            let count = 0;
            const current = new Date(start);
            while (current <= end) {
                if (selectedDays.includes(current.getDay())) count++;
                current.setDate(current.getDate() + 1);
            }
            return count;
        }
        return totalDays;
    }, [isCreateMode, createStartDate, createEndDate, habit, tempFreqType, tempFreqValue]);

    const calculateDuration = useCallback(() => {
        const sTime = isCreateMode ? (tempStartHour ? `${tempStartHour}:${tempStartMinute}` : null) : habit?.start_time;
        const eTime = isCreateMode ? (tempEndHour ? `${tempEndHour}:${tempEndMinute}` : null) : habit?.end_time;
        if (!sTime || !eTime) return 0;
        const [sh, sm] = sTime.split(':').map(Number);
        const [eh, em] = eTime.split(':').map(Number);
        let minutes = (eh * 60 + em) - (sh * 60 + sm);
        if (minutes < 0) minutes += 24 * 60;
        return parseFloat((minutes / 60).toFixed(1));
    }, [isCreateMode, tempStartHour, tempStartMinute, tempEndHour, tempEndMinute, habit]);

    const dailyDuration = calculateDuration();
    const totalCount = calculateTotalTimes() || 1;
    const completionRate = Math.round((logs.size / totalCount) * 100);
    const totalHours = Math.round(logs.size * dailyDuration);

    // ===== Handlers =====
    const handleSaveTime = useCallback(async () => {
        const startTime = `${tempStartHour}:${tempStartMinute}`;
        const endTime = `${tempEndHour}:${tempEndMinute}`;
        if (!isCreateMode && habit) {
            await updatePlanSchedule(habit.id, { start_time: startTime, end_time: endTime });
            setLocalHabit(prev => ({ ...prev, start_time: startTime, end_time: endTime }));
            onUpdate && onUpdate();
            try {
                const [calPref, remPref] = await Promise.all([
                    AsyncStorage.getItem('apple_sync_calendar'),
                    AsyncStorage.getItem('apple_sync_reminders'),
                ]);
                const todayStr = new Date().toISOString().split('T')[0];
                const updatedAction = { ...localHabit, start_time: startTime, end_time: endTime };
                if (calPref === 'true') await syncActionToCalendar(updatedAction, todayStr);
                if (remPref === 'true') await syncActionToReminder(updatedAction, todayStr);
            } catch (syncErr) { console.warn('Apple sync:', syncErr); }
        }
        setShowTimePicker(false);
    }, [tempStartHour, tempStartMinute, tempEndHour, tempEndMinute, isCreateMode, habit, localHabit, onUpdate]);

    const openTimePicker = useCallback((target) => {
        setTimeTarget(target);
        setShowTimePicker(true);
    }, []);

    const handleSaveTitle = useCallback(async () => {
        if (isCreateMode) return;
        if (!titleInput.trim()) return Alert.alert('提示', '标题不能为空');
        if (titleInput.trim() !== habit.title) {
            await updatePlanTitle(habit.id, titleInput.trim());
            // 同步 @提及链接 — 标题变更后重新扫描 content 中的 @提及
            await syncMentionLinks(habit.id, habit.type || 'habit', content || '');
            onUpdate && onUpdate();
        }
        setIsEditingTitle(false);
    }, [isCreateMode, titleInput, habit, onUpdate, content]);

    const handleCreateHabit = useCallback(async () => {
        if (!titleInput.trim()) return Alert.alert('提示', '请输入行动标题');
        if (onCreate) {
            // 根据开关状态决定传递的值
            const startTime = timeEnabled ? `${tempStartHour}:${tempStartMinute}` : null;
            const endTime = timeEnabled ? `${tempEndHour}:${tempEndMinute}` : null;
            const finalFreqType = freqEnabled ? tempFreqType : 'none';
            const finalFreqValue = freqEnabled ? tempFreqValue : '';
            await onCreate(
                titleInput.trim(), createParent?.id || null,
                createStartDate, createEndDate, createNote, createColorType,
                tempUnit, finalFreqType, finalFreqValue,
                createLinkedItems, startTime, endTime,
            );
        }
        onClose();
    }, [titleInput, tempStartHour, tempStartMinute, tempEndHour, tempEndMinute, createParent, createStartDate, createEndDate, createNote, createColorType, tempUnit, tempFreqType, tempFreqValue, createLinkedItems, onCreate, onClose, timeEnabled, freqEnabled]);

    const executeCheckIn = useCallback(async (val, unit) => {
        const today = new Date().toISOString().split('T')[0];
        await onCheckIn(habit.id, today, val, unit);
        if (habit?.id) getHabitLogs(habit.id).then(l => setFullLogs(l || []));
    }, [habit, onCheckIn]);

    const handleLocalCheckIn = useCallback(() => {
        if (isCreateMode) return;
        if (!onCheckIn) return;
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
    }, [isCreateMode, onCheckIn, fullLogs, habitLogs, habit, executeCheckIn]);

    const handleMoreOptions = useCallback(() => {
        if (Platform.OS !== 'ios') return;
        const options = ['取消', '编辑标题', '删除行动'];
        ActionSheetIOS.showActionSheetWithOptions(
            { options, destructiveButtonIndex: 2, cancelButtonIndex: 0 },
            async (idx) => {
                if (idx === 1) {
                    setIsEditingTitle(true);
                } else if (idx === 2) {
                    Alert.alert('删除', '确定删除该行动吗？', [
                        { text: '取消' },
                        { text: '删除', style: 'destructive', onPress: () => { onDelete && onDelete(habit.id); onClose(); } },
                    ]);
                }
            }
        );
    }, [habit, onDelete, onClose]);

    const handleAppleSync = useCallback(async () => {
        try {
            const [calPref, remPref] = await Promise.all([
                AsyncStorage.getItem('apple_sync_calendar'),
                AsyncStorage.getItem('apple_sync_reminders'),
            ]);
            if (calPref !== 'true' && remPref !== 'true') {
                Alert.alert('未开启同步', '请在设置页开启 Apple 日历或提醒事项同步');
                return;
            }
            const todayStr = new Date().toISOString().split('T')[0];
            const action = localHabit || habit;
            let synced = false;
            if (calPref === 'true' && action.start_time && action.end_time) {
                await syncActionToCalendar(action, todayStr);
                synced = true;
            }
            if (remPref === 'true') {
                await syncActionToReminder(action, todayStr);
                synced = true;
            }
            if (synced) {
                Alert.alert('✅ 已同步', '行动已同步到 Apple 日历/提醒事项');
            }
        } catch (e) {
            Alert.alert('同步失败', e.message);
        }
    }, [localHabit, habit]);

    return {
        // State
        currentMonth, setCurrentMonth,
        fullLogs, setFullLogs,
        isEditingTitle, setIsEditingTitle,
        titleInput, setTitleInput,
        isEditingFreq, setIsEditingFreq,
        tempFreqType, setTempFreqType,
        tempFreqValue, setTempFreqValue,
        tempUnit, setTempUnit,
        showTimePicker, setShowTimePicker,
        timeTarget, setTimeTarget,
        tempStartHour, setTempStartHour,
        tempStartMinute, setTempStartMinute,
        tempEndHour, setTempEndHour,
        tempEndMinute, setTempEndMinute,
        createParent, setCreateParent,
        createLinkedItems, setCreateLinkedItems,
        createColorType, setCreateColorType,
        createStartDate, setCreateStartDate,
        createEndDate, setCreateEndDate,
        createNote, setCreateNote,
        showStartDatePicker, setShowStartDatePicker,
        showEndDatePicker, setShowEndDatePicker,
        showContextPicker, setShowContextPicker,
        pickerMode, setPickerMode,
        showDateSection, setShowDateSection,
        showUnitPicker, setShowUnitPicker,
        locationText, setLocationText,
        content, setContent,
        images, setImages,
        showColorPicker, setShowColorPicker,
        customColorInput, setCustomColorInput,
        customLabelInput, setCustomLabelInput,
        userLabels, setUserLabels,
        showAddSection, setShowAddSection,
        localHabit, setLocalHabit,
        localParent, setLocalParent,
        timeEnabled, setTimeEnabled,
        freqEnabled, setFreqEnabled,

        // Computed
        logs, displayParent, soul, themeColor, streak, isCheckedToday,
        dailyDuration, totalCount, completionRate, totalHours,

        // Handlers
        handleSaveTime, openTimePicker, handleSaveTitle,
        handleCreateHabit, handleLocalCheckIn, executeCheckIn,
        handleMoreOptions, handleAppleSync,
        getDetailedFreqText, calculateTotalTimes, calculateDuration,
        loadUserLabels,
    };
}
