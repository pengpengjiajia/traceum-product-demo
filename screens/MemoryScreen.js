import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Image, FlatList, TextInput, KeyboardAvoidingView, Platform, ScrollView, Modal, Alert, Dimensions, PanResponder, Animated, Keyboard, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable, ScrollView as GHScrollView, RectButton } from 'react-native-gesture-handler';
import PagerView from 'react-native-pager-view';

import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import {
    getDiaries, insertDiary, updateDiary, deleteDiary,
    insertThought, getThoughts, getGraphData, searchNodes, deleteNode, createLink, getOrCreateNode, addThoughtLog,
    searchItems, getItem, getCategoriesWithItems, getAllNodes, deleteThought,
    getPlans, insertPlan, deletePlan, updatePlanStatus, updatePlanContent, updatePlanDetails,
    checkInHabit, removeHabitLog, getAllHabitLogs,
    addGoalMilestone, toggleGoalMilestone, deleteGoalMilestone, updateGoalMilestone, getAllGoalMilestones,
    addItemLog, getEntityLinks, updatePlanParent, updatePlanStartDate, addProject,
    linkHabitToItem, getHabitLinkedItems, updateThought,
} from '../database';
import ThoughtDetailModal from './components/ThoughtDetailModal';
import AutocompleteInput from './components/AutocompleteInput';
import CalendarHeatmap from './components/CalendarHeatmap';
import HabitDetailModal from './components/HabitDetailModal';
import VisionDetailModal from './components/VisionDetailModal';
import PlanDetailModal from './components/PlanDetailModal';
import ProjectDetailModal from './components/ProjectDetailModal';
import TaskItem from './components/TaskItem';
import CustomCalendarModal from './components/CustomCalendarModal';
import MilestoneAddModal from './components/MilestoneAddModal';
import ContextPicker from './components/ContextPicker';
import TimelineItem from '../src/modules/Schedule/components/TimelineItem';
import MinimalistProjectCard from '../src/modules/Schedule/components/MinimalistProjectCard';
import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS, getSoulAttribute } from './constants';
import LinkGraph from './components/GraphView'; // Renamed locally if needed or keep GraphView
import { useTheme } from '../context/ThemeContext';
// New Module Imports
import { useScheduleData } from '../src/modules/Schedule/hooks/useScheduleData';
import ScheduleView from '../src/modules/Schedule/ScheduleView';

const DEFAULT_COLORS = {
    background: '#F7F5F2',
    card: '#FFFFFF',
    primaryText: '#4A4A4A',
    secondaryText: '#7B8A92',
    accent: '#9AADBC',
    accentBg: '#E1F0FF',
    line: '#E5E5EA',
    inputBg: '#F2F2F7',
    delete: '#FF3B30',
    edit: '#FF9500',
    success: '#34C759',
};

const SHADOW = {
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
};

const { width, height } = Dimensions.get('window');

// --- Minimalist Project Card ---



// Helper to get all descendant habits (recursive)
const getProjectHabits = (projectId, allPlans) => {
    if (!projectId) return [];
    const descendants = [];
    const queue = [projectId];
    while (queue.length > 0) {
        const pid = queue.shift();
        const children = allPlans.filter(p => p.type === 'habit' && p.parent_id === pid); // type check strictly?
        children.forEach(c => {
            descendants.push(c);
            queue.push(c.id);
        });
    }
    return descendants;
};

