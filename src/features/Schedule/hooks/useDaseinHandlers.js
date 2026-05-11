/**
 * useDaseinHandlers — DaseinView 的事件处理逻辑
 *
 * 从 DaseinView.js 提取，负责三组逻辑：
 * A. Moment（时间胶囊）：todayMoments + loadTodayMoments + 查看 handler
 * B. ActionThought（行动关联想法）：actionThoughtsMap + loadActionThoughts + handleThoughtPress
 * C. Focus/CheckIn（专注/打卡）：showFocusTimer + durationPicker + 8 handlers
 */

import { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    getMomentsForDate,
    getActionLinkedThoughts,
    createActionThought,
    saveDiaryToThoughtsPile,
    deleteFocusSessionsByPlanDate,
    removeHabitLog,
    saveFocusSession,
} from '@shared/database';
import { syncMentionLinks } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

const useDaseinHandlers = ({
    navigation,
    selectedDate,
    todayStr,
    habitLogs,
    todayDiary,
    onCheckIn,
    onRefresh,
    loadFocusStats,
    loadSelectedDiary,
}) => {
    // =============================================
    // A. Moment（时间胶囊）
    // =============================================
    const [todayMoments, setTodayMoments] = useState([]);

    const loadTodayMoments = useCallback(async () => {
        const moments = await getMomentsForDate(selectedDate);
        setTodayMoments(moments);
    }, [selectedDate]);

    useEffect(() => { loadTodayMoments(); }, [loadTodayMoments]);
    useFocusEffect(useCallback(() => { loadTodayMoments(); }, [loadTodayMoments]));

    // 查看已有时间胶囊想法（导航到 BioDetail 编辑）
    const handleViewMoment = useCallback((moment) => {
        if (!moment?.id) return;
        navigation?.navigate('BioDetail', {
            bioItem: { id: moment.id, title: moment.title, type: 'thought' },
            onSave: async (savedItem) => {
                await loadTodayMoments();
                return savedItem.id || moment.id;
            },
        });
    }, [navigation, loadTodayMoments]);

    // =============================================
    // B. ActionThought（行动关联想法）
    // =============================================
    const [actionThoughtsMap, setActionThoughtsMap] = useState({});

    const loadActionThoughts = useCallback(async () => {
        try {
            const map = await getActionLinkedThoughts(selectedDate);
            setActionThoughtsMap(map);
        } catch (e) {
            console.error('加载行动关联想法失败:', e);
        }
    }, [selectedDate]);

    useEffect(() => { loadActionThoughts(); }, [loadActionThoughts]);
    useFocusEffect(useCallback(() => { loadActionThoughts(); }, [loadActionThoughts]));

    const actionThoughtOnSave = useCallback(async (savedItem) => {
        await loadActionThoughts();
        return savedItem?.id || null;
    }, [loadActionThoughts]);

    const handleThoughtPress = useCallback(async (target, mode) => {
        if (mode === 'create') {
            const newThought = await createActionThought(target.id, selectedDate);
            if (newThought) {
                navigation?.navigate('ActionThoughtDetail', {
                    bioItem: { ...newThought, type: 'thought' },
                    onSave: actionThoughtOnSave,
                });
            }
        } else {
            navigation?.navigate('ActionThoughtDetail', {
                bioItem: { ...target, type: target?.type || 'thought' },
                onSave: actionThoughtOnSave,
            });
        }
    }, [actionThoughtOnSave, selectedDate, navigation]);

    // =============================================
    // C. Focus / CheckIn（专注 / 打卡）
    // =============================================
    const [showFocusTimer, setShowFocusTimer] = useState(false);
    const [durationPickerVisible, setDurationPickerVisible] = useState(false);
    const [pendingCheckIn, setPendingCheckIn] = useState(null);

    const handleStartFocus = useCallback(() => {
        setShowFocusTimer(true);
    }, []);

    const handleCloseFocusTimer = useCallback(() => {
        setShowFocusTimer(false);
    }, []);

    const handleFocusComplete = useCallback(({ savedSession, action } = {}) => {
        loadFocusStats();
        onRefresh?.();
        // 返回结果供 DaseinView 处理专注后导航
        return { savedSession, action };
    }, [loadFocusStats, onRefresh]);

    const handleCheckIn = useCallback(async (actionId) => {
        await onCheckIn(actionId, selectedDate);
        loadFocusStats();
    }, [onCheckIn, selectedDate, loadFocusStats]);

    const handleCancelCheckIn = useCallback(async (action) => {
        await onCheckIn(action.id, selectedDate);
        loadFocusStats();
    }, [onCheckIn, selectedDate, loadFocusStats]);

    const handleEnergyFill = useCallback(async (actionId, minutes) => {
        const dateStr = selectedDate || getTodayDate();
        if (minutes <= 0) {
            await removeHabitLog(actionId, dateStr);
            await deleteFocusSessionsByPlanDate(actionId, dateStr);
            loadFocusStats();
            onRefresh?.();
            return { cancelled: true, resetToZero: true };
        }

        const isAlreadyChecked = habitLogs[actionId]?.has(dateStr);
        if (!isAlreadyChecked) {
            const result = await onCheckIn(actionId, dateStr, { source: "durationScrub" });
            if (result?.cancelled || result?.error || result?.needsQuantification) {
                return false;
            }
        }
        await deleteFocusSessionsByPlanDate(actionId, dateStr);
        await saveFocusSession(actionId, minutes * 60, null, 'checkin', null, dateStr);
        loadFocusStats();
        onRefresh?.();
        return true;
    }, [onCheckIn, selectedDate, loadFocusStats, onRefresh, habitLogs]);

    const handleDurationClose = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
    }, [loadFocusStats]);

    const handleDurationComplete = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
    }, [loadFocusStats]);

    // =============================================
    // D. Diary（日记入口 — 依赖 todayDiary，在此统一管理）
    // =============================================
    const handleDiaryPress = useCallback(() => {
        const dateTitle = selectedDate;

        let hm = null;
        if (selectedDate === todayStr) {
            const now = new Date();
            hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        }

        const timeAnchor = hm ? `#### ${hm}\n\n` : '';
        const diaryTitle = dateTitle;

        let bioItem;
        if (todayDiary) {
            const existingContent = todayDiary.content || '';
            const appendedContent = timeAnchor
                ? existingContent.trimEnd() + '\n\n' + timeAnchor
                : existingContent;
            bioItem = { ...todayDiary, content: appendedContent };
        } else {
            bioItem = { title: diaryTitle, date: selectedDate, content: timeAnchor };
        }

        navigation.navigate('DiaryDetail', {
            bioItem,
            defaultTitle: diaryTitle,
            showDayMoments: true,
            momentDate: selectedDate,
            onSave: async (item) => {
                const curContent = item.content || '';
                const savedId = await saveDiaryToThoughtsPile({
                    id: item.id || null,
                    title: diaryTitle,
                    content: curContent,
                    date: selectedDate,
                    images: item.images || [],
                });
                if (savedId) {
                    await syncMentionLinks(savedId, 'thought', curContent);
                    loadSelectedDiary();
                    onRefresh?.();
                    return savedId;
                }
                return null;
            },
        });
    }, [todayDiary, selectedDate, todayStr, navigation, loadSelectedDiary, onRefresh]);

    // =============================================
    // 返回
    // =============================================
    return {
        // A. Moment
        todayMoments, loadTodayMoments,
        handleViewMoment,
        // B. ActionThought
        actionThoughtsMap, loadActionThoughts, handleThoughtPress,
        // C. Focus/CheckIn
        showFocusTimer, durationPickerVisible, pendingCheckIn, setPendingCheckIn,
        handleStartFocus, handleCloseFocusTimer, handleFocusComplete,
        handleCheckIn, handleCancelCheckIn, handleEnergyFill,
        handleDurationClose, handleDurationComplete,
        // D. Diary
        handleDiaryPress,
    };
};

export default useDaseinHandlers;
