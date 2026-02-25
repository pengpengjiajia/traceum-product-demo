import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Image, FlatList, TextInput, KeyboardAvoidingView, Platform, ScrollView, Modal, Alert, Dimensions, PanResponder, Animated, Keyboard, InteractionManager, RefreshControl, ActionSheetIOS } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable, ScrollView as GHScrollView, RectButton } from 'react-native-gesture-handler';
import PagerView from 'react-native-pager-view';

import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import {
    getDiaries, insertDiary, updateDiary, deleteDiary,
    getThoughts, insertThought, updateThought, deleteThought, getThought,
    getNodes, getLinks, getOrCreateNode, createLink, deleteLink, deleteNode, getGraphData, getAllLinksFromSource,
    getItem, searchItems, searchNodes, getStageById,
    getAllPlans, getCategoriesWithItems, getAllNodes,
    getPlans, insertPlan, deletePlan, updatePlanStatus, updatePlanContent, updatePlanDetails, getPlanById,
    checkInHabit, removeHabitLog, getAllHabitLogs,
    addGoalMilestone, toggleGoalMilestone, deleteGoalMilestone, updateGoalMilestone, getAllGoalMilestones,
    addItemLog, getEntityLinks, updatePlanParent, updatePlanStartDate, addProject,
    linkHabitToItem, getHabitLinkedItems, getBacklinks,
    syncMentionLinks,
    createThoughtPile, updateThoughtsParent, toggleThoughtPin,
} from '../database';
import CalendarHeatmap from './components/CalendarHeatmap';
import ActionDetailModal from './components/ActionDetailModal';
import MoveThoughtModal from './components/MoveThoughtModal';
import VisionDetailModal from './components/VisionDetailModal';
import PlanDetailModal from './components/PlanDetailModal';
import ProjectDetailModal from './components/ProjectDetailModal';
import DiaryItem from './components/DiaryItem';
import TaskItem from './components/TaskItem';
import CustomCalendarModal from './components/CustomCalendarModal';
import MilestoneAddModal from './components/MilestoneAddModal';
import ContextPicker from './components/ContextPicker';

import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS, getSoulAttribute } from './constants';
import GraphView from './components/GraphView'; // Renamed locally if needed or keep GraphView
import { useTheme } from '../context/ThemeContext';
// New Module Imports
import { useScheduleData } from '../src/modules/Schedule/hooks/useScheduleData';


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

const PushPin = ({ color = '#E53935' }) => (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '25deg' }], marginTop: -4, marginRight: -4 }}>
        {/* Needle */}
        <View style={{
            position: 'absolute',
            bottom: 3,
            left: 11,
            width: 2,
            height: 10,
            backgroundColor: '#90A4AE',
            borderBottomLeftRadius: 1,
            borderBottomRightRadius: 1,
        }} />
        {/* Needle tip hole (dark spot) */}
        <View style={{
            position: 'absolute',
            bottom: 2,
            left: 10.5,
            width: 3,
            height: 1.5,
            borderRadius: 1.5,
            backgroundColor: 'rgba(0,0,0,0.3)',
        }} />
        {/* Pin Head */}
        <View style={{
            position: 'absolute',
            top: 3,
            left: 7,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: color,
            borderWidth: 1,
            borderColor: 'rgba(0,0,0,0.1)',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.2,
            shadowRadius: 1,
            elevation: 2,
        }} />
    </View>
);