export default function MemoryScreen({ navigation }) {
    const { theme } = useTheme();
    const COLORS = theme.colors;

    const [currentTab, setCurrentTab] = useState('diary'); // 'diary' | 'thought'
    const pagerRef = useRef(null);
    const [diaries, setDiaries] = useState([]);
    const [thoughts, setThoughts] = useState([]); // Stores 'nodes'

    // Custom Attribute State
    const [isCustomAttrMode, setIsCustomAttrMode] = useState(false);
    const [customAttrTitle, setCustomAttrTitle] = useState('');
    const [customAttrColor, setCustomAttrColor] = useState(CUSTOM_PALETTE_OPTIONS[0]);

    // Item Linking State
    const [isItemPickerVisible, setIsItemPickerVisible] = useState(false);
    const [linkedItem, setLinkedItem] = useState(null);


    // Image Viewer State
    const [viewingImageUri, setViewingImageUri] = useState(null);

    // Thought Detail State
    const [isThoughtDetailVisible, setIsThoughtDetailVisible] = useState(false);
    const [selectedThought, setSelectedThought] = useState(null);
    const [pendingThoughtContent, setPendingThoughtContent] = useState('');

    // Aggregate logs for Global Heatmap (Soul Palette Version)
    const allHabitLogs = React.useMemo(() => {
        const dateColors = {}; // { "2023-10-01": ['pure', 'muddy', 'pure'] }

        Object.entries(habitLogs).forEach(([planId, dateSet]) => {
            // Find plan to get its color_type
            const plan = plans.find(p => p.id === planId);
            const colorType = plan ? (plan.color_type || 'pure') : 'pure';

            dateSet.forEach(date => {
                if (!dateColors[date]) {
                    dateColors[date] = [];
                }
                dateColors[date].push(colorType);
            });
        });
        return dateColors;
    }, [habitLogs, plans]); // Note: plans/habitLogs from hook now

    const [inputText, setInputText] = useState('');
    const [diaryTitle, setDiaryTitle] = useState(''); // Diary title/topic
    const [selectedImages, setSelectedImages] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    // Selection Mode State
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedThoughtIds, setSelectedThoughtIds] = useState(new Set());

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                loadDiaries(),
                loadThoughts(),
                loadCategoryTree(),
                scheduleData.onRefresh()
                scheduleData.onRefresh()
            ]);
        } catch (e) {
            console.error("Refresh failed", e);
        } finally {
            setRefreshing(false);
        }
    }, [loadDiaries, loadThoughts, loadPlans]);
    const currentLinkedNodes = useRef(new Set()); // Link tracking

    // Edit Mode State
    const [editingDiaryId, setEditingDiaryId] = useState(null);
    const [editingItemType, setEditingItemType] = useState('diary'); // 'diary' | 'thought'
    const [expandedCardId, setExpandedCardId] = useState(null); // For dropdown menu

    // Modal State
    const [isMentionModalVisible, setIsMentionModalVisible] = useState(false);
    const [isAddModalVisible, setIsAddModalVisible] = useState(false); // New state for Add Modal
    const [isPlanModalVisible, setIsPlanModalVisible] = useState(false); // New state for Plan Modal
    const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] = useState(false); // Unified Create Habit Modal
    const [planType, setPlanType] = useState('habit'); // 'project', 'habit', 'goal'
    const [planTitle, setPlanTitle] = useState(''); // Title
    const [parentPlanId, setParentPlanId] = useState(null); // For linking habit to goal
    const [targetValue, setTargetValue] = useState(''); // For habit target days
    const [planColorType, setPlanColorType] = useState('pure'); // 'pure' | 'muddy'
    const [unitTemplate, setUnitTemplate] = useState(''); // 打卡单位模板（如 "公里"、"分钟"）
    const [freqType, setFreqType] = useState('daily'); // 'daily', 'weekly', 'interval'
    const [freqValue, setFreqValue] = useState(''); // "1,3,5" or "2"
    // Habit Target State
    const [targetGoalType, setTargetGoalType] = useState('days'); // 'days' | 'date'
    const [targetDate, setTargetDate] = useState(null);
    const [upgradeSourceHabit, setUpgradeSourceHabit] = useState(null); // Upgrade Action support

    // Timeline Scroll Control
    const [isTimelineScrollEnabled, setIsTimelineScrollEnabled] = useState(true);
    const timelineScrollViewRef = useRef(null);
    const scrollOffsetRef = useRef(0);
    const baseScaleRef = useRef(50); // 初始 dayWidth
    const baseFocalXRef = useRef(0);
    const baseScrollXRef = useRef(0); // Scroll position at start of pinch
    const targetScrollXRef = useRef(null); // Pending scroll target
    const pendingDayWidthRef = useRef(50); // 拖拽中的宽度（避免状态更新导致抖动）
    const isPinchingRef = useRef(false); // 是否正在缩放
    const [planStartDate, setPlanStartDate] = useState(''); // YYYY-MM-DD
    const [planEndDate, setPlanEndDate] = useState(''); // YYYY-MM-DD

    const [heatmapMode, setHeatmapMode] = useState('year'); // 'week', 'month', 'year'

    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [calendarMode, setCalendarMode] = useState('start'); // 'start' 或 'end'
    const [calendarMonth, setCalendarMonth] = useState(new Date());
    const [isParentContextPickerVisible, setIsParentContextPickerVisible] = useState(false); // Link Project to Goal
    // New: Date for Content Creation
    const [creationDate, setCreationDate] = useState(new Date().toISOString().split('T')[0]);

    const [categoryTree, setCategoryTree] = useState([]);
    const [selectedMentionIds, setSelectedMentionIds] = useState(new Set());
    const [expandedCategories, setExpandedCategories] = useState(new Set());

    // Graph View State
    const [thoughtViewMode, setThoughtViewMode] = useState('list'); // 'list' or 'graph'
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    // Plan & Project State
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [selectedProject, setSelectedProject] = useState(null); // For Standalone Projects
    const [isPlanDetailVisible, setIsPlanDetailVisible] = useState(false);

    const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
    // Habit Detail State
    const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
    const [selectedPlanItems, setSelectedPlanItems] = useState([]); // 关联的物品
    // Milestone Add Modal State
    const [isMilestoneModalVisible, setIsMilestoneModalVisible] = useState(false);
    const [milestoneTargetPlanId, setMilestoneTargetPlanId] = useState(null);
    const [editMilestoneData, setEditMilestoneData] = useState(null);

    const [planContent, setPlanContent] = useState('');
    // Timeline Zoom State
    const [dayWidth, setDayWidth] = useState(50); // pixels per day, adjustable for zoom

    // Schedule Data Hook
    const scheduleData = useScheduleData();
    const { plans, habitLogs, goalMilestones } = scheduleData; // Destructure for usages in Modals/Effects if needed




    // Legacy State
    const [pendingMentionIds, setPendingMentionIds] = useState(new Set());
    const [milestoneInput, setMilestoneInput] = useState('');
    const inputRef = useRef(null);

    // Sync Zoom Scroll - 每次 dayWidth 变化时执行
    useEffect(() => {
        if (targetScrollXRef.current !== null && timelineScrollViewRef.current) {
            timelineScrollViewRef.current.scrollTo({ x: targetScrollXRef.current, animated: false });
            // 缩放过程中不清除 targetScrollXRef，让最终位置生效
            if (!isPinchingRef.current) {
                targetScrollXRef.current = null;
            }
        }
    }, [dayWidth]);

    // 初始化时滚动到"今天"居中位置
    const hasScrolledToTodayRef = useRef(false);
    useEffect(() => {
        // 只在首次渲染后执行一次
        if (!hasScrolledToTodayRef.current && timelineScrollViewRef.current) {
            // 今天在时间轴中的索引是 60（时间轴 = 60 天前 + 今天 + 29 天后）
            // 居中需要减去屏幕宽度的一半
            const screenWidth = Dimensions.get('window').width;
            const todayOffset = 60 * dayWidth - screenWidth / 2 + dayWidth / 2;
            setTimeout(() => {
                if (timelineScrollViewRef.current) {
                    timelineScrollViewRef.current.scrollTo({ x: Math.max(0, todayOffset), animated: false });
                    scrollOffsetRef.current = Math.max(0, todayOffset);
                    hasScrolledToTodayRef.current = true;
                }
            }, 100); // 等待布局完成
        }
    }, [dayWidth]);

    // Pinch Gesture Handlers
    const onPinchHandlerStateChange = useCallback((event) => {
        if (event.nativeEvent.state === State.BEGAN) {
            setIsTimelineScrollEnabled(false);
            isPinchingRef.current = true;
            baseScaleRef.current = dayWidth;
            baseFocalXRef.current = event.nativeEvent.focalX;
            baseScrollXRef.current = scrollOffsetRef.current;
        } else if (event.nativeEvent.oldState === State.ACTIVE) {
            isPinchingRef.current = false;
            setIsTimelineScrollEnabled(true);
        }
    }, [dayWidth]);

    const onPinchGestureEvent = useCallback((event) => {
        if (event.nativeEvent.state === State.ACTIVE && isPinchingRef.current) {
            const scale = event.nativeEvent.scale;
            let newWidth = baseScaleRef.current * scale;

            // Clamp width
            if (newWidth < 20) newWidth = 20;
            if (newWidth > 150) newWidth = 150;

            // Calculate scroll correction
            // We want the time point under the focal point to remain stationary
            // (baseScrollX + baseFocalX) / baseWidth = (newScrollX + focalX) / newWidth
            // Simplified: keep focal point relative to content constant-ish
            // Using baseFocalX for stability during pinch
            const timePoint = (baseScrollXRef.current + baseFocalXRef.current) / baseScaleRef.current;
            const newScrollX = (timePoint * newWidth) - baseFocalXRef.current;

            targetScrollXRef.current = Math.max(0, newScrollX);
            setDayWidth(newWidth);
        }
    }, []);

    // ... existing loadDiaries ...

    const loadDiaries = useCallback(async () => {
        const data = await getDiaries();
        setDiaries(data);
    }, []);

    const loadCategoryTree = useCallback(async () => {
        const tree = await getCategoriesWithItems();
        setCategoryTree(tree);
    }, []);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadDiaries();
            loadThoughts();
            loadPlans();
            loadHabitLogs();
            loadGoalMilestones();
        });
        return unsubscribe;
    }, [navigation, loadDiaries, loadThoughts, loadPlans]);

    // 当习惯详情模态框打开时，加载该习惯关联的物品
    useEffect(() => {
        if (isHabitDetailVisible && selectedPlan) {
            const loadLinkedItems = async () => {
                try {
                    const items = await getEntityLinks(selectedPlan.id);
                    setSelectedPlanItems(items);
                } catch (error) {
                    console.error('加载关联物品失败:', error);
                    setSelectedPlanItems([]);
                }
            };
            loadLinkedItems();
        } else {
            // 模态框关闭时清空
            setSelectedPlanItems([]);
        }
    }, [isHabitDetailVisible, selectedPlan]);

    // --- Nodes (Thoughts) Logic ---
    const loadThoughts = useCallback(async () => {
        // Now fetching 'nodes' (Concepts)
        const data = await getAllNodes();
        setThoughts(data);

        // Also fetch graph data
        const gData = await getGraphData();
        setGraphData(gData);
    }, []);

    const handleUpgradeHabit = (oldHabit) => {
        // 1. Prepare data
        setUpgradeSourceHabit(oldHabit);

        // 2. Close current modal (PlanDetailModal)
        setSelectedProject(null);

        // 3. Open Create Modal after delay
        setTimeout(() => {
            // Fix: Set Parent ID to Old Habit ID (Creating a Chain: Project -> Old -> New)
            setParentPlanId(oldHabit.id);
            setPlanType('habit');
            setIsHabitCreateModalVisible(true);
        }, 300);
    };

    const handleCreateHabitSubmit = async (title, parentId, targetVal, colorType, unitTemplate, freqType, freqValue, linkedItems) => {
        const newPlan = await insertPlan(
            'habit', title, '', null, null, parentId,
            parseInt(targetVal) || 0, colorType, unitTemplate,
            freqType, freqValue
        );

        if (newPlan) {
            if (linkedItems && linkedItems.length > 0) {
                for (const item of linkedItems) {
                    await linkHabitToItem(newPlan.id, item.id);
                }
            }

            // Upgrade Logic
            if (upgradeSourceHabit) {
                // 1. Mark old habit as done/archived
                await updatePlanStatus(upgradeSourceHabit.id, 'done');
                // 2. Link Old -> New
                await createLink(upgradeSourceHabit.id, 'plan', newPlan.id, 'plan');
                setUpgradeSourceHabit(null);
            }
        }

        loadPlans();
    };

    const handleAddStandaloneProject = () => {
        Alert.prompt('新建项目', '输入项目名称', async (text) => {
            if (text && text.trim()) {
                await addProject(null, text.trim(), null); // No Goal, No Stage
                loadPlans(); // Reload all plans
            }
        });
    };

    const loadPlans = useCallback(async () => {
        const data = await getPlans();
        setPlans(data);
    }, []);

    const loadHabitLogs = useCallback(async () => {
        const logs = await getAllHabitLogs();
        const logsMap = {};
        logs.forEach(log => {
            if (!logsMap[log.plan_id]) logsMap[log.plan_id] = new Set();
            logsMap[log.plan_id].add(log.date);
        });
        setHabitLogs(logsMap);
    }, []);

    const loadGoalMilestones = useCallback(async () => {
        const milestones = await getAllGoalMilestones();
        const map = {};
        milestones.forEach(m => {
            if (!map[m.plan_id]) map[m.plan_id] = [];
            map[m.plan_id].push(m);
        });
        setGoalMilestones(map);
    }, []);

    const handleCheckIn = async (planId, customValue = null, customUnit = null) => {
        const today = new Date().toISOString().split('T')[0];
        const currentLogs = habitLogs[planId] || new Set();
        const plan = plans.find(p => p.id === planId);

        if (currentLogs.has(today)) {
            // Already checked in -> Toggle Off
            await removeHabitLog(planId, today);
        } else {
            // 检查是否需要输入数值
            if (plan?.unit_template && customValue === null) {
                // 弹出输入框让用户填写数值
                Alert.prompt(
                    '记录数值',
                    `今天${plan.title}多少${plan.unit_template}？`,
                    [
                        { text: '跳过', style: 'cancel', onPress: () => performCheckIn(planId, today, null, null, plan) },
                        { text: '确定', onPress: (val) => performCheckIn(planId, today, val, plan.unit_template, plan) }
                    ],
                    'plain-text',
                    '',
                    'numeric'
                );
                return; // 等待用户输入
            }
            // 直接打卡
            await performCheckIn(planId, today, customValue, customUnit, plan);
        }
        loadHabitLogs(); // Refresh
    };

    // 执行实际的打卡操作
    const performCheckIn = async (planId, date, value, unit, plan) => {
        await checkInHabit(planId, date, value, unit);

        // --- Item Link Integration: Log Usage ---
        const linkedItems = await getEntityLinks(planId);
        if (linkedItems.length > 0) {
            const title = plan ? plan.title : '未知任务';
            const valueStr = value && unit ? ` ${value}${unit}` : '';
            for (const item of linkedItems) {
                // Simplify log content: "跑步 5公里" instead of "通过习惯打卡使用..."
                await addItemLog(item.id, 'use', planId, `${title}${valueStr}`, date);
            }
            console.log(`[ItemLog] Logged usage for ${linkedItems.length} items linked to Plan ${planId}`);
        }
        loadHabitLogs(); // Refresh
    };

    // Helper: Get today's date string (YYYY-MM-DD)
    const getTodayStr = () => new Date().toISOString().split('T')[0];

    const calculateStreak = (planId) => {
        const logs = habitLogs[planId];
        if (!logs || logs.size === 0) return 0;

        const todayStr = new Date().toISOString().split('T')[0];
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (!logs.has(todayStr) && !logs.has(yesterdayStr)) {
            return 0;
        }

        let streak = 0;
        let checkDate = new Date();
        if (!logs.has(todayStr)) {
            checkDate.setDate(checkDate.getDate() - 1);
        }

        while (true) {
            const dateStr = checkDate.toISOString().split('T')[0];
            if (logs.has(dateStr)) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    };

    const handleSkipHabit = async (habit, overdueDateStr) => {
        Alert.alert(
            "彻底放弃",
            "确定放弃这次打卡吗？系统将记录为「已跳过」，并等待下一个周期。",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "确定放弃",
                    style: "destructive",
                    onPress: async () => {
                        await checkInHabit(habit.id, overdueDateStr, 'skipped');
                        loadPlans();
                    }
                }
            ]
        );
    };

    const handleDelayHabit = async (habit, overdueDateStr) => {
        Alert.alert(
            "顺延任务",
            "是否将该任务顺延到今天？\n\n这会调整计划的开始日期，使今天成为新的打卡日。",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "顺延到今天",
                    onPress: async () => {
                        // Calculate Diff
                        const overDate = new Date(overdueDateStr);
                        const today = new Date();
                        // Reset time parts to ensure pure date diff
                        overDate.setHours(0, 0, 0, 0);
                        today.setHours(0, 0, 0, 0);

                        const diffTime = today.getTime() - overDate.getTime();
                        // Add diff to start_date
                        const originalStart = new Date(habit.start_date || habit.created_at);
                        const newStart = new Date(originalStart.getTime() + diffTime);
                        const newStartStr = newStart.toISOString().split('T')[0];

                        await updatePlanStartDate(habit.id, newStartStr);
                        loadPlans();
                        Alert.alert("已顺延", "任务已移动到今天，请记得打卡！");
                    }
                }
            ]
        );
    };

    const handleAddMilestone = async () => {
        if (!selectedPlan || !milestoneInput.trim()) return;
        await addGoalMilestone(selectedPlan.id, milestoneInput.trim());
        setMilestoneInput('');
        loadGoalMilestones();
    };

    const handleToggleMilestone = async (id) => {
        // Check current status to decide if we are completing
        const allMilestones = Object.values(goalMilestones).flat();
        const milestone = allMilestones.find(m => m.id === id);
        const isCompleting = milestone && !milestone.is_completed;

        await toggleGoalMilestone(id);

        if (isCompleting) {
            // --- Item Link Integration: Log Usage ---
            const linkedItems = await getEntityLinks(id); // Function uses links table, source_id matches milestone id
            if (linkedItems.length > 0) {
                const today = new Date().toISOString().split('T')[0];
                for (const item of linkedItems) {
                    await addItemLog(item.id, 'use', id, `完成一次性任务: ${milestone.title}`, today);
                }
                console.log(`[ItemLog] Logged usage for ${linkedItems.length} items linked to Task ${id}`);
            }
        }

        loadGoalMilestones();
    };

    const handleDeleteMilestone = async (id) => {
        Alert.alert('删除里程碑', '确定要删除吗？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: async () => {
                    await deleteGoalMilestone(id);
                    loadGoalMilestones();
                }
            }
        ]);
    };

    const handleAddThought = () => {
        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
        setIsAddModalVisible(true);
    };

    const STATUS_MAP = {
        seed: { icon: 'leaf-outline', color: '#81C784', label: '萌芽', bg: '#F1F8E9', border: '#C5E1A5' },
        sprouting: { icon: 'telescope-outline', color: '#4DB6AC', label: '探索', bg: '#E0F7FA', border: '#B2EBF2' },
        mature: { icon: 'flower-outline', color: '#FFD54F', label: '成熟', bg: '#FFF8E1', border: '#FFE082' },
        completed: { icon: 'checkmark-circle-outline', color: '#90A4AE', label: '归档', bg: '#F5F5F5', border: '#E0E0E0' },
        diary: { icon: 'book-outline', color: '#B0BEC5', label: '日记', bg: '#FAFAFA', border: '#ECEFF1' },
    };

    useEffect(() => {
        if (isMentionModalVisible) {
            loadCategoryTree();
        }
    }, [isMentionModalVisible, loadCategoryTree]);

    // Handle Input Change & Detect @
    const handleInputChange = async (text) => {
        setInputText(text);

        // Trigger modal if user types '@' (even without space, for CJK support)
        // Trigger modal if user types '@' (even without space, for CJK support)
        // DISABLED: Let AutocompleteInput handle @ logic internally with inline suggestions
        // if (text.endsWith('@')) {
        //     if (!isMentionModalVisible) {
        //         setIsMentionModalVisible(true);
        //     }
        // }
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled) {
            setSelectedImages(prev => [...prev, result.assets[0].uri]);
        }
    };

    const removeImage = (index) => {
        setSelectedImages(prev => prev.filter((_, i) => i !== index));
    };

    // --- Edit / Delete Actions ---

    const handleAction = (diary) => {
        // Toggle dropdown menu
        if (expandedCardId === diary.id) {
            setExpandedCardId(null);
        } else {
            setExpandedCardId(diary.id);
        }
    };

    const startEditing = (diary) => {
        setEditingDiaryId(diary.id);
        setEditingItemType(diary.type || 'diary'); // Track type for robust saving
        setDiaryTitle(diary.title || ''); // Load title
        setInputText(diary.content || '');
        setSelectedImages(diary.images || []);

        if (diary.mentions) {
            const ids = new Set(diary.mentions.map(m => m.item_id));
            setPendingMentionIds(ids);
        }

        setIsAddModalVisible(true); // Open modal for editing

        // Focus input
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
    };

    const cancelEditing = () => {
        setEditingDiaryId(null);
        setDiaryTitle(''); // Clear title
        setInputText('');
        setSelectedImages([]);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear(); // Clear tracked links
        Keyboard.dismiss();
        setIsAddModalVisible(false); // Close Modal instead of blur
    };

    const confirmDelete = (id) => {
        Alert.alert('确认删除', '无法恢复', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: async () => {
                    await deleteDiary(id);
                    loadDiaries();
                    loadThoughts(); // Refresh graph to remove deleted nodes
                }
            }
        ]);
    };

    // --- Modal Logic ---
    const toggleCategory = (id) => {
        setExpandedCategories(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleItemSelection = (item) => {
        setSelectedMentionIds(prev => {
            const next = new Set(prev);
            if (next.has(item.id)) next.delete(item.id);
            else next.add(item.id);
            return next;
        });
    };

    const confirmMentions = () => {
        let namesToAppend = [];

        const findName = (id, nodes) => {
            for (const cat of nodes) {
                const foundItem = cat.items?.find(i => i.id === id);
                if (foundItem) return foundItem.title;

                if (cat.children) {
                    const foundDeep = findName(id, cat.children);
                    if (foundDeep) return foundDeep;
                }
            }
            return null;
        };

        Array.from(selectedMentionIds).forEach(id => {
            const name = findName(id, categoryTree);
            if (name) namesToAppend.push(name);
        });

        let newText = inputText;
        if (newText.trim().endsWith('@')) {
            newText = newText.substring(0, newText.lastIndexOf('@'));
        }

        const appendString = namesToAppend.map(name => `@${name} `).join(' ');
        const prefix = (newText.length > 0 && !newText.endsWith(' ')) ? ' ' : '';
        setInputText(newText + prefix + appendString + ' ');

        setPendingMentionIds(prev => {
            const next = new Set(prev);
            selectedMentionIds.forEach(id => next.add(id));
            return next;
        });

        setIsMentionModalVisible(false);
        setSelectedMentionIds(new Set());
    };


    const handleSubmit = async () => {
        // Allow saving if content is empty but it's a migration/title update (for Thoughts)
        // Adjust check: need at least Title OR Content OR Image
        if (!diaryTitle && !inputText.trim() && selectedImages.length === 0) return;

        // Check for duplicate Title if creating a Thought (AND NOT Editing)
        if (currentTab === 'thought' && !editingDiaryId) {
            const distinctTitle = diaryTitle ? diaryTitle.trim() : '';
            const existingThought = thoughts.find(t => t.title === distinctTitle);

            if (existingThought) {
                // If exists, redirect user flow
                console.log("[Logic] Thought exists, redirecting to Detail");
                setSelectedThought(existingThought);
                setPendingThoughtContent(inputText); // Carry over the content
                setIsThoughtDetailVisible(true);

                // Clear input
                setDiaryTitle('');
                setInputText('');
                setSelectedImages([]);
                setIsAddModalVisible(false);
                return;
            }
        }

        const pattern = /@([^\s]+)/g;
        const matches = [...inputText.matchAll(pattern)];

        // Track for feedback
        const feedbackThoughts = [];
        const feedbackItems = [];

        // We use a Map to track {id, type} for links
        // Initialize with manually selected nodes from Autocomplete
        const mentionsToLink = new Map();

        currentLinkedNodes.current.forEach(str => {
            const [id, type] = str.split(':');
            mentionsToLink.set(id, { id, type });
        });

        // Also track IDs for Diary Mentions (Items only currently support this table, but we can extend)
        const finalMentionIds = new Set(pendingMentionIds);

        if (matches.length > 0) {
            for (const m of matches) {
                let raw = m[1];
                // Strip common punctuation (CN/EN) from end
                const title = raw.replace(/[.,;!?，。；！？]+$/, "");
                if (!title) continue;

                // 1. Search for potential items (fuzzy match)
                const itemRes = await searchItems(title);

                // 2. Check strict text match against candidates
                const candidates = itemRes.sort((a, b) => b.title.length - a.title.length);
                let bestMatchItem = null;

                for (const candidate of candidates) {
                    if (title.toLowerCase() === candidate.title.toLowerCase()) {
                        bestMatchItem = candidate;
                        break;
                    }
                }

                if (bestMatchItem) {
                    console.log(`[Debug] Matched Item: "${bestMatchItem.title}"`);
                    finalMentionIds.add(bestMatchItem.id);
                    mentionsToLink.set(bestMatchItem.id, { id: bestMatchItem.id, type: 'item' });
                    feedbackItems.push(bestMatchItem.title);
                } else {
                    console.log(`[Debug] No Item matched for "${title}", checking Thought Node.`);
                    // 3. If no Item matched the text, treat as Diary (Node)
                    const node = await getOrCreateNode(title, 'diary');
                    if (node) {
                        finalMentionIds.add(node.id);
                        mentionsToLink.set(node.id, { id: node.id, type: node.type });
                        feedbackThoughts.push(title);
                    }
                }
            }
        }

        // 4. Ensure all Item links (from Manual Selection or Graph Links) are included in Diary Mentions
        // This fixes the issue where an item is linked in Graph but not in Diary Mentions
        for (const [id, linkData] of mentionsToLink.entries()) {
            if (linkData.type === 'item') {
                finalMentionIds.add(id);
            }
        }

        const validIds = Array.from(finalMentionIds);
        console.log('[Debug] Final Mention IDs to Link:', validIds);

        // Feedback Alert
        if (feedbackThoughts.length > 0 || feedbackItems.length > 0) {
            const msg = [
                feedbackThoughts.length ? `🌱 新增/关联想法: ${feedbackThoughts.join(', ')}` : '',
                feedbackItems.length ? `📦 关联物品: ${feedbackItems.join(', ')}` : ''
            ].filter(Boolean).join('\n');
            // Small delay to ensure modal close animation doesn't conflict? 
            // Or just alert.
            console.log("Fetching check nodes for debug...");
            const allNodes = await getAllNodes();
            setTimeout(() => {
                Alert.alert("关联成功", msg + `\n\n(Debug: DB Total Thoughts: ${allNodes.length})`);
            }, 500);
        }


        // ... (rest of handleSubmit)

        if (currentTab === 'thought' && !editingDiaryId) {
            // Check for duplicate Title
            const distinctTitle = diaryTitle ? diaryTitle.trim() : '';
            const existingThought = thoughts.find(t => t.title === distinctTitle);

            if (existingThought) {
                // If exists, redirect user flow
                setSelectedThought(existingThought);
                setPendingThoughtContent(inputText); // Carry over the content
                setIsThoughtDetailVisible(true);

                // Clear input and close add modal
                setDiaryTitle('');
                setInputText('');
                setSelectedImages([]);
                setIsAddModalVisible(false);
                return;
            }

            // --- Thought Logic ---
            console.log("Creating Thought:", diaryTitle);

            // 1. Create Thought
            const thoughtId = await insertThought(diaryTitle || '无题想法', inputText, 'seed');

            // 2. Create Links
            // Link This Thought -> Targets
            for (const target of mentionsToLink.values()) {
                // sourceId, sourceType, targetId, targetType
                await createLink(thoughtId, 'thought', target.id, target.type);
            }

            // 3. Log (Optional, if we want a history of this thought)
            if (inputText.trim()) {
                await addThoughtLog(thoughtId, inputText, creationDate, selectedImages);
            }

        } else {
            let targetDiaryId = editingDiaryId;

            if (editingDiaryId) {
                // Robust Check using explicit type tracked at start of edit
                if (editingItemType === 'thought') {
                    // Do Migration
                    console.log("[Logic] Migrating Thought to Diary:", editingDiaryId);
                    const success = await migrateThoughtToDiary(editingDiaryId, diaryTitle, inputText, new Date().toISOString().split('T')[0], selectedImages, Array.from(finalMentionIds));
                    if (success) {
                        // Optimistic Update: Remove from thoughts, Add to diaries
                        setThoughts(prev => prev.filter(t => t.id !== editingDiaryId));

                        // Construct temporary diary object for immediate display
                        const newDiary = {
                            id: editingDiaryId,
                            title: diaryTitle,
                            content: inputText,
                            date: new Date().toISOString().split('T')[0],
                            images: JSON.stringify(selectedImages),
                            updated_at: Date.now(),
                            type: 'diary'
                        };
                        setDiaries(prev => [newDiary, ...prev]);

                        // Wait for DB to settle before hard refresh
                        await new Promise(r => setTimeout(r, 200));
                    }
                } else {
                    // Normal Diary Update
                    console.log(`[Logic] Updating Diary via Type Check: ${editingDiaryId}`);
                    await updateDiary(editingDiaryId, inputText, selectedImages, Array.from(finalMentionIds), diaryTitle);

                    // Optimistic Update for Normal Edit
                    setDiaries(prev => prev.map(d =>
                        d.id === editingDiaryId
                            ? { ...d, title: diaryTitle, content: inputText, images: JSON.stringify(selectedImages), updated_at: Date.now() }
                            : d
                    ));
                }
                setEditingDiaryId(null);
                setEditingItemType('diary'); // Reset type default
            } else {
                const date = creationDate;
                // insertDiary returns the new ID
                targetDiaryId = await insertDiary(inputText, date, selectedImages, Array.from(finalMentionIds), diaryTitle);
            }

            // Create Graph Links for Diary -> Mentions
            if (targetDiaryId) {
                for (const target of mentionsToLink.values()) {
                    await createLink(targetDiaryId, 'diary', target.id, target.type);
                }
            }
        }

        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
        setIsAddModalVisible(false); // Valid close

        // Force refresh all lists
        await Promise.all([
            loadDiaries(),
            loadThoughts()
        ]);
    };

    const handleMentionClick = async (itemTitle, potentialMentions) => {
        const mentionedItem = potentialMentions.find(m => m.item_title === itemTitle);

        // 1. Check if it's a Thought (New Logic)
        if (mentionedItem?.type === 'thought') {
            const thought = thoughts.find(t => t.id === mentionedItem.item_id);
            if (thought) {
                setSelectedThought(thought);
                setPendingThoughtContent('');
                setIsThoughtDetailVisible(true);
            } else {
                Alert.alert('提示', '该想法可能已被删除');
            }
            return;
        }

        let targetId = mentionedItem?.item_id;

        if (!targetId) {
            const searchRes = await searchItems(itemTitle);
            const exactMatch = searchRes.find(i => i.title === itemTitle);
            targetId = exactMatch?.id;
        }

        if (targetId) {
            const fullItem = await getItem(targetId);
            if (fullItem) {
                navigation.navigate('AddItem', { item: fullItem });
            } else {
                Alert.alert('提示', '该物品可能已被删除');
            }
        }
    };

    const renderDiaryContent = (diary) => {
        const text = diary.content || '';

        if (!diary.mentions || diary.mentions.length === 0) {
            return <Text style={styles.diaryText}>{text}</Text>;
        }

        const mentionMap = new Map();
        diary.mentions.forEach(m => mentionMap.set(`@${m.item_title} `, m));

        const titles = diary.mentions
            .map(m => m.item_title)
            .filter(t => t) // Filter out null titles
            .sort((a, b) => b.length - a.length)
            .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

        if (titles.length === 0) return <Text style={styles.diaryText}>{text}</Text>;

        const pattern = new RegExp(`(@(?: ${titles.join('|')}))`, 'g');
        const parts = text.split(pattern);

        return (
            <Text style={styles.diaryText}>
                {parts.map((part, index) => {
                    if (mentionMap.has(part)) {
                        const m = mentionMap.get(part);
                        return (
                            <Text
                                key={index}
                                style={styles.mentionLink}
                                onPress={() => handleMentionClick(m.item_title, diary.mentions)}
                            >
                                {part}
                            </Text>
                        );
                    }
                    return <Text key={index}>{part}</Text>;
                })}
            </Text>
        );
    };

    const renderTree = (nodes, level = 0) => {
        if (!nodes) return null;
        return nodes.map(node => (
            <View key={node.id}>
                <TouchableOpacity
                    style={[styles.categoryHeader, { paddingLeft: 15 + level * 15 }]}
                    onPress={() => toggleCategory(node.id)}
                >
                    <Text style={styles.categoryTitle}>{node.title}</Text>
                    <Ionicons
                        name={expandedCategories.has(node.id) ? "chevron-down" : "chevron-forward"}
                        size={16}
                        color={COLORS.secondaryText}
                    />
                </TouchableOpacity>

                {expandedCategories.has(node.id) && (
                    <View>
                        {node.items && node.items.map(item => (
                            <TouchableOpacity
                                key={item.id}
                                style={[styles.itemRow, { paddingLeft: 30 + level * 15 }, selectedMentionIds.has(item.id) && styles.itemRowSelected]}
                                onPress={() => toggleItemSelection(item)}
                            >
                                <View style={[styles.itemCheck, selectedMentionIds.has(item.id) && styles.itemCheckSelected]}>
                                    {selectedMentionIds.has(item.id) && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                </View>
                                {item.image && <Image source={{ uri: item.image }} style={styles.itemThumb} />}
                                <Text style={styles.subCategoryTitle}>{item.title}</Text>
                            </TouchableOpacity>
                        ))}
                        {node.children && renderTree(node.children, level + 1)}
                    </View>
                )}
            </View>
        ));
    };

    const renderItem = ({ item, index }) => {
        // Check if previous item has same date
        const isSameDate = index > 0 && diaries[index - 1].date === item.date;

        return (
            <View style={styles.timelineItem}>
                {/* Left: Date (Only show if different from previous) */}
                <View style={styles.timelineLeft}>
                    {!isSameDate && (
                        <View style={styles.dateBubble}>
                            <Text style={styles.dateDay}>{item.date.split('-')[2]}</Text>
                            <Text style={styles.dateMonth}>{item.date.split('-')[1]}月</Text>
                        </View>
                    )}
                    <View style={styles.line} />
                </View>

                {/* Right: Card */}
                <View style={styles.cardContainer}>
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                            setExpandedCardId(null); // Close any open menu
                            startEditing(item);
                        }}
                        style={styles.card}
                    >
                        {/* Header Row: Title/Content + Menu Button */}
                        <View style={styles.cardHeader}>
                            <View style={{ flex: 1 }}>
                                {/* Show title if exists */}
                                {item.title && (
                                    <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.primaryText, marginBottom: 4 }}>
                                        {item.title}
                                    </Text>
                                )}
                                {renderDiaryContent(item)}
                            </View>
                            <TouchableOpacity
                                style={styles.moreBtn}
                                onPress={(e) => {
                                    e.stopPropagation && e.stopPropagation();
                                    handleAction(item);
                                }}
                            >
                                <Ionicons name="ellipsis-horizontal" size={18} color={COLORS.secondaryText} />
                            </TouchableOpacity>
                        </View>

                        {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                            <View style={styles.diaryImagesGrid}>
                                {item.images.map((imgUri, idx) => (
                                    <TouchableOpacity key={idx} onPress={() => setViewingImageUri(imgUri)} activeOpacity={0.9}>
                                        <Image source={{ uri: imgUri }} style={styles.diaryImage} />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {item.mentions && item.mentions.length > 0 && (
                            <View style={styles.mentionImages}>
                                {item.mentions.map(m => (
                                    m.item_image ? (
                                        <TouchableOpacity
                                            key={m.item_id}
                                            style={styles.mentionThumbContainer}
                                            onPress={() => handleMentionClick(m.item_title, item.mentions)}
                                        >
                                            <Image source={{ uri: m.item_image }} style={styles.miniThumb} />
                                            <Text style={styles.miniThumbText} numberOfLines={1}>{m.item_title}</Text>
                                        </TouchableOpacity>
                                    ) : null
                                ))}
                            </View>
                        )}

                        {/* Footer: Time */}
                        <Text style={styles.timestamp}>
                            {new Date(item.created_at).getHours().toString().padStart(2, '0')}:
                            {new Date(item.created_at).getMinutes().toString().padStart(2, '0')}
                        </Text>
                    </TouchableOpacity>

                    {/* Dropdown Menu */}
                    {expandedCardId === item.id && (
                        <View style={{
                            position: 'absolute',
                            top: 40,
                            right: 10,
                            backgroundColor: '#FFF',
                            borderRadius: 8,
                            ...SHADOW,
                            zIndex: 100,
                            padding: 4,
                        }}>
                            <TouchableOpacity
                                onPress={() => {
                                    setExpandedCardId(null);
                                    startEditing(item);
                                }}
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    paddingVertical: 10,
                                    paddingHorizontal: 16,
                                    borderBottomWidth: 1,
                                    borderBottomColor: COLORS.line
                                }}
                            >
                                <Ionicons name="create-outline" size={18} color={COLORS.primaryText} />
                                <Text style={{ marginLeft: 8, color: COLORS.primaryText, fontSize: 14 }}>编辑</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    setExpandedCardId(null);
                                    confirmDelete(item.id);
                                }}
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    paddingVertical: 10,
                                    paddingHorizontal: 16,
                                }}
                            >
                                <Ionicons name="trash-outline" size={18} color={COLORS.delete} />
                                <Text style={{ marginLeft: 8, color: COLORS.delete, fontSize: 14 }}>删除</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

            </View>
        );
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
            <View style={[styles.header, { backgroundColor: COLORS.background }]}>
                <View style={styles.headerTop}>
                    <Text style={[styles.headerTitle, { color: COLORS.primaryText }]}>记忆仓库</Text>
                    {/* Absolute positioned Add button to avoid layout shift */}
                    <TouchableOpacity
                        onPress={() => {
                            if (currentTab === 'diary') setIsAddModalVisible(true);
                            else if (currentTab === 'schedule') {
                                setPlanType('project');
                                setIsPlanModalVisible(true);
                            }
                            else handleAddThought();
                        }}
                        style={{ position: 'absolute', right: 0, padding: 4 }}
                    >
                        <Ionicons name="add" size={28} color={COLORS.accent} />
                    </TouchableOpacity>
                </View>

                {/* Tab Switcher */}
                <View style={[styles.tabContainer, { backgroundColor: COLORS.inputBg }]}>
                    {['diary', 'schedule', 'thought'].map((tab, index) => (
                        <TouchableOpacity
                            key={tab}
                            style={[
                                styles.tabBtn,
                                currentTab === tab && {
                                    backgroundColor: COLORS.card,
                                    ...SHADOW,
                                    shadowOpacity: 0.1
                                }
                            ]}
                            onPress={() => {
                                setCurrentTab(tab);
                                pagerRef.current?.setPage(index);
                            }}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={{
                                    fontSize: 14,
                                    fontWeight: currentTab === tab ? '600' : '500',
                                    color: currentTab === tab ? COLORS.primaryText : COLORS.secondaryText
                                }}>
                                    {tab === 'diary' ? "📸 日记" : tab === 'schedule' ? "📅 安排" : "💡 想法"}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <PagerView
                ref={pagerRef}
                style={{ flex: 1 }}
                initialPage={0}
                scrollEnabled={!(currentTab === 'thought' && thoughtViewMode === 'graph')}
                onPageSelected={e => {
                    const index = e.nativeEvent.position;
                    const tabs = ['diary', 'schedule', 'thought'];
                    setCurrentTab(tabs[index]);
                }}
            >
                {/* Page 0: Diary */}
                <View key="0" style={{ flex: 1 }}>
                    <FlatList
                        key="diary_list"
                        data={diaries}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons name="book-outline" size={60} color="#D1D1D6" />
                                <Text style={styles.emptyText}>还没有日记，写下第一篇吧...</Text>
                            </View>
                        }
                    />
                </View>

                {/* Page 1: Schedule */}
                <View key="1" style={{ flex: 1 }}>
                    <ScheduleView
                        scheduleData={scheduleData}
                        onOpenCreateHabit={() => setIsHabitCreateModalVisible(true)}
                        onOpenPlanDetail={(plan, type) => {
                            if (type === 'project' || (plan && plan.type === 'project')) {
                                setSelectedProject(plan);
                            } else {
                                setSelectedPlan(plan);
                                setIsPlanDetailVisible(true);
                            }
                        }}
                        COLORS={COLORS}
                    />
                </View>

                {/* Page 2: Thoughts */}
                <View key="2" style={{ flex: 1, backgroundColor: COLORS.background }}>

                    {/* View Toggle - Floating / Top Centered */}
                    <View style={{ flexDirection: 'row', justifyContent: 'center', paddingVertical: 10, zIndex: 10 }}>
                        <View style={{ flexDirection: 'row', backgroundColor: COLORS.inputBg, borderRadius: 20, padding: 2, alignItems: 'center' }}>
                            <TouchableOpacity
                                onPress={() => setThoughtViewMode('list')}
                                style={{
                                    paddingVertical: 6,
                                    paddingHorizontal: 16,
                                    borderRadius: 18,
                                    backgroundColor: thoughtViewMode === 'list' ? COLORS.card : 'transparent',
                                    shadowColor: thoughtViewMode === 'list' ? '#000' : 'transparent',
                                    shadowOpacity: thoughtViewMode === 'list' ? 0.1 : 0,
                                    shadowRadius: 2,
                                    elevation: thoughtViewMode === 'list' ? 2 : 0
                                }}
                            >
                                <Ionicons name="grid-outline" size={16} color={thoughtViewMode === 'list' ? COLORS.primaryText : COLORS.secondaryText} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => setThoughtViewMode('graph')}
                                style={{
                                    paddingVertical: 6,
                                    paddingHorizontal: 16,
                                    borderRadius: 18,
                                    backgroundColor: thoughtViewMode === 'graph' ? COLORS.card : 'transparent',
                                    shadowColor: thoughtViewMode === 'graph' ? '#000' : 'transparent',
                                    shadowOpacity: thoughtViewMode === 'graph' ? 0.1 : 0,
                                    shadowRadius: 2,
                                    elevation: thoughtViewMode === 'graph' ? 2 : 0
                                }}
                            >
                                <Ionicons name="git-network-outline" size={16} color={thoughtViewMode === 'graph' ? COLORS.primaryText : COLORS.secondaryText} />
                            </TouchableOpacity>
                        </View>

                        {/* Manage Button (Only in List Mode) */}
                        {thoughtViewMode === 'list' && (
                            <TouchableOpacity
                                onPress={() => {
                                    if (isSelectionMode) {
                                        setIsSelectionMode(false);
                                        setSelectedThoughtIds(new Set());
                                    } else {
                                        setIsSelectionMode(true);
                                    }
                                }}
                                style={{
                                    position: 'absolute',
                                    right: 20,
                                    top: 10,
                                    backgroundColor: isSelectionMode ? COLORS.accent : COLORS.card,
                                    paddingHorizontal: 12,
                                    paddingVertical: 6,
                                    borderRadius: 16,
                                    borderWidth: 1,
                                    borderColor: COLORS.line
                                }}
                            >
                                <Text style={{ fontSize: 12, fontWeight: '600', color: isSelectionMode ? '#FFF' : COLORS.primaryText }}>
                                    {isSelectionMode ? '取消' : '管理'}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {thoughtViewMode === 'graph' ? (
                        <GraphView
                            nodes={graphData.nodes}
                            links={graphData.links}
                            onNodePress={(node) => {
                                if (node.type === 'item') {
                                    // 物品：跳转到 AddItem 详情页
                                    navigation.navigate('AddItem', { item: node });
                                } else if (node.type === 'diary') {
                                    // 日记：打开编辑弹窗
                                    const fullDiary = diaries.find(d => d.id === Number(node.id));
                                    if (fullDiary) {
                                        startEditing(fullDiary);
                                    } else {
                                        Alert.alert('提示', '日记数据未加载，请稍后再试');
                                    }
                                } else if (node.type === 'habit' || node.type === 'goal') {
                                    // 习惯/目标：从 plans 状态获取完整数据后打开对应弹窗
                                    const fullPlan = plans.find(p => p.id === Number(node.id));
                                    if (fullPlan) {
                                        setSelectedPlan(fullPlan);
                                        if (node.type === 'goal') {
                                            setIsVisionDetailVisible(true);
                                        } else {
                                            setIsHabitDetailVisible(true);
                                        }
                                    } else {
                                        Alert.alert(node.title, '计划数据未加载，请稍后再试');
                                    }
                                } else {
                                    setSelectedThought(node);
                                    setPendingThoughtContent('');
                                    setIsThoughtDetailVisible(true);
                                }
                            }}
                        />
                    ) : (
                        <ScrollView
                            contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
                            refreshControl={
                                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.accent]} tintColor={COLORS.accent} />
                            }
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                {/* Left Column */}
                                <View style={{ flex: 1, marginRight: 6 }}>
                                    {thoughts.filter((_, i) => i % 2 === 0).map((item) => {
                                        // Standardized Style
                                        const isDiary = item.type === 'diary';

                                        return (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={{
                                                    backgroundColor: '#FFF',
                                                    borderRadius: 16,
                                                    marginBottom: 12,
                                                    padding: 16,
                                                    shadowColor: '#000',
                                                    shadowOffset: { width: 0, height: 2 },
                                                    shadowOpacity: 0.05,
                                                    shadowRadius: 6,
                                                    elevation: 2,
                                                }}
                                                onPress={() => {
                                                    if (isSelectionMode) {
                                                        const newSet = new Set(selectedThoughtIds);
                                                        if (newSet.has(item.id)) newSet.delete(item.id);
                                                        else newSet.add(item.id);
                                                        setSelectedThoughtIds(newSet);
                                                        return;
                                                    }

                                                    // Unify Interaction: Always open Diary Editor
                                                    startEditing(item);
                                                }}
                                                onLongPress={() => {
                                                    if (isSelectionMode) return;
                                                    // Enter selection mode on long press
                                                    setIsSelectionMode(true);
                                                    const newSet = new Set();
                                                    newSet.add(item.id);
                                                    setSelectedThoughtIds(newSet);
                                                }}
                                            >
                                                {isSelectionMode && (
                                                    <View style={{ position: 'absolute', top: 8, right: 8, zIndex: 10 }}>
                                                        <Ionicons
                                                            name={selectedThoughtIds.has(item.id) ? "checkbox" : "square-outline"}
                                                            size={24}
                                                            color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                                                        />
                                                    </View>
                                                )}
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                        <Ionicons name={isDiary ? "book-outline" : "bulb-outline"} size={14} color="#999" />
                                                        <Text style={{ fontSize: 10, color: '#999', fontWeight: '500', marginLeft: 4 }}>
                                                            {isDiary ? "日记" : "想法"}
                                                        </Text>
                                                    </View>
                                                    <Text style={{ fontSize: 10, color: '#999' }}>
                                                        {new Date(item.updated_at).getMonth() + 1}/{new Date(item.updated_at).getDate()}
                                                    </Text>
                                                </View>

                                                <Text style={{ fontSize: 16, fontWeight: ' bold', color: '#333', marginBottom: 6, lineHeight: 22 }}>
                                                    {item.title}
                                                </Text>

                                                {item.content ? (
                                                    <Text style={{ fontSize: 13, color: '#666', lineHeight: 18 }} numberOfLines={4}>
                                                        {item.content}
                                                    </Text>
                                                ) : null}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                {/* Right Column */}
                                <View style={{ flex: 1, marginLeft: 6 }}>
                                    {thoughts.filter((_, i) => i % 2 !== 0).map((item) => {
                                        // Standardized Style
                                        const isDiary = item.type === 'diary';

                                        return (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={{
                                                    backgroundColor: '#FFF',
                                                    borderRadius: 16,
                                                    marginBottom: 12,
                                                    padding: 16,
                                                    shadowColor: '#000',
                                                    shadowOffset: { width: 0, height: 2 },
                                                    shadowOpacity: 0.05,
                                                    shadowRadius: 6,
                                                    elevation: 2,
                                                }}
                                                onPress={() => {
                                                    if (isSelectionMode) {
                                                        const newSet = new Set(selectedThoughtIds);
                                                        if (newSet.has(item.id)) newSet.delete(item.id);
                                                        else newSet.add(item.id);
                                                        setSelectedThoughtIds(newSet);
                                                        return;
                                                    }

                                                    // Unify Interaction: Always open Diary Editor
                                                    startEditing(item);
                                                }}
                                                onLongPress={() => {
                                                    if (isSelectionMode) return;
                                                    // Enter selection mode on long press
                                                    setIsSelectionMode(true);
                                                    const newSet = new Set();
                                                    newSet.add(item.id);
                                                    setSelectedThoughtIds(newSet);
                                                }}
                                            >
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                        <Ionicons name={isDiary ? "book-outline" : "bulb-outline"} size={14} color="#999" />
                                                        <Text style={{ fontSize: 10, color: '#999', fontWeight: '500', marginLeft: 4 }}>
                                                            {isDiary ? "日记" : "想法"}
                                                        </Text>
                                                    </View>
                                                    <Text style={{ fontSize: 10, color: '#999' }}>
                                                        {new Date(item.updated_at).getMonth() + 1}/{new Date(item.updated_at).getDate()}
                                                    </Text>
                                                </View>

                                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 6, lineHeight: 22 }}>
                                                    {item.title}
                                                </Text>

                                                {item.content ? (
                                                    <Text style={{ fontSize: 13, color: '#666', lineHeight: 18 }} numberOfLines={4}>
                                                        {item.content}
                                                    </Text>
                                                ) : null}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                            {thoughts.length === 0 && (
                                <View style={styles.emptyContainer}>
                                    <Ionicons name="bulb-outline" size={60} color="#D1D1D6" />
                                    <Text style={styles.emptyText}>还没有任何想法节点...</Text>
                                    <Text style={{ color: '#999', fontSize: 12, marginTop: 8 }}>在日记里输入 @ 即可创建</Text>
                                </View>
                            )}
                        </ScrollView>
                    )}

                    {/* Batch Action Bar */}
                    {isSelectionMode && (
                        <View style={{
                            position: 'absolute', bottom: 20, left: 20, right: 20,
                            backgroundColor: 'white', borderRadius: 24,
                            padding: 16, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 10, elevation: 5,
                            flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
                        }}>
                            <Text style={{ fontWeight: '600', color: '#666' }}>已选 {selectedThoughtIds.size} 项</Text>
                            <TouchableOpacity
                                disabled={selectedThoughtIds.size === 0}
                                onPress={() => {
                                    Alert.alert(
                                        '批量删除',
                                        `确定要删除选中的 ${selectedThoughtIds.size} 项吗？此操作不可恢复。`,
                                        [
                                            { text: '取消', style: 'cancel' },
                                            {
                                                text: '删除',
                                                style: 'destructive',
                                                onPress: async () => {
                                                    try {
                                                        const ids = Array.from(selectedThoughtIds);
                                                        for (const id of ids) {
                                                            // Check type? database APIs usually handle ID only if unique
                                                            // We know thought IDs and Diary IDs are unique? 
                                                            // deleteNode handles delete from nodes/thoughts.
                                                            // But if it's a DIARY, we need deleteDiary?
                                                            // Problem: deleteNode expects Node ID.
                                                            // If item.type == 'diary', we passed ID.
                                                            // Does deleteNode handle Diary tables? NO.

                                                            // We need to check type of item to delete correctly.
                                                            // BUT selectedThoughtIds only has IDs. We don't have types map easily.
                                                            // We can find item in 'thoughts' array (which is actually allNodes).

                                                            const item = thoughts.find(t => t.id === id);
                                                            if (item) {
                                                                if (item.type === 'diary') {
                                                                    await deleteDiary(item.id);
                                                                } else if (item.type === 'thought') {
                                                                    await deleteNode(item.id);
                                                                }
                                                            }
                                                        }

                                                        // Refresh
                                                        loadThoughts();
                                                        loadDiaries();
                                                        setIsSelectionMode(false);
                                                        setSelectedThoughtIds(new Set());
                                                        Alert.alert('已删除');
                                                    } catch (e) {
                                                        Alert.alert('部分删除失败', e.message);
                                                    }
                                                }
                                            }
                                        ]
                                    );
                                }}
                                style={{ backgroundColor: selectedThoughtIds.size > 0 ? '#FF3B30' : '#CCC', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 }}
                            >
                                <Text style={{ color: 'white', fontWeight: 'bold' }}>删除</Text>
                            </TouchableOpacity>
                        </View>
                    )}


                </View >
            </PagerView >

            {/* Replacement: Diary Add Modal */}
            < Modal
                visible={isAddModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => {
                    if (!editingDiaryId) cancelEditing(); // Only close if not editing (or just close and discard?) - consistency: cancelEditing clears all.
                    else cancelEditing();
                }
                }
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
                >
                    <View style={styles.modalInputContainer}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={cancelEditing}>
                                <Text style={styles.modalCancelText}>取消</Text>
                            </TouchableOpacity>
                            {/* Title removed for cleaner look */}
                            <TouchableOpacity
                                onPress={() => {
                                    handleSubmit();
                                    setIsAddModalVisible(false); // Close after submit
                                }}
                                disabled={!inputText.trim() && selectedImages.length === 0}
                            >
                                <Text style={[styles.modalSendText, (!inputText.trim() && selectedImages.length === 0) && { color: COLORS.secondaryText }]}>发布</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Title Input */}
                        <TextInput
                            style={{
                                fontSize: 22, // Larger title
                                fontWeight: '700',
                                color: COLORS.primaryText,
                                paddingHorizontal: 20, // Align with content
                                paddingTop: 15,
                                paddingBottom: 5,
                                // No border
                            }}
                            placeholder="标题"
                            placeholderTextColor="#C7C7CC"
                            value={diaryTitle}
                            onChangeText={setDiaryTitle}
                        />

                        <AutocompleteInput
                            style={styles.modalInput}
                            placeholder="今天想记录什么?(可用@关联想法与物品)"
                            placeholderTextColor="#C7C7CC"
                            value={inputText}
                            onChangeText={handleInputChange}
                            multiline
                            autoFocus
                            onLinkCreated={(node) => {
                                // Add to a Set. We store "ID:TYPE" string to ensure uniqueness of complex objects
                                // node.type comes from the DB union query ('concept', 'item', etc.)
                                const type = node.type || 'node';
                                currentLinkedNodes.current.add(`${node.id}:${type}`);
                            }}
                        />

                        {/* Image Preview List */}
                        {selectedImages.length > 0 && (
                            <ScrollView horizontal style={styles.modalImagePreview} showsHorizontalScrollIndicator={false}>
                                {selectedImages.map((img, index) => (
                                    <View key={index} style={styles.previewImageWrapper}>
                                        <Image source={{ uri: img }} style={styles.previewImage} />
                                        <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                                            <Ionicons name="close" size={14} color="#FFF" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </ScrollView>
                        )}

                        <View style={styles.modalToolbar}>
                            <TouchableOpacity onPress={pickImage} style={styles.modalToolBtn}>
                                <Ionicons name="image-outline" size={24} color={COLORS.primaryText} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    setCalendarMode('creation');
                                    setIsCalendarVisible(true);
                                }}
                                style={[styles.modalToolBtn, { flexDirection: 'row', width: 'auto', paddingHorizontal: 12 }]}
                            >
                                <Ionicons name="calendar-outline" size={20} color={COLORS.primaryText} />
                                <Text style={{ marginLeft: 6, color: COLORS.primaryText, fontWeight: '500' }}>
                                    {creationDate === new Date().toISOString().split('T')[0] ? '今天' : creationDate}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal >

            {/* Mention Modal */}
            < Modal
                visible={isMentionModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsMentionModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setIsMentionModalVisible(false)}>
                                <Text style={styles.modalCloseText}>取消</Text>
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>选择关联物品</Text>
                            <TouchableOpacity onPress={confirmMentions}>
                                <Text style={styles.modalConfirmText}>确定{selectedMentionIds.size > 0 ? `(${selectedMentionIds.size})` : ''}</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalContent}>
                            {renderTree(categoryTree)}
                            <View style={{ height: 50 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal >

            {/* Image Viewer Modal */}
            < Modal
                visible={!!viewingImageUri}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setViewingImageUri(null)}
            >
                <View style={styles.imageViewOverlay}>
                    <TouchableOpacity style={styles.imageViewCloseBtn} onPress={() => setViewingImageUri(null)}>
                        <Ionicons name="close" size={30} color="#FFF" />
                    </TouchableOpacity>
                    {viewingImageUri && (
                        <Image source={{ uri: viewingImageUri }} style={styles.createfullScreenImage} resizeMode="contain" />
                    )}
                </View>
            </Modal >

            {/* Plan Add Modal */}
            < Modal
                visible={isPlanModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsPlanModalVisible(false)}
            >
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <View style={{ width: '90%', maxHeight: '80%', backgroundColor: '#FFF', borderRadius: 20, padding: 20, ...SHADOW }}>
                        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps='handled'>
                            <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 20, alignSelf: 'center', color: '#333' }}>
                                {planType === 'project' ? '✨ 新建项目' : planType === 'habit' ? '✅ 新建行动' : '🚩 新建目标'}
                                {parentPlanId && ' (关联)'}
                            </Text>

                            <View style={{ marginBottom: 15 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F7F9', borderRadius: 12, borderWidth: 1, borderColor: '#E5E5EA', paddingHorizontal: 12, paddingVertical: 2 }}>
                                    <Ionicons name={planType === 'habit' ? "repeat" : "pricetag-outline"} size={20} color="#999" />
                                    <TextInput
                                        style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 8, fontSize: 16, color: '#333' }}
                                        placeholder="标题 (例如: 每日晨跑)"
                                        placeholderTextColor="#999"
                                        value={planTitle}
                                        onChangeText={setPlanTitle}
                                        autoFocus
                                    />
                                </View>
                            </View>

                            {planType === 'project' && (
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
                                    <TouchableOpacity
                                        onPress={() => {
                                            Keyboard.dismiss();
                                            setCalendarMode('start');
                                            setCalendarMonth(planStartDate ? new Date(planStartDate) : new Date());
                                            setIsCalendarVisible(true);
                                        }}
                                        style={{ backgroundColor: '#F7F7F9', borderWidth: 1, borderColor: '#E5E5EA', padding: 12, borderRadius: 12, flex: 0.48, flexDirection: 'row', alignItems: 'center' }}
                                    >
                                        <Ionicons name="calendar-outline" size={18} color="#666" style={{ marginRight: 8 }} />
                                        <Text style={{ fontSize: 14, color: planStartDate ? '#333' : '#999', fontWeight: '500' }}>
                                            {planStartDate || '开始日期'}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => {
                                            Keyboard.dismiss();
                                            setCalendarMode('end');
                                            setCalendarMonth(planEndDate ? new Date(planEndDate) : new Date());
                                            setIsCalendarVisible(true);
                                        }}
                                        style={{ backgroundColor: '#F7F7F9', borderWidth: 1, borderColor: '#E5E5EA', padding: 12, borderRadius: 12, flex: 0.48, flexDirection: 'row', alignItems: 'center' }}
                                    >
                                        <Ionicons name="calendar-outline" size={18} color="#666" style={{ marginRight: 8 }} />
                                        <Text style={{ fontSize: 14, color: planEndDate ? '#333' : '#999', fontWeight: '500' }}>
                                            {planEndDate || '结束日期'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {planType === 'habit' && (
                                <View style={{ marginBottom: 15 }}>
                                    {/* Target Value Input */}
                                    {/* Target Value Input */}
                                    <View style={{ marginBottom: 12 }}>
                                        {/* Toggle: Days vs Date */}
                                        <View style={{ flexDirection: 'row', marginBottom: 8, backgroundColor: '#F2F2F7', borderRadius: 8, padding: 2 }}>
                                            <TouchableOpacity
                                                onPress={() => setTargetGoalType('days')}
                                                style={{ flex: 1, paddingVertical: 6, alignItems: 'center', backgroundColor: targetGoalType === 'days' ? '#FFF' : 'transparent', borderRadius: 6, shadowColor: targetGoalType === 'days' ? '#000' : 'transparent', shadowOpacity: 0.1, shadowRadius: 2 }}
                                            >
                                                <Text style={{ fontSize: 13, fontWeight: targetGoalType === 'days' ? '600' : '400', color: targetGoalType === 'days' ? '#333' : '#999' }}>按天数</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => setTargetGoalType('date')}
                                                style={{ flex: 1, paddingVertical: 6, alignItems: 'center', backgroundColor: targetGoalType === 'date' ? '#FFF' : 'transparent', borderRadius: 6, shadowColor: targetGoalType === 'date' ? '#000' : 'transparent', shadowOpacity: 0.1, shadowRadius: 2 }}
                                            >
                                                <Text style={{ fontSize: 13, fontWeight: targetGoalType === 'date' ? '600' : '400', color: targetGoalType === 'date' ? '#333' : '#999' }}>按日期</Text>
                                            </TouchableOpacity>
                                        </View>

                                        {targetGoalType === 'days' ? (
                                            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F7F9', borderRadius: 12, borderWidth: 1, borderColor: '#E5E5EA', paddingHorizontal: 12, paddingVertical: 2 }}>
                                                <Ionicons name="trophy-outline" size={20} color="#999" />
                                                <TextInput
                                                    style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 8, fontSize: 16, color: '#333' }}
                                                    placeholder="目标坚持天数 (如: 30)"
                                                    placeholderTextColor="#999"
                                                    keyboardType="numeric"
                                                    value={targetValue}
                                                    onChangeText={setTargetValue}
                                                />
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                onPress={() => {
                                                    Keyboard.dismiss();
                                                    setCalendarMode('target_goal_date');
                                                    setIsCalendarVisible(true);
                                                }}
                                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F7F9', borderRadius: 12, borderWidth: 1, borderColor: '#E5E5EA', paddingHorizontal: 12, paddingVertical: 12 }}
                                            >
                                                <Ionicons name="calendar-outline" size={20} color="#999" />
                                                <Text style={{ flex: 1, marginLeft: 8, fontSize: 16, color: targetDate ? '#333' : '#999' }}>
                                                    {targetDate ? `截止至: ${targetDate}` : '选择截止日期'}
                                                </Text>
                                                {targetDate && <Text style={{ fontSize: 12, color: COLORS.accent, marginRight: 4 }}>(共 {Math.ceil((new Date(targetDate) - new Date()) / (1000 * 60 * 60 * 24))} 天)</Text>}
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {/* Link to Goal (Vision) */}
                                    <View style={{ marginBottom: 15 }}>
                                        <TouchableOpacity
                                            onPress={() => setIsParentContextPickerVisible(true)}
                                            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F7F9', borderRadius: 12, borderWidth: 1, borderColor: '#E5E5EA', paddingHorizontal: 12, paddingVertical: 12 }}
                                        >
                                            <Ionicons name="star-outline" size={20} color="#999" />
                                            <Text style={{ flex: 1, marginLeft: 8, fontSize: 16, color: parentPlanId ? '#333' : '#999' }}>
                                                {parentPlanId
                                                    ? (plans.find(p => p.id === parentPlanId)?.title || '未知目标')
                                                    : '关联长期目标 (Vision)'}
                                            </Text>
                                            {parentPlanId && (
                                                <TouchableOpacity onPress={() => setParentPlanId(null)} style={{ padding: 4 }}>
                                                    <Ionicons name="close-circle" size={18} color="#999" />
                                                </TouchableOpacity>
                                            )}
                                            <Ionicons name="chevron-forward" size={16} color="#CCC" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* 单位模板输入 (用于自定义打卡数值) */}
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                        <TextInput
                                            placeholder="打卡单位 (可选，如 公里/分钟/页)"
                                            style={{
                                                flex: 1,
                                                backgroundColor: '#F9F9F9',
                                                borderRadius: 12,
                                                padding: 10,
                                                fontSize: 14,
                                            }}
                                            value={unitTemplate}
                                            onChangeText={setUnitTemplate}
                                        />
                                    </View>

                                    {/* 频率设置 (Frequency) */}
                                    {planType === 'habit' && (
                                        <View style={{ marginBottom: 16 }}>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#666', marginLeft: 4 }}>任务频率</Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', backgroundColor: '#F2F2F7', borderRadius: 10, padding: 2, marginBottom: 10 }}>
                                                {['daily', 'interval', 'weekly'].map((type) => (
                                                    <TouchableOpacity
                                                        key={type}
                                                        onPress={() => setFreqType(type)}
                                                        style={{
                                                            flex: 1,
                                                            paddingVertical: 6,
                                                            alignItems: 'center',
                                                            backgroundColor: freqType === type ? '#FFF' : 'transparent',
                                                            borderRadius: 8,
                                                            shadowColor: freqType === type ? '#000' : 'transparent',
                                                            shadowOpacity: 0.1,
                                                            shadowRadius: 2,
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 13, fontWeight: freqType === type ? '600' : '400', color: freqType === type ? '#333' : '#999' }}>
                                                            {type === 'daily' ? '每日' : type === 'interval' ? '每隔' : '每周'}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>

                                            {/* Interval Input */}
                                            {freqType === 'interval' && (
                                                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 12, padding: 10 }}>
                                                    <Text style={{ fontSize: 14, color: '#333' }}>每隔</Text>
                                                    <TextInput
                                                        style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600', color: COLORS.accent }}
                                                        placeholder="N"
                                                        keyboardType="numeric"
                                                        value={freqValue}
                                                        onChangeText={setFreqValue}
                                                    />
                                                    <Text style={{ fontSize: 14, color: '#333' }}>天</Text>
                                                </View>
                                            )}

                                            {/* Weekly Selector */}
                                            {freqType === 'weekly' && (
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                                    {['一', '二', '三', '四', '五', '六', '日'].map((day, index) => {
                                                        // 0=Mon, 6=Sun in UI index
                                                        // But JS Date: 0=Sun, 1=Mon...6=Sat.
                                                        // Let's store logic: 1=Mon, ..., 7=Sun (or 0=Sun)
                                                        // Let's us standardized JS Day: 0=Sun, 1=Mon...6=Sat.
                                                        // UI List: Mon(1), Tue(2)...Sat(6), Sun(0)
                                                        const jsDayIndex = (index + 1) % 7; // index0(Mon)->1, index6(Sun)->0
                                                        const isSelected = (freqValue || '').split(',').includes(String(jsDayIndex));

                                                        return (
                                                            <TouchableOpacity
                                                                key={index}
                                                                onPress={() => {
                                                                    let vals = (freqValue || '').split(',').filter(v => v);
                                                                    if (isSelected) {
                                                                        vals = vals.filter(v => v !== String(jsDayIndex));
                                                                    } else {
                                                                        vals.push(String(jsDayIndex));
                                                                    }
                                                                    setFreqValue(vals.join(','));
                                                                }}
                                                                style={{
                                                                    width: 32, height: 32, borderRadius: 16,
                                                                    backgroundColor: isSelected ? COLORS.accent : '#F2F2F7',
                                                                    justifyContent: 'center', alignItems: 'center'
                                                                }}
                                                            >
                                                                <Text style={{ fontSize: 12, color: isSelected ? '#FFF' : '#666', fontWeight: isSelected ? '700' : '400' }}>{day}</Text>
                                                            </TouchableOpacity>
                                                        );
                                                    })}
                                                </View>
                                            )}
                                        </View>
                                    )}

                                    {/* Item Link Selector */}
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 4 }}>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#666', marginLeft: 4 }}>关联物品 (装备)</Text>
                                        <TouchableOpacity onPress={() => setIsItemPickerVisible(true)}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                {linkedItem ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#E1E1E6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
                                                        <Ionicons name="cube-outline" size={14} color="#333" />
                                                        <Text style={{ fontSize: 12, color: '#333', marginLeft: 4 }}>{linkedItem.title}</Text>
                                                        <TouchableOpacity onPress={() => setLinkedItem(null)} style={{ marginLeft: 6 }}>
                                                            <Ionicons name="close-circle" size={14} color="#999" />
                                                        </TouchableOpacity>
                                                    </View>
                                                ) : (
                                                    <Text style={{ fontSize: 12, color: COLORS.accent, fontWeight: '600' }}>选择物品</Text>
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    </View>

                                    {/* Color Type Selector (Soul Palette) */}
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#666', marginLeft: 4 }}>任务属性 (为灵魂调色)</Text>
                                        <TouchableOpacity onPress={() => setIsCustomAttrMode(!isCustomAttrMode)}>
                                            <Text style={{ fontSize: 12, color: COLORS.accent, fontWeight: '600' }}>
                                                {isCustomAttrMode ? '使用预设' : '自定义'}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>

                                    {isCustomAttrMode ? (
                                        <View style={{ backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: customAttrColor, marginRight: 10 }} />
                                                <TextInput
                                                    style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: '#E5E5EA', paddingVertical: 4, fontSize: 14 }}
                                                    placeholder="属性名称 (如: 游戏)"
                                                    value={customAttrTitle}
                                                    onChangeText={setCustomAttrTitle}
                                                />
                                            </View>
                                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                                {CUSTOM_PALETTE_OPTIONS.map(color => (
                                                    <TouchableOpacity
                                                        key={color}
                                                        onPress={() => setCustomAttrColor(color)}
                                                        style={{
                                                            width: 24, height: 24, borderRadius: 12, backgroundColor: color,
                                                            borderWidth: customAttrColor === color ? 2 : 0,
                                                            borderColor: '#333'
                                                        }}
                                                    />
                                                ))}
                                            </View>
                                        </View>
                                    ) : (
                                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                            {Object.entries(SOUL_COLORS).map(([type, { color, label, desc }]) => (
                                                <TouchableOpacity
                                                    key={type}
                                                    onPress={() => setPlanColorType(type)}
                                                    style={{
                                                        backgroundColor: planColorType === type ? `${color}15` : '#F7F7F9',
                                                        borderWidth: 1,
                                                        borderColor: planColorType === type ? color : '#E5E5EA',
                                                        borderRadius: 12,
                                                        paddingVertical: 10,
                                                        paddingHorizontal: 10, // Compact to fit 5 items
                                                        alignItems: 'center',
                                                        flexDirection: 'column', // Stack dot and text
                                                        minWidth: '28%', // 3 per row
                                                        marginBottom: 8
                                                    }}
                                                >
                                                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color, marginBottom: 6 }} />
                                                    <Text style={{ fontSize: 12, color: planColorType === type ? '#333' : '#666', fontWeight: '600' }}>{label}</Text>
                                                    <Text style={{ fontSize: 10, color: '#999' }}>{desc}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    )}
                                </View>
                            )}

                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                                <TouchableOpacity onPress={() => setIsPlanModalVisible(false)} style={{ padding: 10, marginRight: 10 }}>
                                    <Text style={{ color: '#999', fontSize: 16 }}>取消</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => {
                                        if (planTitle.trim()) {
                                            const finalColorType = isCustomAttrMode
                                                ? `custom|${customAttrColor}|${customAttrTitle || '自定义'}`
                                                : planColorType;
                                            const finalUnitTemplate = unitTemplate.trim() || null; // 空字符串转为 null

                                            insertPlan(
                                                planType, planTitle.trim(), '', planStartDate, planEndDate, parentPlanId,
                                                parseInt(targetValue) || 0, finalColorType, finalUnitTemplate,
                                                freqType, freqValue
                                            ).then((newPlan) => {
                                                // Link Item if selected
                                                if (linkedItem && newPlan) {
                                                    createLink(newPlan.id, 'plan', linkedItem.id, 'item'); // 'plan' covers habit/project/goal
                                                }

                                                loadPlans();
                                                setIsPlanModalVisible(false);
                                                setPlanTitle('');
                                                setPlanStartDate('');
                                                setPlanEndDate('');
                                                setParentPlanId(null);
                                                setTargetValue('');
                                                setPlanColorType('vitality'); // Reset
                                                setIsCustomAttrMode(false);
                                                setCustomAttrTitle('');
                                                setLinkedItem(null);
                                                setUnitTemplate(''); // 清空单位模板
                                                setFreqType('daily');
                                                setFreqValue('');
                                            });
                                        }
                                    }}
                                    style={{ backgroundColor: COLORS.accent, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20 }}
                                >
                                    <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '600' }}>创建</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>

                    {/* Calendar Overlay (显示在表单上方) */}
                    {isCalendarVisible && (
                        <TouchableOpacity
                            activeOpacity={1}
                            onPress={() => setIsCalendarVisible(false)}
                            style={{
                                position: 'absolute',
                                top: 0, left: 0, right: 0, bottom: 0,
                                justifyContent: 'center',
                                alignItems: 'center',
                                backgroundColor: 'transparent',
                            }}
                        >
                            <TouchableOpacity activeOpacity={1} onPress={e => e.stopPropagation()}>
                                <View style={{ width: 300, backgroundColor: '#1C1C1E', borderRadius: 16, padding: 16 }}>
                                    {/* 月份导航 */}
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                        <TouchableOpacity onPress={() => {
                                            const newMonth = new Date(calendarMonth);
                                            newMonth.setMonth(newMonth.getMonth() - 1);
                                            setCalendarMonth(newMonth);
                                        }}>
                                            <Ionicons name="chevron-back" size={24} color="#FF6B6B" />
                                        </TouchableOpacity>
                                        <Text style={{ fontSize: 17, fontWeight: '600', color: '#FF6B6B' }}>
                                            {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
                                        </Text>
                                        <TouchableOpacity onPress={() => {
                                            const newMonth = new Date(calendarMonth);
                                            newMonth.setMonth(newMonth.getMonth() + 1);
                                            setCalendarMonth(newMonth);
                                        }}>
                                            <Ionicons name="chevron-forward" size={24} color="#FF6B6B" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* 星期标题 */}
                                    <View style={{ flexDirection: 'row', marginBottom: 6 }}>
                                        {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => (
                                            <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: '#888' }}>{day}</Text>
                                        ))}
                                    </View>

                                    {/* 日期网格 */}
                                    {(() => {
                                        const year = calendarMonth.getFullYear();
                                        const month = calendarMonth.getMonth();
                                        const firstDay = new Date(year, month, 1).getDay();
                                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                                        const today = new Date();
                                        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

                                        const weeks = [];
                                        let days = [];

                                        for (let i = 0; i < firstDay; i++) {
                                            days.push(<View key={`e${i}`} style={{ flex: 1, height: 36 }} />);
                                        }

                                        for (let day = 1; day <= daysInMonth; day++) {
                                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                            const isToday = dateStr === todayStr;
                                            const isSelected = dateStr === (calendarMode === 'start' ? planStartDate : planEndDate);

                                            days.push(
                                                <TouchableOpacity
                                                    key={day}
                                                    onPress={() => {
                                                        if (calendarMode === 'start') {
                                                            setPlanStartDate(dateStr);
                                                        } else {
                                                            setPlanEndDate(dateStr);
                                                        }
                                                        setIsCalendarVisible(false);
                                                    }}
                                                    style={{
                                                        flex: 1,
                                                        height: 36,
                                                        justifyContent: 'center',
                                                        alignItems: 'center',
                                                        backgroundColor: isSelected ? '#FF6B6B' : isToday ? 'rgba(255,107,107,0.15)' : 'transparent',
                                                        borderRadius: 18,
                                                    }}
                                                >
                                                    <Text style={{
                                                        fontSize: 15,
                                                        fontWeight: isToday || isSelected ? 'bold' : 'normal',
                                                        color: isSelected ? '#FFF' : isToday ? '#FF6B6B' : '#FFF',
                                                    }}>
                                                        {day}
                                                    </Text>
                                                </TouchableOpacity>
                                            );

                                            if ((firstDay + day) % 7 === 0 || day === daysInMonth) {
                                                while (days.length < 7) {
                                                    days.push(<View key={`x${days.length}`} style={{ flex: 1, height: 36 }} />);
                                                }
                                                weeks.push(
                                                    <View key={`w${weeks.length}`} style={{ flexDirection: 'row', marginBottom: 2 }}>
                                                        {days}
                                                    </View>
                                                );
                                                days = [];
                                            }
                                        }
                                        return weeks;
                                    })()}
                                </View>
                            </TouchableOpacity>
                        </TouchableOpacity>
                    )}
                </View>
            </Modal >









            {/* Unified Create Habit Modal */}
            <HabitDetailModal
                visible={isHabitCreateModalVisible}
                isCreateMode={true}
                onClose={() => setIsHabitCreateModalVisible(false)}
                onCreate={handleCreateHabitSubmit}
                parentPlan={plans.find(p => p.id === parentPlanId)} // Pass context if any
            />

            {/* Unified Create Habit Modal */}
            <HabitDetailModal
                visible={isHabitCreateModalVisible}
                isCreateMode={true}
                onClose={() => setIsHabitCreateModalVisible(false)}
                onCreate={handleCreateHabitSubmit}
                parentPlan={plans.find(p => p.id === parentPlanId)}
            />

            {/* Plan Detail Modal (Command Center - For Projects) */}
            < PlanDetailModal
                visible={isPlanDetailVisible}
                onClose={() => setIsPlanDetailVisible(false)}
                plan={selectedPlan}
                linkedHabits={
                    plans.filter(p => p.type === 'habit' && p.parent_id === selectedPlan?.id).map(h => ({
                        ...h,
                        streak: calculateStreak(h.id),
                        isCheckedToday: habitLogs[h.id]?.has(getTodayStr())
                    }))
                }
                linkedProjects={plans.filter(p => p.type === 'project' && p.parent_id === selectedPlan?.id)}
                milestones={goalMilestones[selectedPlan?.id] || []}
                onUpdate={async (id, title, content, startDate, endDate) => {
                    await updatePlanDetails(id, title, content, startDate, endDate);
                    loadPlans();
                }}
                onDelete={async (id) => {
                    await deletePlan(id);
                    loadPlans();
                    setIsPlanDetailVisible(false);
                }}
                onAddHabit={(parentId) => {
                    return new Promise((resolve) => {
                        setIsPlanDetailVisible(false); // Close current modal
                        setTimeout(() => {
                            setPlanType('habit');
                            setParentPlanId(parentId);
                            setIsHabitCreateModalVisible(true); // Open Unified Create Modal
                            resolve();
                        }, 300);
                    });
                }}
                onAddProject={(parentId) => {
                    return new Promise((resolve) => {
                        setIsPlanDetailVisible(false);
                        setTimeout(() => {
                            setPlanType('project');
                            setParentPlanId(parentId);
                            setIsPlanModalVisible(true);
                            resolve();
                        }, 300);
                    });
                }}
                onCheckInHabit={(habitId) => {
                    handleCheckIn(habitId);
                }}
                onHabitPress={async (habit) => {
                    setIsPlanDetailVisible(false);
                    // 加载习惯关联的物品
                    const items = await getHabitLinkedItems(habit.id);
                    setSelectedPlanItems(items);
                    setTimeout(() => {
                        setSelectedPlan(habit);
                        setIsHabitDetailVisible(true);
                    }, 300);
                }}
                onAddMilestone={(planId) => {
                    setMilestoneTargetPlanId(planId);
                    setEditMilestoneData(null); // Ensure reset
                    setIsMilestoneModalVisible(true);
                }}
                onEditMilestone={(milestone) => {
                    setMilestoneTargetPlanId(milestone.goal_id); // Assuming goal_id is parent plan id
                    setEditMilestoneData(milestone);
                    setIsMilestoneModalVisible(true);
                }}
                onToggleMilestone={async (milestoneId) => {
                    await toggleGoalMilestone(milestoneId);
                    await loadGoalMilestones(); // Refresh milestones
                    loadPlans();
                }}
                onDeleteMilestone={async (milestoneId) => {
                    await deleteGoalMilestone(milestoneId);
                    await loadGoalMilestones(); // Refresh milestones
                    loadPlans();
                }}
            />

            {/* Vision Detail Modal (Evolved - For Goals) */}
            <VisionDetailModal
                visible={isVisionDetailVisible}
                onClose={() => { setIsVisionDetailVisible(false); loadPlans(); }}
                plan={selectedPlan}
                linkedHabits={
                    plans.filter(p => p.type === 'habit' && p.parent_id === selectedPlan?.id).map(h => ({
                        ...h,
                        streak: calculateStreak(h.id),
                        isCheckedToday: habitLogs[h.id]?.has(getTodayStr())
                    }))
                }
                milestones={goalMilestones[selectedPlan?.id] || []}
                onUpdate={async (id, title, content, startDate, endDate) => {
                    await updatePlanDetails(id, title, content, startDate, endDate);
                    loadPlans();
                }}
                onProjectPress={(project) => {
                    // Close Vision Detail
                    setIsVisionDetailVisible(false);
                    // Open Project Detail (PlanDetailModal)
                    // Wait a bit for smooth transition if needed, or just set strictly
                    setTimeout(() => {
                        setSelectedProject(project);
                    }, 300);
                }}

                onDelete={async (id) => {
                    await deletePlan(id);
                    loadPlans();
                    setIsVisionDetailVisible(false);
                }}
                onAddHabit={(parentId) => {
                    return new Promise((resolve) => {
                        setIsVisionDetailVisible(false); // Close current modal
                        setTimeout(() => {
                            setPlanType('habit');
                            setParentPlanId(parentId);
                            setIsHabitCreateModalVisible(true); // Open Unified Create Modal
                            resolve();
                        }, 300);
                    });
                }}
                onAddMilestone={async (planId, title, targetDate, startDate, endDate) => {
                    await addGoalMilestone(planId, title, targetDate, startDate, endDate);
                    await loadGoalMilestones();
                    loadPlans();
                }}
                onToggleMilestone={async (milestoneId) => {
                    await toggleGoalMilestone(milestoneId);
                    await loadGoalMilestones(); // Refresh milestones
                    loadPlans();
                }}
                onDeleteMilestone={async (milestoneId) => {
                    await deleteGoalMilestone(milestoneId);
                    await loadGoalMilestones(); // Refresh milestones
                    loadPlans();
                }}
            />

            {/* Project Detail Modal (For Standalone Projects) */}
            {/* Project Detail Modal (For Standalone Projects) - Switched to PlanDetailModal for full features */}
            <PlanDetailModal
                visible={!!selectedProject}
                onClose={() => { setSelectedProject(null); loadPlans(); }}
                plan={selectedProject}
                linkedHabits={getProjectHabits(selectedProject?.id, plans)
                    .map(h => ({
                        ...h,
                        streak: calculateStreak(h.id),
                        isCheckedToday: habitLogs[h.id]?.has(getTodayStr()),
                        totalLogs: habitLogs[h.id]?.size || 0
                    }))
                }
                milestones={goalMilestones[selectedProject?.id] || []}
                onUpdate={async (id, title, content, startDate, endDate) => {
                    await updatePlanDetails(id, title, content, startDate, endDate);
                    loadPlans();
                }}
                onDelete={async (id) => {
                    await deletePlan(id);
                    loadPlans();
                    setSelectedProject(null);
                }}
                onAddHabit={(parentId) => {
                    setSelectedProject(null);
                    setTimeout(() => {
                        setPlanType('habit');
                        setParentPlanId(parentId);
                        setIsHabitCreateModalVisible(true);
                    }, 300);
                }}
                onAddMilestone={(planId) => {
                    setMilestoneTargetPlanId(planId);
                    setEditMilestoneData(null);
                    setIsMilestoneModalVisible(true);
                }}
                onEditMilestone={(milestone) => {
                    setMilestoneTargetPlanId(milestone.plan_id);
                    setEditMilestoneData(milestone);
                    setIsMilestoneModalVisible(true);
                }}
                onToggleMilestone={async (milestoneId) => {
                    await toggleGoalMilestone(milestoneId);
                    await loadGoalMilestones();
                    loadPlans();
                }}
                onDeleteMilestone={async (milestoneId) => {
                    await deleteGoalMilestone(milestoneId);
                    await loadGoalMilestones();
                    loadPlans();
                }}
                onCheckInHabit={handleCheckIn}
                onUpgradeHabit={handleUpgradeHabit}
                onHabitPress={async (habit) => {
                    setSelectedProject(null);
                    // 加载习惯关联的物品
                    const items = await getHabitLinkedItems(habit.id);
                    setSelectedPlanItems(items);
                    setTimeout(() => {
                        setSelectedPlan(habit);
                        setIsHabitDetailVisible(true);
                    }, 300);
                }}
            />


            {/* Habit Detail Modal */}
            <HabitDetailModal
                visible={isHabitDetailVisible}
                onClose={() => setIsHabitDetailVisible(false)}
                habit={selectedPlan}
                parentPlan={plans.find(p => p.id === selectedPlan?.parent_id)}
                habitLogs={habitLogs[selectedPlan?.id]}
                linkedItems={selectedPlanItems}
                onCheckIn={handleCheckIn}
                onUpdate={loadPlans}
                onDelete={async (habitId) => {
                    await deletePlan(habitId);
                    loadPlans();
                    setIsHabitDetailVisible(false);
                }}
                onUpdateParent={async (habitId, newParentId) => {
                    await updatePlanParent(habitId, newParentId);
                    // 更新 selectedPlan 以反映新的 parent_id
                    setSelectedPlan(prev => prev ? { ...prev, parent_id: newParentId } : null);
                    loadPlans();
                }}
                onUpdateItems={async (habitId, itemId) => {
                    // 使用新的习惯-物品关联函数
                    await linkHabitToItem(habitId, itemId);
                    // 刷新关联物品列表
                    const items = await getHabitLinkedItems(habitId);
                    setSelectedPlanItems(items);
                }}
            />

            {/* Context Picker for Linking Project to Goal */}
            <ContextPicker
                visible={isParentContextPickerVisible}
                onClose={() => setIsParentContextPickerVisible(false)}
                onSelect={(context) => {
                    if (context.type === 'vision') {
                        setParentPlanId(context.id);
                    }
                }}
                mode="context"
                onlyVisions={true} // Only allow linking to Visions
            />

            {/* Milestone Add/Edit Modal */}
            <MilestoneAddModal
                visible={isMilestoneModalVisible}
                onClose={() => setIsMilestoneModalVisible(false)}
                initialData={editMilestoneData}
                planType={plans.find(p => p.id === milestoneTargetPlanId)?.type === 'project' ? 'project' : 'goal'}
                onSave={async (title, targetDate, startDate, endDate, id) => {
                    if (id) {
                        await updateGoalMilestone(id, title, targetDate, startDate, endDate);
                    } else if (milestoneTargetPlanId) {
                        await addGoalMilestone(milestoneTargetPlanId, title, targetDate, startDate, endDate);
                    }
                    setIsMilestoneModalVisible(false);
                    await loadGoalMilestones();
                    loadPlans();
                }}
            />

            {/* Calendar Modal */}
            <CustomCalendarModal
                visible={isCalendarVisible}
                onClose={() => setIsCalendarVisible(false)}
                onDateSelect={(dateStr) => {
                    if (calendarMode === 'start') setPlanStartDate(dateStr);
                    else if (calendarMode === 'end') setPlanEndDate(dateStr);
                    else if (calendarMode === 'creation') setCreationDate(dateStr);
                    else if (calendarMode === 'target_goal_date') {
                        setTargetDate(dateStr);
                        // Auto calc days
                        const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
                        setTargetValue(diff > 0 ? diff.toString() : '0');
                    }
                    setIsCalendarVisible(false);
                }}
                selectedDate={
                    calendarMode === 'start' ? planStartDate :
                        calendarMode === 'end' ? planEndDate :
                            calendarMode === 'target_goal_date' ? targetDate : creationDate
                }
                title={
                    calendarMode === 'end' ? '选择截止日期' :
                        calendarMode === 'target_goal_date' ? '选择挑战截止日期' : '选择发布日期'
                }
            />

            {/* Thought Detail Modal */}
            {/* Thought Detail Modal */}
            <ThoughtDetailModal
                visible={isThoughtDetailVisible}
                thought={selectedThought}
                initialContent={pendingThoughtContent}
                onClose={() => {
                    setIsThoughtDetailVisible(false);
                    setPendingThoughtContent('');
                    loadThoughts();
                }}
            />
        </SafeAreaView >
    );
}

