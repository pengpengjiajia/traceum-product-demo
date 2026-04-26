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
    saveFocusSession,
} from '@shared/database';
import { syncMentionLinks } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

const useDaseinHandlers = ({
    navigation,
    selectedDate,
    todayStr,
    exploreTimeMins,
    habitLogs,
    todayDiary,
    onCheckIn,
    onRefresh,
    loadFocusStats,
    loadFocusHistory,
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
            bioItem: { id: moment.id, title: moment.title },
            onSave: () => loadTodayMoments(),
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

    const handleThoughtPress = useCallback(async (target, mode) => {
        if (mode === 'create') {
            const newThought = await createActionThought(target.id, selectedDate);
            if (newThought) {
                navigation?.navigate('ActionThoughtDetail', {
                    bioItem: newThought,
                    onSave: () => loadActionThoughts(),
                });
            }
        } else {
            navigation?.navigate('ActionThoughtDetail', {
                bioItem: target,
                onSave: () => loadActionThoughts(),
            });
        }
    }, [selectedDate, navigation, loadActionThoughts]);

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

    const handleFocusComplete = useCallback(() => {
        loadFocusStats();
        onRefresh?.();
    }, [loadFocusStats, onRefresh]);

    const handleCheckIn = useCallback(async (actionId) => {
        await onCheckIn(actionId, selectedDate);
        loadFocusStats();
    }, [onCheckIn, selectedDate, loadFocusStats]);

    const handleCancelCheckIn = useCallback(async (action) => {
        await onCheckIn(action.id, selectedDate);
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory]);

    const handleEnergyFill = useCallback(async (actionId, minutes) => {
        const dateStr = selectedDate || getTodayDate();
        const isAlreadyChecked = habitLogs[actionId]?.has(dateStr);
        if (!isAlreadyChecked) {
            await onCheckIn(actionId, dateStr);
        }
        await saveFocusSession(actionId, minutes * 60, null, 'checkin', null, dateStr);
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory, habitLogs]);

    const handleDurationClose = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
    }, [loadFocusStats]);

    const handleDurationComplete = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
        loadFocusHistory();
    }, [loadFocusStats, loadFocusHistory]);

    // =============================================
    // D. Diary（日记入口 — 依赖 todayDiary，在此统一管理）
    // =============================================
    const handleDiaryPress = useCallback(() => {
        const d = new Date(selectedDate + 'T00:00:00');
        const mo = d.getMonth() + 1;
        const day = d.getDate();
        const dateTitle = `${mo}月${day}日`;

        let hm = null;
        if (exploreTimeMins !== null) {
            const hh = Math.floor(exploreTimeMins / 60);
            const mm = exploreTimeMins % 60;
            hm = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        } else if (selectedDate === todayStr) {
            const now = new Date();
            hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        }

        const timeAnchor = hm ? `#### ${hm}\n\n` : '';
        const diaryTitle = todayDiary?.title || dateTitle;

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
            onSave: async (item) => {
                const curContent = item.content || '';
                const savedId = await saveDiaryToThoughtsPile({
                    id: item.id || null,
                    title: item.title || diaryTitle,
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
    }, [todayDiary, selectedDate, todayStr, navigation, loadSelectedDiary, onRefresh, exploreTimeMins]);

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