export default function ThoughtsScreen({ navigation, route }) {
    const { theme } = useTheme();
    const COLORS = theme.colors;


    const [diaries, setDiaries] = useState([]);
    const [thoughts, setThoughts] = useState([]); // Stores 'nodes'
    const [modalBacklinks, setModalBacklinks] = useState([]);
    const [isMoveModalVisible, setMoveModalVisible] = useState(false);
    const [isBatchMenuVisible, setBatchMenuVisible] = useState(false);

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
    const [selectedThought, setSelectedThought] = useState(null);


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
                scheduleData?.onRefresh?.()
            ]);
        } catch (e) {
            console.error("Refresh failed", e);
        } finally {
            setRefreshing(false);
        }
    }, [loadDiaries, loadThoughts, scheduleData?.onRefresh, loadCategoryTree]);
    const currentLinkedNodes = useRef(new Set()); // Link tracking

    // Edit Mode State
    const [editingDiaryId, setEditingDiaryId] = useState(null);
    const [editingItemType, setEditingItemType] = useState('diary'); // 'diary' | 'thought'
    const [expandedCardId, setExpandedCardId] = useState(null); // For dropdown menu

    // Active Link State for Editor
    const [activeLinkTitle, setActiveLinkTitle] = useState(null);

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
    const [selectedPlanItems, setSelectedPlanItems] = useState([]); // 关联的实体
    // Milestone Add Modal State
    const [isMilestoneModalVisible, setIsMilestoneModalVisible] = useState(false);
    const [milestoneTargetPlanId, setMilestoneTargetPlanId] = useState(null);
    const [editMilestoneData, setEditMilestoneData] = useState(null);

    const [planContent, setPlanContent] = useState('');
    // Timeline Zoom State
    const [dayWidth, setDayWidth] = useState(50); // pixels per day, adjustable for zoom

    // Schedule Data Hook
    const scheduleData = useScheduleData();
    const { plans, habitLogs, goalMilestones, loadPlans, loadHabitLogs, loadGoalMilestones } = scheduleData; // Destructure for usages in Modals/Effects if needed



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
    }, [habitLogs, plans]);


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
    }, [navigation, loadDiaries, loadThoughts, loadPlans, loadHabitLogs, loadGoalMilestones]);

    // 当行动详情模态框打开时，加载该行动关联的实体
    useEffect(() => {
        if (isHabitDetailVisible && selectedPlan) {
            const loadLinkedItems = async () => {
                try {
                    const items = await getEntityLinks(selectedPlan.id);
                    setSelectedPlanItems(items);
                } catch (error) {
                    console.error('加载关联实体失败:', error);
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
    // Unified Load Function
    const loadThoughts = useCallback(async () => {
        const pile = route.params?.pile;
        const parentId = pile ? pile.id : null; // If pile exists, use its ID. If not, use NULL (Root).

        // Now fetching 'nodes' (Concepts) filtered by parent
        const data = await getAllNodes(parentId);
        setThoughts(data);

        // Also fetch graph data (Note: Graph might need filtering too, but keeping global for now or pass parentId if supported)
        const gData = await getGraphData();
        setGraphData(gData);
    }, [route.params?.pile]); // Depend on pile params

    // Unified Habit Creator Launcher
    const handleOpenHabitCreator = (parentId = null) => {
        // Close all potentially open detail modals first
        setIsVisionDetailVisible(false);
        setIsPlanDetailVisible(false);
        setSelectedProject(null);
        setIsHabitDetailVisible(false);

        // Brief delay to allow Modals to close cleanly
        setTimeout(() => {
            setParentPlanId(parentId);
            setPlanType('habit');
            setIsHabitCreateModalVisible(true);
        }, 300);
    };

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

    const handleCreateHabitSubmit = async (title, parentId, startDate, endDate, content, colorType, unitTemplate, freqType, freqValue, linkedItems) => {
        const newPlan = await insertPlan(
            'habit', title, content || '', startDate, endDate, parentId,
            0, colorType, unitTemplate, // targetValue removed (0)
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
                // Simplify log content: "跑步 5公里" instead of "通过行动打卡使用..."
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

    // --- Grouping / Piles ---
    const handleCreatePile = () => {
        Alert.prompt(
            "新建想法堆",
            "请输入想法堆名称",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "创建",
                    onPress: async (text) => {
                        if (!text || !text.trim()) return;
                        const validName = text.trim();
                        // 1. Create Pile
                        const pileId = await createThoughtPile(validName);
                        // 2. Move Selected Thoughts to Pile
                        const idsToMove = Array.from(selectedThoughtIds);
                        await updateThoughtsParent(idsToMove, pileId);

                        // 3. Reset UI
                        setIsSelectionMode(false);
                        setSelectedThoughtIds(new Set());
                        loadThoughts();

                        Alert.alert("已创建", `成功归档 ${idsToMove.length} 个想法到 "${validName}"`);
                    }
                }
            ],
            "plain-text"
        );
    };

    const handleAddThought = () => {
        // Use the unified BioDetail screen for creating new thoughts
        navigation.navigate('BioDetail', {
            bioItem: null, // New item
            onSave: async (newItem) => {
                // 使用 handleSaveFromDetail 统一处理保存逻辑
                // 传入 null ID 触发创建逻辑
                await handleSaveFromDetail({ ...newItem, id: null });
            },
            onDelete: null // New item cannot be deleted immediately
        });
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

    const handleSaveFromDetail = async (newItem) => {
        try {
            const dateStr = newItem.date || new Date().toISOString().split('T')[0];
            let thoughtId = newItem.id;
            const existing = await getThought(newItem.id);

            // 1. 保存（插入或更新）
            if (existing) {
                await updateThought(newItem.id, newItem.title, newItem.content, dateStr, newItem.images);
            } else {
                thoughtId = await insertThought(newItem.title || '无题', newItem.content, dateStr, newItem.images);
            }

            // 2. 同步 @提及 → 关系图谱链接（使用通用函数）
            await syncMentionLinks(thoughtId, 'thought', newItem.content || '');

            loadThoughts();
        } catch (e) {
            console.error("Save thought failed", e);
            Alert.alert("保存失败");
        }
    };

    const handleDeleteFromDetail = async (id) => {
        try {
            await deleteNode(id);
            loadThoughts();
        } catch (e) {
            console.error("Delete thought failed", e);
        }
    };

    const startEditing = async (diary) => {
        // Navigate to BioDetail (Unified Editor)
        navigation.navigate('BioDetail', {
            bioItem: diary, // Pass existing thought or empty object
            onSave: handleSaveFromDetail,
            onDelete: handleDeleteFromDetail,
        });
    };

    const cancelEditing = () => {
        // Legacy cleanup, can be empty or removed if no longer called
        setIsAddModalVisible(false);
        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setEditingDiaryId(null);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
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

    const handleBatchDelete = () => {
        Alert.alert('确认删除', `将删除选中的 ${selectedThoughtIds.size} 项，无法恢复`, [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: async () => {
                    for (const id of Array.from(selectedThoughtIds)) {
                        const item = thoughts.find(t => t.id === id);
                        if (item) {
                            if (item.type === 'diary') {
                                await deleteDiary(id);
                            } else {
                                await deleteThought(id);
                            }
                        }
                    }
                    setIsSelectionMode(false);
                    setSelectedThoughtIds(new Set());
                    loadThoughts();
                }
            }
        ]);
    };

    const handleBatchPin = async (isPinned) => {
        try {
            const idsToPin = [];
            let hasDiary = false;
            for (const id of Array.from(selectedThoughtIds)) {
                const item = thoughts.find(t => t.id === id);
                if (item && item.type === 'diary') {
                    hasDiary = true;
                } else {
                    idsToPin.push(id);
                }
            }

            if (idsToPin.length > 0) {
                await toggleThoughtPin(idsToPin, isPinned);
            }

            setIsSelectionMode(false);
            setSelectedThoughtIds(new Set());
            setBatchMenuVisible(false);
            loadThoughts();

            if (hasDiary) {
                Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
            }
        } catch (e) {
            console.error("Pin failed:", e);
            Alert.alert("操作失败", "出了点小问题，再试一次？");
        }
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
                // setPendingThoughtContent(inputText); // Carry over the content - REMOVED
                // setIsThoughtDetailVisible(true); // REMOVED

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
        // Initialize with manually selected nodes from Autocomplete
        const mentionsToLink = new Map();

        // FIX: Do NOT pre-fill from currentLinkedNodes history.
        // We solely rely on scanning the inputText (below) to determine what remains.
        // This ensures deleted @tags are removed from the link list.
        /*
        currentLinkedNodes.current.forEach(str => {
            const [id, type] = str.split(':');
            mentionsToLink.set(id, { id, type });
        });
        */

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
                    // 3. Check for Plans (Goals/Projects/Actions)
                    // We need to fetch Plans or use a cached list if available.
                    // Assuming 'plans' state is available in MemoryScreen or we fetch logic.
                    // Let's implement a quick fetch for safety or use `plans` if in scope.
                    // `plans` is imported from database? No, it's state in MemoryScreen (line 39)?

                    // Direct DB search for robust matching
                    const matchedPlan = await (async () => {
                        // Simple scan of cached plans if available, or fetch
                        const allPlans = await getAllPlans(); // Need to ensure this is imported
                        return allPlans.find(p => p.title.toLowerCase() === title.toLowerCase());
                    })();

                    if (matchedPlan) {
                        console.log(`[Debug] Matched Plan (${matchedPlan.type}): "${matchedPlan.title}"`);
                        mentionsToLink.set(matchedPlan.id, { id: matchedPlan.id, type: 'plan' }); // Generic 'plan' or specific
                        feedbackThoughts.push(`${matchedPlan.title} (${matchedPlan.type})`);
                    } else {
                        console.log(`[Debug] No Item/Plan matched for "${title}", checking Thought Node.`);
                        // 4. Default to Thought Node
                        const node = await getOrCreateNode(title, 'thought'); // CORRECT: default to 'thought'
                        if (node) {
                            finalMentionIds.add(node.id);
                            mentionsToLink.set(node.id, { id: node.id, type: 'thought' });
                            feedbackThoughts.push(title);
                        }
                    }
                }
            }
        }

        // 4. Ensure all Item links (from Manual Selection or Graph Links) are included in Diary Mentions
        // FILTER: Only keep mentions that are ACTUALLY in the text (Sync Delete)
        const finalMentionsToLink = new Map();

        // Helper to check if title exists in text
        const textHasTitle = (t) => {
            // Simple check: @Title or just Title?
            // Usually search for @Title.
            // Should match logic in regex loop above.
            return inputText.includes(`@${t}`);
        };

        // First, add matches found in text loop above (most accurate)
        for (const [id, linkData] of mentionsToLink.entries()) {
            // We need to know the TITLE to verify presence if it came from currentLinkedNodes
            // But currentLinkedNodes only stores id:type.
            // However, the loop ABOVE (lines 827-862) repopulates mentionsToLink based on text matches.

            // The problem is lines 818-821 pre-filled mentionsToLink from currentLinkedNodes (history).
            // We should ONLY keep them if they are re-confirmed by the text scan, OR if we can verify their title is in text.

            // Text Scan (827-862) adds found items to mentionsToLink.
            // BUT it relies on searchItems(title).

            // STRATEGY:
            // 1. CLEAR mentionsToLink at start.
            // 2. Use currentLinkedNodes ONLY as a hint/cache for checking types, not as source of truth.
            // 3. Actually, the text loop (lines 827) is the source of truth for "What is currently mentioned".

            // Pivot: Let's refactor lines 816-821.
        }

        // RE-IMPLEMENTATION OF START OF FUNCTION (Conceptually):
        // Don't init mentionsToLink from history blindly.
        // Iterate text matches.
        // For each match (title), check if we have a known ID in currentLinkedNodes (reverse lookup?) or search DB.

        // Since I can't easily change the whole function structure in one go without big risk,
        // I will add a filter here.

        // But I don't have titles for the IDs in mentionsToLink if they came from 818.
        // Wait, currentLinkedNodes is strict ID.

        // Let's rely on the text loop (matches).
        // If I deleted the pre-fill, mentions would be rebuilt from text.
        // This solves "Zombie Links".
        // Risk: Fuzzy match might be wrong if title is ambiguous.
        // But `searchItems` + `exact match` (lines 841) is robust.

        // Let's TRY commenting out the pre-fill.
        // This forces the system to re-parse text and find matches, ensuring WYSIWYG.

        /*
        currentLinkedNodes.current.forEach(str => {
             const [id, type] = str.split(':');
             mentionsToLink.set(id, { id, type });
        });
        */

        // Wait, if I created a NEW Node "Graph" (ID: 123), and text is "@Graph".
        // Loop runs, searches "Graph". Finds Node 123? Yes, searchNodes/getOrCreateNode handles it.

        // So relying on text scan is safer for sync.

        // Let's clear the mentionsToLink source.
        mentionsToLink.clear();

        // But wait, the loop (827) populates it?
        // Yes. `if (bestMatchItem) mentionsToLink.set(...)`

        // So I just need to remove the initial population from 818-821.

        // However, `mentionsToLink` variable is declared as `const` at 816.
        // I can't redeclare or clear if it's not let? It is `const map`. `clear()` is fine.

        // I will replace the block 865-871 to instead finalize the ids.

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
                feedbackItems.length ? `📦 关联实体: ${feedbackItems.join(', ')}` : ''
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

        // UNIFIED THOUGHT SUBMISSION (No Diaries, just Thoughts with Time)

        const dateStr = creationDate || new Date().toISOString().split('T')[0];

        if (editingDiaryId) {
            // UPDATE Existing Thought
            console.log(`[Logic] Updating Thought: ${editingDiaryId}`);
            await updateThought(editingDiaryId, diaryTitle, inputText, dateStr, selectedImages);

            // Optimistic Update
            setThoughts(prev => prev.map(t =>
                t.id === editingDiaryId
                    ? { ...t, title: diaryTitle, content: inputText, date: dateStr, images: JSON.stringify(selectedImages), updated_at: Date.now() }
                    : t
            ));
            setEditingDiaryId(null);
        } else {
            // CREATE New Thought
            console.log("Creating New Thought/Moment:", diaryTitle);
            // insertThought(title, content, date, images, status, type, parentId)
            const parentId = route.params?.pile ? route.params.pile.id : null;
            const newThought = await insertThought(diaryTitle || '无题', inputText, dateStr, selectedImages, 'seed', 'thought', parentId);

            // Create Links
            for (const target of mentionsToLink.values()) {
                await createLink(newThought.id, 'thought', target.id, target.type);
            }

            // Optimistic Update
            setThoughts(prev => [{
                id: newThought.id,
                title: newThought.title,
                content: newThought.content,
                date: newThought.date,
                images: JSON.stringify(newThought.images),
                created_at: Date.now(),
                updated_at: Date.now(),
                type: 'thought'
            }, ...prev]);
        }

        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
        setIsAddModalVisible(false);

        // Background Refresh
        loadThoughts();
    };

    const handleMentionClick = async (itemTitle, potentialMentions = []) => {
        // Priority 1: Check Item (Physical)
        const searchRes = await searchItems(itemTitle);
        const exactItem = searchRes.find(i => i.title === itemTitle);

        if (exactItem) {
            // It is an item -> Go to Item Detail
            const fullItem = await getItem(exactItem.id);
            if (fullItem) {
                if (isAddModalVisible) setIsAddModalVisible(false);
                setTimeout(() => navigation.navigate('AddItem', { item: fullItem }), 300);
                return;
            }
        }

        // Priority 2: Check Diary with this Title
        // Note: thoughts might contain it too, but we treat it as diary as per user request
        const exactDiary = diaries.find(d => d.title === itemTitle);
        if (exactDiary) {
            // It is a Diary -> Open Diary Modal (View/Edit)
            if (isAddModalVisible) setIsAddModalVisible(false);
            setTimeout(() => {
                startEditing(exactDiary);
            }, 300);
            return;
        }

        // Priority 3: Check Thought (Legacy)
        const exactThought = thoughts.find(t => t.title === itemTitle);
        if (exactThought) {
            // Treat as Diary (since user said "Node is a Diary")
            if (isAddModalVisible) setIsAddModalVisible(false);
            setTimeout(() => {
                // We reuse startEditing but map thought fields
                startEditing({
                    id: exactThought.id,
                    title: exactThought.title,
                    content: exactThought.content,
                    images: [],
                    type: 'thought', // Track origin
                    updated_at: exactThought.updated_at
                });
            }, 300);
            return;
        }

        // Priority 4: Create Prompt?
        Alert.alert(
            '没有找到',
            `是否创建名为"${itemTitle}"的日记?`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '创建', onPress: () => {
                        if (isAddModalVisible) setIsAddModalVisible(false);
                        setTimeout(() => {
                            setDiaryTitle(itemTitle);
                            setInputText('');
                            setSelectedImages([]);
                            setEditingDiaryId(null);
                            setModalBacklinks([]); // New, no backlinks
                            setIsAddModalVisible(true);
                        }, 300);
                    }
                }
            ]
        );
    };



    // --- Navigation Handler ---
    const handleOpenPlanDetail = (plan, type) => {
        const targetType = type || (plan ? plan.type : null);
        console.log('[Navigation] Triggered:', targetType, plan?.title);

        // DEBUG: Temporary Alert to confirm touch works
        // Alert.alert('Debug', `Opening ${targetType}: ${plan?.title}`);

        if (targetType === 'goal') {
            if (plan) {
                setSelectedPlan(plan);
                setIsVisionDetailVisible(true);
            } else {
                handleAddVision();
            }
        } else if (targetType === 'project') {
            if (plan) {
                setSelectedProject(plan);
            } else {
                handleAddStandaloneProject();
            }
        } else if (targetType === 'habit') {
            setSelectedPlan(plan);
            setIsHabitDetailVisible(true);
        } else if (targetType === 'stage') {
            // 阶段 -> 找到父级目标 -> 打开目标详情
            const stage = plan; // In this context plan is stage node
            if (stage && stage.parent_id) {
                // We need to fetch the goal. Since we are in MemoryScreen, we might need to find it from 'plans'
                const goal = plans.find(p => p.id === stage.parent_id);
                if (goal) {
                    setSelectedPlan(goal);
                    setIsVisionDetailVisible(true);
                } else {
                    getPlanById(stage.parent_id).then(g => {
                        if (g) {
                            setSelectedPlan(g);
                            setIsVisionDetailVisible(true);
                        }
                    });
                }
            }
        } else {
            setSelectedPlan(plan);
            setIsPlanDetailVisible(true);
        }
    };


    const handleOpenStageDetail = (stage) => {
        // Close modals
        setIsVisionDetailVisible(false);

        // Map Stage to "Unified Thought" format
        const stageAsBioItem = {
            id: stage.id,
            title: stage.title,
            content: stage.description,
            date: stage.start_date || new Date().toISOString().split('T')[0],
            images: [], // Can be populated if stage has images in future
            type: 'stage'
        };

        // Try to parse images if they exist in stage object (after DB update)
        if (stage.images) {
            try {
                stageAsBioItem.images = typeof stage.images === 'string' ? JSON.parse(stage.images) : stage.images;
            } catch (e) { stageAsBioItem.images = []; }
        }

        navigation.navigate('BioDetail', {
            bioItem: stageAsBioItem,
            onSave: async (updatedItem) => {
                // Determine end date (keep existing if possible, or null)
                // Note: BioDetail doesn't edit EndDate, so we preserve stage.end_date
                await updateStage(
                    stage.id,
                    updatedItem.title,
                    updatedItem.content,
                    updatedItem.date,
                    stage.end_date, // Preserve end date
                    updatedItem.images || []
                );
                // 同步 @提及 → 关系图谱链接
                await syncMentionLinks(stage.id, 'stage', updatedItem.content || '');
                loadPlans(); // Refresh data on return
            },
            onDelete: async (id) => {
                // Stage deletion logic if needed, or disable deleting from here
                Alert.alert('提示', '请在长期目标详情页删除阶段');
            }
        });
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

    // Optimized Render Item
    const renderDiaryItem = useCallback(({ item, index }) => {
        return (
            <DiaryItem
                item={item}
                index={index}
                prevItem={diaries[index - 1]}
                onEdit={startEditing}
                onAction={handleAction}
                onMentionClick={handleMentionClick}
                onImagePress={setViewingImageUri}
                expandedCardId={expandedCardId}
                onExpand={(id) => setExpandedCardId(item.id)}
                onCollapse={() => setExpandedCardId(null)}
                onDelete={confirmDelete}
                COLORS={COLORS}
                SHADOW={SHADOW}
            />
        );
    }, [diaries, expandedCardId, COLORS, SHADOW]);

    const renderThoughtOrPile = (item) => {
        // --- 1. PILE RENDERING (Refined - Dynamic Messy Stack) ---
        if (item.type === 'pile') {
            const count = item.child_count || 0;
            // Calculate number of visual layers (0=no extra, 1-3=extra layers)
            // Cap at 3 extra layers to avoid visual clutter, but enough to look "messy"
            const layerCount = Math.min(Math.max(count, 0), 3);

            // Deterministic seeds
            const seed = (item.id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

            return (
                <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.9}
                    style={{
                        marginBottom: 16,
                        marginTop: 8,
                        marginLeft: 6,
                        marginRight: 6,
                    }}
                    onPress={() => {
                        if (isSelectionMode) {
                            const newSet = new Set(selectedThoughtIds);
                            if (newSet.has(item.id)) newSet.delete(item.id);
                            else newSet.add(item.id);
                            setSelectedThoughtIds(newSet);
                            return;
                        }
                        navigation.push('ThoughtPile', { pile: item });
                    }}
                    onLongPress={() => {
                        if (isSelectionMode) return;
                        setIsSelectionMode(true);
                        const newSet = new Set();
                        newSet.add(item.id);
                        setSelectedThoughtIds(newSet);
                    }}
                >
                    {/* Dynamic Background Stack Layers */}
                    {layerCount > 0 && Array.from({ length: layerCount }).map((_, index) => {
                        // Random rotation: -5 to +5 deg
                        // Use index+1 to ensure different from main card (0 deg)
                        const i = index + 1;
                        const rotate = ((seed + i * 13) % 11 - 5) + 'deg';
                        const translateX = ((seed + i * 7) % 5 - 2);
                        const translateY = ((seed + i * 11) % 5 - 2);

                        return (
                            <View
                                key={`stack-${index}`}
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: '#FFF',
                                    borderRadius: 16,
                                    borderWidth: 1,
                                    borderColor: 'rgba(0,0,0,0.06)',
                                    transform: [
                                        { rotate: rotate },
                                        { translateX: translateX },
                                        { translateY: translateY }
                                    ],
                                    // Layer Shadow
                                    shadowColor: "#000",
                                    shadowOffset: { width: 0, height: 2 },
                                    shadowOpacity: 0.05,
                                    shadowRadius: 3,
                                    elevation: 2,
                                }}
                            />
                        );
                    })}

                    {/* Main Card (Top Visual) */}
                    <View style={{
                        backgroundColor: COLORS.card,
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 1,
                        borderColor: 'rgba(0,0,0,0.05)',
                        // Main Shadow
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.08,
                        shadowRadius: 6,
                        elevation: 4,
                    }}>
                        {isSelectionMode && (
                            <View style={{ position: 'absolute', top: 8, right: 8, zIndex: 10 }}>
                                <Ionicons
                                    name={selectedThoughtIds.has(item.id) ? "checkbox" : "square-outline"}
                                    size={24}
                                    color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                                />
                            </View>
                        )}

                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                            <View style={{
                                width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.accent + '15',
                                alignItems: 'center', justifyContent: 'center', marginRight: 12
                            }}>
                                <Ionicons name="layers" size={20} color={COLORS.accent} />
                            </View>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primaryText, flex: 1, lineHeight: 22 }}>
                                {item.title}
                            </Text>
                            {item.is_pinned === 1 && (
                                <View style={{ marginLeft: 6, marginTop: -14, marginRight: -6 }}>
                                    <PushPin />
                                </View>
                            )}
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 12, color: COLORS.secondaryText }}>想法堆</Text>
                            {count > 0 && (
                                <View style={{ paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#F0F0F0', borderRadius: 8 }}>
                                    <Text style={{ fontSize: 11, color: COLORS.secondaryText, fontWeight: '600' }}>{count} 项</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            );
        }

        // --- 2. REGULAR THOUGHT/DIARY RENDERING (Existing Logic) ---
        return (
            <TouchableOpacity
                key={item.id}
                style={{
                    backgroundColor: '#FFF',
                    borderRadius: 16,
                    marginBottom: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                    elevation: 3,
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.03)'
                }}
                onPress={() => {
                    if (isSelectionMode) {
                        const newSet = new Set(selectedThoughtIds);
                        if (newSet.has(item.id)) newSet.delete(item.id);
                        else newSet.add(item.id);
                        setSelectedThoughtIds(newSet);
                        return;
                    }
                    startEditing(item);
                }}
                onLongPress={() => {
                    if (isSelectionMode) return;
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

                {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                    <Image
                        source={{ uri: item.images[0] }}
                        style={{ width: '100%', height: 140, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: '#F0F0F0' }}
                        resizeMode="cover"
                    />
                )}

                <View style={{ padding: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: '#1A1A1A', lineHeight: 24, letterSpacing: 0.2 }}>
                            {item.title || '无题'}
                        </Text>
                        {item.is_pinned === 1 && (
                            <View style={{ marginLeft: 6 }}>
                                <PushPin />
                            </View>
                        )}
                    </View>

                    {item.content ? (
                        <Text style={{ fontSize: 14, color: '#4A4A4A', lineHeight: 22, fontWeight: '400', marginBottom: 12 }} numberOfLines={6}>
                            {item.content}
                        </Text>
                    ) : null}

                    <View style={{ flexDirection: 'row', alignItems: 'center', opacity: 0.6 }}>
                        <Ionicons name="time-outline" size={12} color={COLORS.secondaryText} />
                        <Text style={{ fontSize: 11, color: COLORS.secondaryText, marginLeft: 4, fontWeight: '500' }}>
                            {item.date || new Date(item.created_at).toISOString().split('T')[0]}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const currentPile = route.params?.pile;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
            <View style={[styles.header, { backgroundColor: COLORS.background, borderBottomWidth: 0, paddingBottom: 0 }]}>
                <View style={[styles.headerTop, { alignItems: 'center', paddingBottom: 8 }]}>
                    {/* Header Title with Back Button Support */}
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                        {currentPile && (
                            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 8, padding: 4 }}>
                                <Ionicons name="chevron-back" size={28} color={COLORS.primaryText} />
                            </TouchableOpacity>
                        )}
                        <Text style={{ fontSize: 34, fontWeight: '800', color: COLORS.primaryText, letterSpacing: -1 }}>
                            {currentPile ? currentPile.title : '想法'}
                        </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {isSelectionMode ? (
                            <TouchableOpacity
                                onPress={() => {
                                    setIsSelectionMode(false);
                                    setSelectedThoughtIds(new Set());
                                    setBatchMenuVisible(false);
                                }}
                                style={{ paddingHorizontal: 16, paddingVertical: 6, marginRight: 8, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 20 }}
                            >
                                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primaryText }}>取消</Text>
                            </TouchableOpacity>
                        ) : (
                            <View style={{ flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.04)', borderRadius: 16, padding: 2, marginRight: 12, height: 36, alignItems: 'center' }}>
                                <TouchableOpacity
                                    onPress={() => setThoughtViewMode('list')}
                                    style={{
                                        paddingVertical: 4,
                                        paddingHorizontal: 8,
                                        borderRadius: 14,
                                        backgroundColor: thoughtViewMode === 'list' ? '#FFF' : 'transparent',
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 1 },
                                        shadowOpacity: thoughtViewMode === 'list' ? 0.08 : 0,
                                        shadowRadius: 2,
                                        elevation: thoughtViewMode === 'list' ? 1 : 0
                                    }}
                                >
                                    <Ionicons name="grid" size={16} color={thoughtViewMode === 'list' ? COLORS.primaryText : COLORS.secondaryText} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => setThoughtViewMode('graph')}
                                    style={{
                                        paddingVertical: 4,
                                        paddingHorizontal: 8,
                                        borderRadius: 14,
                                        backgroundColor: thoughtViewMode === 'graph' ? '#FFF' : 'transparent',
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 1 },
                                        shadowOpacity: thoughtViewMode === 'graph' ? 0.08 : 0,
                                        shadowRadius: 2,
                                        elevation: thoughtViewMode === 'graph' ? 1 : 0
                                    }}
                                >
                                    <Ionicons name="git-network" size={16} color={thoughtViewMode === 'graph' ? COLORS.primaryText : COLORS.secondaryText} />
                                </TouchableOpacity>
                            </View>
                        )}



                        {isSelectionMode ? (
                            <View style={{ position: 'relative', zIndex: 999 }}>
                                <TouchableOpacity
                                    onPress={() => setBatchMenuVisible(!isBatchMenuVisible)}
                                    style={{ padding: 4, backgroundColor: isBatchMenuVisible ? '#F0F0F0' : COLORS.card, borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.line }}
                                >
                                    <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.primaryText} />
                                </TouchableOpacity>

                                {isBatchMenuVisible && (() => {
                                    // Check if all selected items are already pinned
                                    const selectedItems = Array.from(selectedThoughtIds).map(id => thoughts.find(t => t.id === id)).filter(Boolean);
                                    const isAllPinned = selectedItems.length > 0 && selectedItems.every(t => t.is_pinned === 1);

                                    return (
                                        <View style={{
                                            position: 'absolute',
                                            top: 44, // Directly below the 36px height button
                                            right: 0,
                                            backgroundColor: '#FFF',
                                            borderRadius: 14,
                                            width: 140,
                                            shadowColor: '#000',
                                            shadowOffset: { width: 0, height: 6 },
                                            shadowOpacity: 0.15,
                                            shadowRadius: 10,
                                            elevation: 8,
                                        }}>
                                            <TouchableOpacity onPress={() => { setBatchMenuVisible(false); handleCreatePile(); }} style={{ paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0F0F0' }}>
                                                <Text style={{ fontSize: 16, color: COLORS.primaryText, textAlign: 'center' }}>成堆 (Group)</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => { setBatchMenuVisible(false); setMoveModalVisible(true); }} style={{ paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0F0F0' }}>
                                                <Text style={{ fontSize: 16, color: COLORS.primaryText, textAlign: 'center' }}>移动到...</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => { handleBatchPin(!isAllPinned); }} style={{ paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0F0F0' }}>
                                                <Text style={{ fontSize: 16, color: COLORS.primaryText, textAlign: 'center' }}>{isAllPinned ? "取消置顶" : "置顶"}</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => { setBatchMenuVisible(false); handleBatchDelete(); }} style={{ paddingVertical: 12 }}>
                                                <Text style={{ fontSize: 16, color: COLORS.delete, textAlign: 'center', fontWeight: '500' }}>删除</Text>
                                            </TouchableOpacity>
                                        </View>
                                    );
                                })()}
                            </View>
                        ) : (
                            <TouchableOpacity
                                onPress={handleAddThought}
                                style={{ padding: 4, backgroundColor: COLORS.accent, borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
                            >
                                <Ionicons name="add" size={24} color="#FFF" />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            <View style={{ flex: 1, backgroundColor: COLORS.background }}>

                {thoughtViewMode === 'graph' ? (
                    <GraphView
                        nodes={graphData.nodes}
                        links={graphData.links}
                        onNodePress={async (node) => {
                            console.log('[Graph] Node Pressed:', node.type, node.title);
                            if (node.type === 'item') {
                                // 实体 -> AddItem
                                const fullItem = await getItem(node.id); // Ensure we have full data
                                navigation.navigate('AddItem', { item: fullItem || node });
                            }
                            else if (node.type === 'thought' || node.type === 'diary') {
                                // 统一处理想法 (Include 'diary' generic type just in case)
                                // Need full data for startEditing
                                const fullThought = await getThought(node.id);
                                if (fullThought) {
                                    startEditing({ ...fullThought, type: 'thought' });
                                } else {
                                    // Fallback if not found (rare)
                                    Alert.alert("无法打开", "该想法数据似乎已丢失");
                                }
                            }
                            else if (node.type === 'stage') {
                                // 阶段 -> 找到父级目标 -> 打开目标详情
                                const stage = await getStageById(node.id);
                                if (stage && stage.plan_id) {
                                    const parentGoal = await getPlanById(stage.plan_id);
                                    if (parentGoal) {
                                        setSelectedPlan(parentGoal);
                                        setIsVisionDetailVisible(true);
                                        // TODO: Maybe scroll to specific stage in future?
                                    }
                                }
                            }
                            else if (['goal', 'project', 'habit'].includes(node.type)) {
                                // 计划类 -> 详情弹窗
                                const fullPlan = await getPlanById(node.id);
                                if (fullPlan) {
                                    // Utilize the existing handler logic
                                    if (node.type === 'goal') {
                                        setSelectedPlan(fullPlan);
                                        setIsVisionDetailVisible(true);
                                    } else if (node.type === 'habit') {
                                        setSelectedPlan(fullPlan);
                                        setIsHabitDetailVisible(true);
                                    } else {
                                        setSelectedPlan(fullPlan);
                                        setIsPlanDetailVisible(true);
                                    }
                                }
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
                                {thoughts.filter((_, i) => i % 2 === 0).map(renderThoughtOrPile)}
                            </View>

                            {/* Right Column */}
                            <View style={{ flex: 1, marginLeft: 6 }}>
                                {thoughts.filter((_, i) => i % 2 !== 0).map(renderThoughtOrPile)}
                            </View>
                        </View>
                    </ScrollView>
                )}
            </View>

            {/* --- Modals for Plans --- */}
            <ActionDetailModal
                visible={isHabitDetailVisible}
                onClose={() => {
                    setIsHabitDetailVisible(false);
                    setSelectedPlan(null);
                    scheduleData.onRefresh?.();
                }}
                habit={selectedPlan}
                onUpdate={scheduleData.onRefresh}
            />

            {/* Create Habit Modal - 创建行动模态框 */}
            <ActionDetailModal
                visible={isHabitCreateModalVisible}
                onClose={() => {
                    setIsHabitCreateModalVisible(false);
                    setParentPlanId(null);
                }}
                isCreateMode={true}
                parentPlan={plans.find(p => p.id === parentPlanId)}
                onCreate={handleCreateHabitSubmit}
                onUpdate={scheduleData.onRefresh}
            />

            <VisionDetailModal
                visible={isVisionDetailVisible}
                onClose={() => {
                    setIsVisionDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
                onProjectPress={(proj) => {
                    setSelectedPlan(null);
                    setTimeout(() => setSelectedProject(proj), 100);
                }}
            />

            <PlanDetailModal
                visible={isPlanDetailVisible}
                onClose={() => {
                    setIsPlanDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
            />

            <ProjectDetailModal
                visible={!!selectedProject}
                onClose={() => {
                    setSelectedProject(null);
                    loadPlans();
                }}
                project={selectedProject}
                onOpenHabit={(habit) => {
                    // 先关闭当前 Modal，然后打开 ActionDetailModal
                    setSelectedProject(null);
                    setTimeout(() => {
                        setSelectedPlan(habit);
                        setIsHabitDetailVisible(true);
                    }, 100);
                }}
            />

            {/* Move Modal */}
            <MoveThoughtModal
                visible={isMoveModalVisible}
                onClose={() => setMoveModalVisible(false)}
                onMove={async (targetPileId) => {
                    try {
                        const idsToMove = [];
                        let hasDiary = false;
                        for (const id of Array.from(selectedThoughtIds)) {
                            const item = thoughts.find(t => t.id === id);
                            if (item && item.type === 'diary') {
                                hasDiary = true;
                            } else {
                                idsToMove.push(id);
                            }
                        }

                        if (idsToMove.length > 0) {
                            await updateThoughtsParent(idsToMove, targetPileId);
                        }

                        setMoveModalVisible(false);
                        setIsSelectionMode(false);
                        setSelectedThoughtIds(new Set());
                        loadThoughts();

                        if (hasDiary) {
                            Alert.alert("部分移动成功", "日记暂不支持移动，仅移动了想法。");
                        } else {
                            Alert.alert("移动成功", "也就是换个地方待着呗~");
                        }
                    } catch (e) {
                        console.error("Move failed:", e);
                        Alert.alert("移动失败", "出了点小问题，再试一次？");
                    }
                }}
                currentPileId={route.params?.pile?.id || null}
                excludeIds={Array.from(selectedThoughtIds)}
            />
        </SafeAreaView >
    );
}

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
        paddingBottom: 0, // No extra padding at bottom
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
        paddingTop: 5,
        paddingBottom: 80, // Add padding to avoid content being hidden by absolute toolbar
        fontSize: 17,
        color: DEFAULT_COLORS.primaryText,
        textAlignVertical: 'top',
        lineHeight: 26,
    },
    modalImagePreview: {
        maxHeight: 100,
        paddingHorizontal: 16,
        marginBottom: 60, // Lift above toolbar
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