// TimelineItem component is now in ./components/TimelineItem.js

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: DEFAULT_COLORS.background,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 0,
        paddingBottom: 0,
        backgroundColor: DEFAULT_COLORS.background,
        zIndex: 10,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        marginBottom: 5,
    },
    tabContainer: {
        flexDirection: 'row',
        marginHorizontal: 20, // Added to match HomeScreen
        backgroundColor: DEFAULT_COLORS.inputBg, // Adapted to DEFAULT_COLORS
        borderRadius: 12,
        padding: 4,
    },
    tabBtn: {
        flex: 1,
        justifyContent: 'center', // Added
        paddingVertical: 6,       // 8 -> 6
        alignItems: 'center',
        borderRadius: 10,
    },
    tabBtnActive: {
        backgroundColor: DEFAULT_COLORS.card,
        ...SHADOW,
        shadowOpacity: 0.1,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600', // 500 -> 600
        color: DEFAULT_COLORS.secondaryText,
    },
    tabTextActive: {
        color: DEFAULT_COLORS.primaryText,
        fontWeight: '600',
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: DEFAULT_COLORS.primaryText,
        letterSpacing: 0.5,
    },
    headerSubtitle: {
        fontSize: 14,
        color: DEFAULT_COLORS.secondaryText,
        marginTop: 4,
        fontWeight: '500',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 150,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 100,
        opacity: 0.6,
    },
    emptyText: {
        marginTop: 10,
        fontSize: 16,
        color: DEFAULT_COLORS.secondaryText,
    },

    // Timeline Structure
    timelineItem: {
        flexDirection: 'row',
        marginBottom: 25,
    },
    timelineLeft: {
        width: 50,
        alignItems: 'center',
        marginRight: 10,  // Reduced from 15
    },
    dateBubble: {
        width: 46,
        height: 54,
        borderRadius: 12,
        backgroundColor: DEFAULT_COLORS.card,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: DEFAULT_COLORS.line,
        marginBottom: 8,
    },
    dateDay: {
        fontSize: 20,
        fontWeight: '800',
        color: DEFAULT_COLORS.primaryText,
    },
    dateMonth: {
        fontSize: 11,
        fontWeight: '600',
        color: DEFAULT_COLORS.secondaryText,
        marginTop: -2,
    },
    line: {
        width: 2,
        flex: 1,
        backgroundColor: DEFAULT_COLORS.line,
        borderRadius: 1,
    },

    // Card
    cardContainer: {
        flex: 1,
    },
    card: {
        backgroundColor: DEFAULT_COLORS.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 10, // Spacing between cards
        ...SHADOW,
        shadowOpacity: 0.05, // Softer shadow for cards
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    moreBtn: {
        padding: 4,
        marginRight: -4, // Touch alignment
    },
    diaryText: {
        fontSize: 15,
        color: DEFAULT_COLORS.primaryText,
        lineHeight: 22,
        fontWeight: '400',
    },
    mentionLink: {
        color: DEFAULT_COLORS.accent,
        fontWeight: '500',
        fontSize: 16,
        lineHeight: 24,
    },
    timestamp: {
        fontSize: 11,
        color: '#C7C7CC', // Very light grey for non-intrusive timestamp
        marginTop: 8,
        alignSelf: 'flex-end',
        fontWeight: '500',
    },

    // Diary Images
    diaryImagesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 10,
    },
    diaryImage: {
        width: 70,
        height: 70,
        borderRadius: 8,
        marginRight: 8,
        marginBottom: 8,
        backgroundColor: '#F2F2F7',
    },

    // Mention Thumbnails
    mentionImages: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 8,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F9F9F9',
    },
    mentionThumbContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 8,
        marginBottom: 5,
        backgroundColor: '#F5F7FA', // Matches background
        borderRadius: 20,
        paddingRight: 10,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: '#EFEFEF',
    },
    miniThumb: {
        width: 24, // Smaller thumbnails
        height: 24,
        borderRadius: 12,
        marginBottom: 2,
        borderWidth: 1,
        borderColor: '#FFF',
    },
    miniThumbText: {
        fontSize: 10, // Tiny label
        color: DEFAULT_COLORS.secondaryText,
        marginLeft: 6,
        fontWeight: '500',
        maxWidth: 60,
    },

    // Input Area
    inputWrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255,255,255,0.95)', // Glassy-ish
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
        paddingBottom: 0,
    },
    imagePreviewContainer: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
    },
    previewImageWrapper: {
        marginRight: 12,
    },
    previewImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
    },
    removeImageBtn: {
        position: 'absolute',
        top: -6,
        right: -6,
        backgroundColor: DEFAULT_COLORS.delete,
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
    },

    inputContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 10,
        alignItems: 'flex-end', // Align bottom for multiline growth
        marginBottom: 10, // Safe buffer
    },
    imageBtn: {
        padding: 8,
        marginBottom: 2, // Align with input text
    },
    cancelEditBtn: {
        padding: 8,
        marginBottom: 2,
    },
    input: {
        flex: 1,
        backgroundColor: DEFAULT_COLORS.inputBg,
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
        fontSize: 16,
        maxHeight: 120,
        marginHorizontal: 8,
        color: DEFAULT_COLORS.primaryText,
    },
    inputEditing: {
        backgroundColor: '#FFF8E1', // Subtle yellow tint for edit mode
        borderWidth: 1,
        borderColor: DEFAULT_COLORS.edit,
    },
    sendBtn: {
        backgroundColor: DEFAULT_COLORS.accent,
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtnDisabled: {
        backgroundColor: '#D1D1D6',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)', // Darker dim for premium feel
        backgroundColor: 'rgba(0,0,0,0.4)', // Darker dim for premium feel
        justifyContent: 'flex-end',
    },

    // Thought Card Styles
    thoughtCard: {
        backgroundColor: DEFAULT_COLORS.card,
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
        ...SHADOW,
    },
    thoughtHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    thoughtTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: DEFAULT_COLORS.primaryText,
        marginBottom: 4,
        flex: 1,
    },
    thoughtDate: {
        fontSize: 12,
        color: DEFAULT_COLORS.secondaryText,
    },
    thoughtPreview: {
        fontSize: 14,
        color: DEFAULT_COLORS.primaryText,
        lineHeight: 20,
        marginBottom: 12,
    },
    thoughtPreviewPlaceholder: {
        fontSize: 14,
        color: DEFAULT_COLORS.secondaryText,
        fontStyle: 'italic',
        marginBottom: 12,
    },
    thoughtFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '600',
    },

    // --- Diary Add Modal Styles ---
    modalInputContainer: {
        height: '90%', // High sheet
        backgroundColor: DEFAULT_COLORS.card,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 40, // Safe area
        overflow: 'hidden', // Clip corners
        ...SHADOW,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between', // Spread Cancel/Send
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 10,
        backgroundColor: DEFAULT_COLORS.card, // Header bg
        zIndex: 10,
    },
    modalCancelText: {
        fontSize: 16,
        color: DEFAULT_COLORS.secondaryText,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: DEFAULT_COLORS.primaryText,
    },
    modalSendText: {
        fontSize: 16,
        fontWeight: '600',
        color: DEFAULT_COLORS.accent, // Active color
    },
    modalInput: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 5, // Tighten gap with title
        paddingBottom: 20,
        fontSize: 17, // Standard readable size
        color: DEFAULT_COLORS.primaryText,
        textAlignVertical: 'top',
        lineHeight: 26, // Good line height for writing
    },
    modalImagePreview: {
        maxHeight: 100,
        paddingHorizontal: 16,
        marginBottom: 10,
    },
    modalToolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        marginBottom: 8,
    },
    modalToolBtn: {
        padding: 8,
        marginRight: 10,
    },

    // Keep existing modal styles just in case for Mention modal
    modalContainer: {
        width: '100%',
        height: '80%', // Taller modal
        backgroundColor: '#FFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
    },
    modalHeader: {
        paddingVertical: 18,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: DEFAULT_COLORS.primaryText,
    },
    modalCloseText: {
        color: DEFAULT_COLORS.secondaryText,
        fontSize: 16,
    },
    modalConfirmText: {
        color: DEFAULT_COLORS.accent,
        fontWeight: '600',
        fontSize: 16,
    },
    modalContent: {
        flex: 1,
        backgroundColor: DEFAULT_COLORS.background,
    },

    // Plan Styles
    planSection: {
        backgroundColor: '#FFF',
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        padding: 16,
        ...SHADOW,
    },
    planSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        borderBottomWidth: 0, // Remove divider for cleaner look
        paddingBottom: 0, // Reduce padding
    },
    planSectionTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginLeft: 8,
    },
    planItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F9F9F9',
    },
    planStatusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 10,
    },
    planItemTitle: {
        fontSize: 15,
        color: '#333',
        flex: 1,
    },
    emptyTextSmall: {
        color: '#999',
        fontSize: 13,
        fontStyle: 'italic',
        textAlign: 'center',
        marginTop: 8,
    },

    // Tree/List Items
    categoryHeader: {
        paddingVertical: 14,
        paddingHorizontal: 20,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10, // Separation for root categories
    },
    categoryTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: DEFAULT_COLORS.primaryText,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F9F9F9',
        backgroundColor: '#FFF'
    },
    itemRowSelected: {
        backgroundColor: DEFAULT_COLORS.accentBg,
    },
    itemCheck: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 1.5,
        borderColor: '#C7C7CC',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemCheckSelected: {
        backgroundColor: DEFAULT_COLORS.accent,
        borderColor: DEFAULT_COLORS.accent,
        borderWidth: 0,
    },
    itemThumb: {
        width: 36,
        height: 36,
        borderRadius: 6,
        marginRight: 12,
        backgroundColor: '#F2F2F7',
    },
    subCategoryTitle: {
        fontSize: 15,
        color: DEFAULT_COLORS.primaryText,
        fontWeight: '500',
    },

    // Image Viewer Modal Styles
    imageViewOverlay: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageViewCloseBtn: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 10,
        padding: 10,
    },
    createfullScreenImage: {
        width: width,
        height: height,
    },
});
