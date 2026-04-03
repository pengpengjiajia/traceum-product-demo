/**
 * TidalFlowSection.js — 「当下」区块
 * 从 DaseinView.js 提取，是此在空间（DaseinView）的核心渲染区块。
 *
 * ═══════════════════════════════════════════════════════════════
 * 设计哲学
 * ═══════════════════════════════════════════════════════════════
 *
 * 产品哲学：「此在空间真正在做的事情是：陪你走完一天从
 *            被活过去 到 被看见了 的那段路。」
 *
 * 所有效率 App 的日程页回答「你今天做了什么」。
 * 减熵的当下区块还回答「你今天在成为谁」。
 *
 * ── 「当下 ↔ 朝向」视角切换 ──
 *   点击标题文字「当下」→ 切换到「朝向」视角：
 *   - 当下（默认）：行动按时间轴排列 → 回答「我此刻在做什么」
 *   - 朝向：同样的行动按愿景分组 → 回答「这些事正带我去哪里」
 *   数据来源：每个 action 上已有 _visionId / _visionTitle / _soul 字段
 *   没有愿景连接的行动归入「无方向」分组
 *
 * ── 間 (Ma) —— 行动之间的动态间距 ──
 *   「没有间隙的生命就像没有停顿的音乐——不是更充实，是更嘈杂。」
 *   行动之间的视觉间距根据实际时间间隙动态调整：
 *   - 0min（无缝衔接）→ 2px（连续音符）
 *   - 30min → ~18px（正常呼吸）
 *   - 60min → ~24px + 极淡时间标注（明显留白）
 *   - 120min+ → 32px cap + 极淡时间标注（沉默的存在）
 *   间距公式：2 + 8·log₂(gap+1)，对数曲线符合人对时间的心理感知
 *
 * ── 标题行工具栏 ──
 *   当下/朝向（可切换） | ⏳番茄钟 | 📖日记 | ＋添加
 *   日记按钮联通想法页面的「日记本」堆（__diary_pile__）
 *
 * ── 意识指针（NowPointerOverlay）──
 *   哲学定位：「时间指针不是时间标记——是意识的光标。」
 *   操作流：
 *     拖拽指针 → 指针跟手移动 + 时间实时更新
 *     拖过行动边界 → 轻触觉反馈(selectionAsync)
 *     松手(拖拽过) → 弹回当前时间位置 + 弹出 MomentBubble
 *     点击(未拖拽) → 打开日记
 *
 * ── 黄昏终章 ──
 *   产品哲学 §3.4 ❹：「黄昏不是日记——黄昏是那些未被编辑的浮现。」
 *   当今日所有定时行动已成过去（isDusk），行动列表底部浮现一行极淡文字：
 *   「今天，什么留下了？」—— 不是按钮，是一个问题。
 *   点击打开日记。不点，它就在那里——像一面湖水。
 *   让页面从「任务清单」变成「有终章的叙事」。
 *
 * ═══════════════════════════════════════════════════════════════
 * 技术约束
 * ═══════════════════════════════════════════════════════════════
 *
 * 【PanResponder Ref-Sync 铁律】
 *   所有 PanResponder 回调中读取的 props/state 必须通过 ref 同步，
 *   因为 useRef(PanResponder.create({...})) 只在首次渲染执行一次。
 *
 * v5: 黄昏终章 + 视角切换 + 間動態間距 + 情绪呼吸 + 日记入口
 */

import React, { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { View, Text, Animated, PanResponder, LayoutAnimation } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import styles, { tidalStyles } from './DaseinView.styles';
import TidalEnergyRow from './TidalEnergyRow';
import Bounceable from '@shared/components/ui/Bounceable';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
import MomentBubble from './MomentBubble';
import getSunTimes from '@shared/utils/sunTimes';

// 拖拽阈值
const DRAG_THRESHOLD = 8;

// 将 HH:MM 转换为分钟数
const toMins = (t) => {
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
};

// 将分钟数转换为 HH:MM
const toTimeStr = (mins) => {
    const clamped = Math.max(0, Math.min(1439, Math.round(mins)));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// 获取行动的结束分钟数
const getEndMins = (a) => {
    if (a.end_time) return toMins(a.end_time);
    if (a.planned_minutes > 0) return toMins(a.start_time) + a.planned_minutes;
    return toMins(a.start_time) + 60; // 默认1小时
};

// ================================================================
// ★ 指针滑动边界扩展量（px）—— 拖拽时额外缓冲，防止卡边
// ================================================================
const POINTER_PADDING = 24;

// ================================================================
// ★ 色条内缩量（px）—— actionRow.paddingVertical(14) + bar.marginVertical(4)
//   onLayout 报告的是整个行，但时间映射应基于色条的视觉范围
//   色条顶部 = layout.y + BAR_INSET
//   色条底部 = layout.y + layout.height - BAR_INSET
// ================================================================
const BAR_INSET = 18;

// ================================================================
// ★ Ma 间距计算公式（对数压缩，复用于行动间隙 + 行动前后）
//   0min→2px, 30min→~18px, 120min→32px(cap)
// ================================================================
const maSpacing = (gapMins) => {
    if (gapMins <= 0) return 2;
    return Math.min(32, 2 + 8 * Math.log2(gapMins + 1));
};

// ================================================================
// ★ 照亮判定：意识是一束光，经过的地方被点亮
//   自然标记：只有 past / future（无 active 脉冲）
//   行动节点：pointerMins ∈ [startMins, endMins] → active
// ================================================================
const getNodeState = (nodeMins, pointerMins, startMins, endMins) => {
    if (startMins != null && endMins != null) {
        if (pointerMins >= startMins && pointerMins <= endMins) return 'active';
    }
    return nodeMins < pointerMins ? 'past' : 'future';
};

// ================================================================
// ★ 纯函数：Y坐标 → 分钟数（timeToY 的精确逆映射）
//   使用与 timeToY 相同的 Ma 间距计算前后区域，确保正逆映射一致
// ================================================================
const yToTimeMins = (absY, anchorsData, layoutsData, containerH) => {
    const anchors = anchorsData.map(a => {
        const layout = layoutsData[a.id];
        return layout ? { ...a, y: layout.y, h: layout.height } : null;
    }).filter(Boolean);

    if (anchors.length === 0) return null;

    const first = anchors[0];
    const last = anchors[anchors.length - 1];
    const lastBottom = last.y + last.h;

    // ★ 日出/日落已作为虐拟锚点加入 anchors，前后区域只需简单钳位
    // 在第一个锚点（日出）之前 → 钳位到日出时间
    if (absY <= first.y) {
        return first.startMins;
    }

    // 在最后一个锚点（日落）之后 → 向黄昏区域延伸至午夜
    if (absY >= lastBottom) {
        const postZoneH = Math.max(containerH - lastBottom, 1);
        const postEndMins = 1439; // ★ 延伸到午夜（23:59），而非仅日落后 2 小时
        if (absY >= containerH) return postEndMins;
        const progress = (absY - lastBottom) / postZoneH;
        return Math.round(last.endMins + progress * (postEndMins - last.endMins));
    }

    // 在某个行动的 layout 范围内
    for (const anchor of anchors) {
        if (absY >= anchor.y && absY < anchor.y + anchor.h) {
            const progress = (absY - anchor.y) / Math.max(anchor.h, 1);
            return Math.round(anchor.startMins + progress * (anchor.endMins - anchor.startMins));
        }
    }

    // 在两个行动之间（间隙）
    for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        const aBottom = a.y + a.h;
        if (absY >= aBottom && absY < b.y) {
            const gapProgress = (absY - aBottom) / Math.max(b.y - aBottom, 1);
            return Math.round(a.endMins + gapProgress * (b.startMins - a.endMins));
        }
    }

    return null;
};



// ★ 指针可滑动 Y 边界 = 容器顶部(00:00) 到 容器底部(23:59)
const getPointerBounds = (containerH) => {
    if (!containerH || containerH <= 0) return null;
    return { minY: 0, maxY: containerH };
};

const TidalFlowSection = React.memo(({
    selectedActions,
    timedActions,
    untimedActions,
    selectedDate,
    todayStr,
    nowStr,
    todayDiary,
    diaryHintText,
    isSelectedToday,
    actionThoughtsMap,
    // callbacks
    onOpenPlanDetail,
    onEnergyFill,
    calcDuration,
    onScrollLock,
    onCancelCheckIn,
    onDiaryPress,
    onThoughtPress,
    onMomentRecord,
    onStartFocus,
    onAdd,
    onPileSettings,
    isDaseinView = false,
    onToggleDaseinView,
    onNavigatePlanning,
    onTimeProgressChange,
    renderAction,
    lingxiText,
    exploreTimeMins,  // number | null — 探索模式时的时间（分钟数），指针跟随此值
    exploreLabel,     // string | null — 探索历史时的日期文本（优先显示）
    ac,
}) => {
    // 当前行动索引
    const currentIdx = useMemo(() => {
        const isToday = selectedDate === todayStr;
        if (!isToday || timedActions.length === 0) return -1;
        for (let i = timedActions.length - 1; i >= 0; i--) {
            if (timedActions[i].start_time <= nowStr) return i;
        }
        return -1;
    }, [timedActions, nowStr, selectedDate, todayStr]);

    const isToday = selectedDate === todayStr;
    const showStandaloneDiary = isToday && currentIdx === -1;

    // ── 黄昏：今日所有定时行动已成过去 ──
    const isDusk = useMemo(() => {
        if (!isToday || timedActions.length === 0) return false;
        const lastAction = timedActions[timedActions.length - 1];
        const lastEndMins = getEndMins(lastAction);
        const [nh, nm] = nowStr.split(':').map(Number);
        return (nh * 60 + nm) > lastEndMins;
    }, [isToday, timedActions, nowStr]);

    // ================================================================
    // ★ effectiveMins — 唯一时间真相源（SKILL: 三组件联动）
    //   拖拽指针 > TimeRiver 探索 > 当前时间 > 第一个行动时间
    // ================================================================
    const effectiveMins = useMemo(() => {
        if (dragTimeStr) return toMins(dragTimeStr);
        if (exploreTimeMins != null) return exploreTimeMins;
        if (isToday) return toMins(nowStr);
        return timedActions.length > 0 ? toMins(timedActions[0].start_time) : 0;
    }, [dragTimeStr, exploreTimeMins, isToday, nowStr, timedActions]);

    // 照亮功能启用条件：今天自动 / 探索模式 / 指针拖拽
    // 非今天初始状态无照亮（意识没有活在那一天）
    const illuminationEnabled = isToday || dragTimeStr != null || exploreTimeMins != null;

    // 按愿景分组行动
    const daseinGroups = useMemo(() => {
        if (!isDaseinView) return [];
        const groups = {};
        selectedActions.forEach(a => {
            const key = a._visionId || '__none__';
            if (!groups[key]) {
                groups[key] = {
                    id: key,
                    title: a._visionTitle || null,
                    soul: a._soul,
                    actions: [],
                };
            }
            groups[key].actions.push(a);
        });
        // 有愿景的在前，「无方向」在后
        return Object.values(groups).sort((a, b) =>
            a.id === '__none__' ? 1 : b.id === '__none__' ? -1 : 0
        );
    }, [isDaseinView, selectedActions]);

    const toggleDaseinView = useCallback(() => {
        onToggleDaseinView?.();
    }, [onToggleDaseinView]);

    // ================================================================
    // ★ 标题动画：单值淡出 → 切换内容 → 淡入
    // ================================================================
    const titleFade = useRef(new Animated.Value(1)).current;
    const targetTitle = exploreLabel || (isDaseinView ? '朝向' : '当下');
    const [displayedTitle, setDisplayedTitle] = useState(
        () => exploreLabel || (isDaseinView ? '朝向' : '当下')
    );

    useEffect(() => {
        if (displayedTitle === targetTitle) return;
        Animated.timing(titleFade, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
            setDisplayedTitle(targetTitle);
            Animated.timing(titleFade, { toValue: 1, duration: 140, useNativeDriver: true }).start();
        });
    }, [targetTitle]);

    // ================================================================
    // ★ 全天指针系统
    // ================================================================

    const actionLayoutsRef = useRef({});
    const containerHeightRef = useRef(0); // ★ 容器实际高度，用于 00:00-23:59 边界
    const [layoutVersion, setLayoutVersion] = useState(0); // ★ 触发 pointerY 重算

    // ★ 测量容器高度
    const handleContainerLayout = useCallback((e) => {
        containerHeightRef.current = e.nativeEvent.layout.height;
        if (!isDraggingPointer.current) {
            setLayoutVersion(v => v + 1);
        }
    }, []);

    // ★ 清理旧的布局数据，只保留当前 timedActions 里的 ID
    //   警告：绝对不能直接 = {} 清空！因为已挂载且未移动的组件不会再次触发 onLayout，
    //   如果全清空会导致它们的布局数据永久丢失，从而使 allLayoutsMeasured 永久为 false。
    const prevTimedIdsRef = useRef('');
    useEffect(() => {
        const ids = timedActions.map(a => a.id).join(',');
        if (ids !== prevTimedIdsRef.current) {
            prevTimedIdsRef.current = ids;
            // 过滤掉当前不在列表中的 ID（保留虚拟锚点 __sunrise__ / __sunset__）
            const currentIds = new Set(timedActions.map(a => a.id));
            currentIds.add('__sunrise__');
            currentIds.add('__sunset__');
            Object.keys(actionLayoutsRef.current).forEach(key => {
                if (!currentIds.has(key)) {
                    delete actionLayoutsRef.current[key];
                }
            });
            setLayoutVersion(v => v + 1);
        }
    }, [timedActions]);

    const handlePointerLayout = useCallback((actionId, layout) => {
        const isVirtual = actionId === '__sunrise__' || actionId === '__sunset__';
        // ★ 行动：将布局调整为色条范围（内缩 BAR_INSET）
        // ★ 虚拟锚点（日出/日落）：使用原始布局（无色条）
        actionLayoutsRef.current[actionId] = isVirtual ? {
            y: layout.y,
            height: layout.height,
        } : {
            y: layout.y + BAR_INSET,
            height: Math.max(layout.height - BAR_INSET * 2, 1),
        };
        // ★ 拖拽期间不触发 pointerY 重算，避免 baseY 跳变导致卡顿
        if (!isDraggingPointer.current) {
            setLayoutVersion(v => v + 1);
        }
    }, []);

    // 构建时间→Y映射的锚点数组 (按时间排序)
    // ★ 时间锚点：日出 + 行动 + [日落]
    //   日出/日落是零持续时间的虚拟锚点，参与指针的 Y↔时间 精确映射
    //   ★ 例外：当行动横跨日落时（如 18:00-19:00 跨过 18:30 日落），
    //     行动本身已覆盖该时间段的映射，日落不参与锚点系统（仅保留视觉标记）
    const timeAnchors = useMemo(() => {
        const sunTimes = getSunTimes();
        const anchors = [];
        // 日出锚点（零持续时间）
        anchors.push({ id: '__sunrise__', startMins: sunTimes.sunriseMins, endMins: sunTimes.sunriseMins });
        // 行动锚点
        timedActions.forEach(a => {
            anchors.push({ id: a.id, startMins: toMins(a.start_time), endMins: getEndMins(a) });
        });
        // ★ 日落锚点：只在日落不被任何行动的时间范围覆盖时才加入
        const sunsetMins = sunTimes.sunsetMins;
        const sunsetOverlapsAction = timedActions.some(a => {
            const start = toMins(a.start_time);
            const end = getEndMins(a);
            return sunsetMins > start && sunsetMins < end;
        });
        if (!sunsetOverlapsAction) {
            const lastEndMins = timedActions.length > 0 ? getEndMins(timedActions[timedActions.length - 1]) : 0;
            const sunsetAnchorMins = Math.max(sunsetMins, lastEndMins);
            anchors.push({ id: '__sunset__', startMins: sunsetAnchorMins, endMins: sunsetAnchorMins });
        }
        return anchors;
    }, [timedActions]);

    // ★ 时间(mins) → Y坐标(px, 相对于 timedActions容器)
    //   行动内：按比例线性插值（正常流动）
    //   间隙内：按 Ma 间距线性插值（快速流动）
    //   行动前/后：平滑延伸到 padding 区域
    const timeToY = useCallback((mins) => {
        if (timeAnchors.length === 0) return 0;

        const layouts = actionLayoutsRef.current;

        // 构建带 layout 的锚点
        const anchors = timeAnchors.map(a => {
            const layout = layouts[a.id];
            return layout ? { ...a, y: layout.y, h: layout.height } : null;
        }).filter(Boolean);

        if (anchors.length === 0) return 0;

        const first = anchors[0];
        const last = anchors[anchors.length - 1];

        // ★ 日出/日落已作为虚拟锚点加入 anchors，前后区域只需简单钳位
        // 在第一个锚点（日出）之前 → 钳位到日出中心
        if (mins <= first.startMins) {
            return first.y + first.h / 2;
        }

        // 在最后一个锚点（日落）之后 → 向黄昏区域延伸至午夜
        if (mins >= last.endMins) {
            const containerH = containerHeightRef.current || (last.y + last.h + 50);
            const postZoneH = Math.max(containerH - (last.y + last.h), 1);
            const postEndMins = 1439; // ★ 延伸到午夜（23:59），而非仅日落后 2 小时
            const gapMins = Math.max(1, postEndMins - last.endMins);
            const progress = Math.min(1, (mins - last.endMins) / gapMins);
            return last.y + last.h + progress * postZoneH;
        }

        // 在某个行动的时间范围内（正常流动）
        for (const anchor of anchors) {
            if (mins >= anchor.startMins && mins < anchor.endMins) {
                const progress = (mins - anchor.startMins) / Math.max(anchor.endMins - anchor.startMins, 1);
                return anchor.y + progress * anchor.h;
            }
        }

        // 在两个行动之间 → 线性插值间隙（快速流动）
        for (let i = 0; i < anchors.length - 1; i++) {
            const a = anchors[i];
            const b = anchors[i + 1];
            if (mins >= a.endMins && mins < b.startMins) {
                const gapProgress = (mins - a.endMins) / Math.max(b.startMins - a.endMins, 1);
                const fromY = a.y + a.h;
                const toY = b.y;
                return fromY + gapProgress * (toY - fromY);
            }
        }

        return 0;
    }, [timeAnchors]);

    // 指针位置 (Animated, for drag)
    const pointerDragY = useRef(new Animated.Value(0)).current;
    // ★ 稳定引用：避免每次 re-render 重建 Animated.add 节点
    const hintBounce = useRef(new Animated.Value(0)).current;
    const pointerTranslateY = useRef(Animated.add(pointerDragY, hintBounce)).current;
    const [showMomentBubble, setShowMomentBubble] = useState(false);
    const [dragTimeStr, setDragTimeStr] = useState(null);
    const isDraggingPointer = useRef(false);
    const dragTimeRef = useRef(null);
    const dragPrevYRef = useRef(null); // ★ 精确追踪由于拖拽而越过色条的像素级 Y 坐标
    const dragRafId = useRef(null);   // rAF 节流 ID（gesture-principles.md 模式）

    // P3: 发现性引导 · 微弹跳暗示可拖拽
    const hintPlayed = useRef(false);
    useEffect(() => {
        if (isToday && currentIdx >= 0 && !hintPlayed.current) {
            hintPlayed.current = true;
            const timer = setTimeout(() => {
                Animated.sequence([
                    Animated.timing(hintBounce, { toValue: -6, duration: 150, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: 0, duration: 150, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: -4, duration: 120, useNativeDriver: true }),
                    Animated.timing(hintBounce, { toValue: 0, duration: 120, useNativeDriver: true }),
                ]).start();
            }, 800);
            return () => clearTimeout(timer);
        }
    }, [isToday, currentIdx]);

    // ================================================================
    // ★ Ref-Sync: PanResponder 闭包安全（gesture-principles.md 铁律）
    //   useRef(PanResponder.create({...})) 只执行一次，
    //   回调中必须通过 ref 读取最新值
    // ================================================================
    const nowStrRef = useRef(nowStr);
    const pointerYRef = useRef(0);
    const timeAnchorsRef = useRef(timeAnchors);
    const onScrollLockRef = useRef(onScrollLock);
    const onDiaryPressRef = useRef(onDiaryPress);
    const isTodayRef = useRef(isToday); // ★ PanResponder 内判断是否弹出 MomentBubble
    const onTimeProgressChangeRef = useRef(onTimeProgressChange);
    useEffect(() => { nowStrRef.current = nowStr; }, [nowStr]);
    useEffect(() => { timeAnchorsRef.current = timeAnchors; }, [timeAnchors]);
    useEffect(() => { onScrollLockRef.current = onScrollLock; }, [onScrollLock]);
    useEffect(() => { onDiaryPressRef.current = onDiaryPress; }, [onDiaryPress]);
    useEffect(() => { isTodayRef.current = isToday; }, [isToday]);
    useEffect(() => { onTimeProgressChangeRef.current = onTimeProgressChange; }, [onTimeProgressChange]);
    // pointerYRef 在 pointerY 计算后同步（见下方）

    // ================================================================
    // ★ PanResponder + Gesture.Native — ActionCalendarView 已验证可行的模式
    //   PanResponder 处理拖拽逻辑，Gesture.Native 告知 RNGH 不要干预
    //   onPanResponderTerminationRequest: 拖拽后返回 false → 拒绝 ScrollView 接管
    // ================================================================
    const pointerPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            // ★ 关键！拖拽后拒绝 ScrollView 接管
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                onScrollLockRef.current?.(true);
                pointerDragY.stopAnimation();
                pointerDragY.setValue(0);
                isDraggingPointer.current = false;
                dragTimeRef.current = null;
                dragPrevYRef.current = null;
            },
            onPanResponderMove: (_, gs) => {
                if (!isDraggingPointer.current) {
                    if (Math.abs(gs.dy) > DRAG_THRESHOLD) {
                        isDraggingPointer.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    } else {
                        return; // 未超阈值，等待
                    }
                }
                // ★ 边界钳位
                const baseY = pointerYRef.current ?? 0;
                let absY = baseY + gs.dy;
                const bounds = getPointerBounds(containerHeightRef.current);
                if (bounds) {
                    absY = Math.max(bounds.minY, Math.min(bounds.maxY, absY));
                }
                const clampedDy = absY - baseY;
                pointerDragY.setValue(clampedDy);
                // ★ 精确时间计算
                const mins = yToTimeMins(absY, timeAnchorsRef.current, actionLayoutsRef.current, containerHeightRef.current);
                const timeStr = mins !== null ? toTimeStr(mins) : nowStrRef.current;
                // ★ 边界精确碰撞检测 (像素级)
                if (dragPrevYRef.current !== null) {
                    const prevY = dragPrevYRef.current;
                    const currY = absY;
                    let crossed = false;
                    for (const anchor of timeAnchorsRef.current) {
                        const layout = actionLayoutsRef.current[anchor.id];
                        if (!layout) continue;
                        const topY = layout.y;
                        const botY = layout.y + layout.height;
                        // 检查是否跨越 topY (卡片开始)
                        if ((prevY < topY && currY >= topY) || (prevY > topY && currY <= topY)) {
                            crossed = true;
                            break;
                        }
                        // 检查是否跨越 botY (卡片结束)
                        if ((prevY < botY && currY >= botY) || (prevY > botY && currY <= botY)) {
                            crossed = true;
                            break;
                        }
                    }
                    if (crossed) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                }
                dragPrevYRef.current = absY;
                dragTimeRef.current = timeStr;
                // ★ 同步时间河流指示器
                if (mins !== null) {
                    onTimeProgressChangeRef.current?.(mins / 1440);
                }
                // ★ rAF 节流
                if (dragRafId.current) cancelAnimationFrame(dragRafId.current);
                dragRafId.current = requestAnimationFrame(() => {
                    setDragTimeStr(timeStr);
                });
            },
            onPanResponderRelease: (_, gs) => {
                if (dragRafId.current) {
                    cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = null;
                }
                onScrollLockRef.current?.(false);
                if (isDraggingPointer.current) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Animated.spring(pointerDragY, {
                        toValue: 0, useNativeDriver: true,
                        damping: 14, stiffness: 200,
                    }).start();
                    // 松手后不自动弹出 MomentBubble，用户自行点击
                } else if (Math.abs(gs.dx) < 10 && Math.abs(gs.dy) < 10) {
                    // ★ 只有今天才打开日记（其他天点击无操作）
                    if (isTodayRef.current) {
                        onDiaryPressRef.current?.();
                    }
                }
                isDraggingPointer.current = false;
                dragPrevYRef.current = null;
                // ★ 清除拖拽态时间河流进度 → 恢复自动跟随
                onTimeProgressChangeRef.current?.(null);
                // ★ 双保险清除：同步 + rAF 确保 dragTimeStr 不残留
                setDragTimeStr(null);
                requestAnimationFrame(() => setDragTimeStr(null));
            },
            onPanResponderTerminate: () => {
                if (dragRafId.current) {
                    cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = null;
                }
                onScrollLockRef.current?.(false);
                isDraggingPointer.current = false;
                dragPrevYRef.current = null;
                // ★ 清除拖拽态时间河流进度 → 恢复自动跟随
                onTimeProgressChangeRef.current?.(null);
                // ★ 双保险清除
                setDragTimeStr(null);
                requestAnimationFrame(() => setDragTimeStr(null));
                Animated.spring(pointerDragY, {
                    toValue: 0, useNativeDriver: true,
                    damping: 14, stiffness: 200,
                }).start();
            },
        })
    ).current;

    // ★ displayTime: 探索模式优先，拖拽中显示拖拽时间，否则今天显示当前时间，非今天显示首行动时间
    const fallbackTime = timedActions.length > 0 ? timedActions[0].start_time : '00:00';
    // ★ 优先使用探索时间，或者拖拽针时间，最后是静态默认值
    const displayTime = exploreTimeMins != null 
        ? toTimeStr(exploreTimeMins) 
        : ((isDraggingPointer.current && dragTimeStr) || (isToday ? nowStr : fallbackTime));

    // ★ 非今天日期标签（指针药丸上显示，替代日记提示语）
    const weekDayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const selectedDateLabel = useMemo(() => {
        if (isToday) return null;
        const [, m, d] = selectedDate.split('-');
        const dt = new Date(selectedDate + 'T00:00:00');
        return `${parseInt(m)}/${parseInt(d)} ${weekDayNames[dt.getDay()]}`;
    }, [isToday, selectedDate]);

    const handleMomentSubmit = useCallback((data) => {
        setShowMomentBubble(false);
        onMomentRecord?.({
            ...data,
            // 尝试匹配拖拽时间对应的行动
            actionId: null,
            actionTitle: null,
        });
    }, [onMomentRecord]);

    // ★ 计算指针的 Y 位置
    //   今天：定位到当前时间（timeToY(nowMins)）
    //   非今天：定位到第一个行动顶部（供拖拽时间探索）
    // eslint-disable-next-line react-hooks/exhaustive-deps -- layoutVersion 驱动 ref 数据更新后重算
    const pointerY = useMemo(() => {
        if (timedActions.length === 0) return null; // 无行动时不显示指针
        if (timeAnchors.length === 0) return null;
        // ★ 等待所有锚点完成布局测量后才显示指针（日落被行动覆盖时不在此列）
        const allLayoutsMeasured = timeAnchors.every(
            a => actionLayoutsRef.current[a.id]
        );
        if (!allLayoutsMeasured) return null;

        const firstLayout = actionLayoutsRef.current[timedActions[0]?.id];
        const lastAction = timedActions[timedActions.length - 1];
        const lastLayout = actionLayoutsRef.current[lastAction?.id];

        let y;
        // ★ 探索模式优先：指针跟随 TimeRiver 探索时间
        if (exploreTimeMins != null) {
            y = timeToY(exploreTimeMins);
        } else if (isToday) {
            let nowMins = toMins(nowStr);
            // 解决时空悖论：如果是凌晨 00~04 点，它在物理上属于"今天"日程的末尾
            if (nowMins < 4 * 60) {
                nowMins += 24 * 60;
            }
            y = timeToY(nowMins);
        } else {
            // 非今天：指针固定在第一个行动位置（跳过日出锚点）
            const firstAction = timeAnchors.find(a => a.id !== '__sunrise__' && a.id !== '__sunset__');
            if (!firstAction) return null;
            y = timeToY(firstAction.startMins);
        }

        // ★ 不再钳位到色条边界！
        //   timeToY 函数内部已经保证了 [00:00, 23:59] 严格映射到 [0, containerHeight] 范围内。
        //   保留自然位置，让指针可以停留在行动前后的间隙区域（如 15:07 应该悬浮在 18:00 行动上方）
        return y;
    }, [isToday, nowStr, timedActions, timeAnchors, timeToY, layoutVersion, exploreTimeMins]);

    // ── 呼吸灯动画 ──
    const pulseAnim = useRef(new Animated.Value(0.2)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 0.6, duration: 1500, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 0.2, duration: 1500, useNativeDriver: true })
            ])
        ).start();
    }, [pulseAnim]);

    // ★ Ref-Sync: pointerY 供 PanResponder 读取
    useEffect(() => { pointerYRef.current = pointerY ?? 0; }, [pointerY]);

    // ★ 自动模式：非拖拽时，将当前时间进度同步到 TimeRiver
    useEffect(() => {
        if (!isDraggingPointer.current && isToday && pointerY !== null) {
            const nowMins = toMins(nowStr);
            onTimeProgressChange?.(nowMins / 1440);
        }
    }, [nowStr, isToday, pointerY, onTimeProgressChange]);

    // ★ 切换日期时重置拖拽偏移，防止上次拖拽的 translateY 残留
    const prevDateRef = useRef(selectedDate);
    useEffect(() => {
        if (selectedDate !== prevDateRef.current) {
            prevDateRef.current = selectedDate;
            pointerDragY.setValue(0);
            setDragTimeStr(null);
        }
    }, [selectedDate]);

    // 預計算 timed 元素（含「間」動態間距 + 呼吸感軸線）
    const timedElements = useMemo(() => {
        const elements = [];
        const sunTimes = getSunTimes();

        // ── 日出锚点（参与指针时间映射）──
        const sunriseState = illuminationEnabled
            ? getNodeState(sunTimes.sunriseMins, effectiveMins)
            : 'past';
        const sunriseDotOpacity = sunriseState === 'future' ? 0.35 : 1.0;
        elements.push(
            <View key="sunrise"
                onLayout={(e) => handlePointerLayout('__sunrise__', e.nativeEvent.layout)}
                style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <View style={{ width: 52, alignItems: 'flex-end', paddingRight: 12 }}>
                    <Text style={{ fontSize: 10, color: '#C7C7CC', fontVariant: ['tabular-nums'], fontWeight: '500', opacity: sunriseDotOpacity }}>
                        {sunTimes.sunrise}
                    </Text>
                </View>
                <View style={{ width: 20, alignItems: 'center' }}>
                    <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#E8E0D0', opacity: sunriseDotOpacity }} />
                </View>
                <View style={{ paddingLeft: 12 }}>
                    <Text style={{ fontSize: 10, color: '#D1D1D6', letterSpacing: 0.5, fontWeight: '500', opacity: sunriseDotOpacity }}>
                        日出
                    </Text>
                </View>
            </View>
        );

        // ── 日出后→第一个行动间隙虚线 ──
        if (timedActions.length > 0) {
            const firstStart = toMins(timedActions[0].start_time);
            const preSpacerH = Math.max(16, Math.min(32, maSpacing(firstStart)));
            elements.push(
                <View key="pre-spacer" style={{ flexDirection: 'row', height: preSpacerH }}>
                    <View style={{ width: 52 }} />
                    <View style={{ width: 20, alignItems: 'center' }}>
                        <View style={{
                            flex: 1, width: 0, borderLeftWidth: 1.5,
                            borderLeftColor: '#E0E0E4', borderStyle: 'dashed',
                        }} />
                    </View>
                    <View style={{ flex: 1 }} />
                </View>
            );
        }

        // 判断日落插入位置
        const sunsetInsertIdx = (() => {
            for (let i = timedActions.length - 1; i >= 0; i--) {
                if (getEndMins(timedActions[i]) <= sunTimes.sunsetMins) return i;
            }
            // 所有行动都在日落后 → 日落插在最后一个行动之后
            return timedActions.length - 1;
        })();

        timedActions.forEach((a, i) => {
            // ── 間 (Ma)：行動之間的動態間距 → 呼吸軸線虛線段 ──
            if (i > 0) {
                const prevAction = timedActions[i - 1];
                const prevEndMins = getEndMins(prevAction);
                const currStartMins = toMins(a.start_time);
                const gapMinutes = Math.max(0, currStartMins - prevEndMins);

                const spacing = maSpacing(gapMinutes);

                // ≥60min 的間隙顯示時間標注
                const showLabel = gapMinutes >= 60;
                const labelText = gapMinutes >= 120
                    ? `${Math.round(gapMinutes / 60)}h`
                    : `${gapMinutes}min`;

                elements.push(
                    <View
                        key={`ma-${prevAction.id}-${a.id}`}
                        style={{
                            flexDirection: 'row',
                            height: Math.max(spacing, showLabel ? 24 : spacing),
                            position: 'relative',
                        }}
                    >
                        {/* 空白时间列 */}
                        <View style={{ width: 52 }} />
                        {/* 轴线间隙段：虚线 */}
                        <View style={{ width: 20, alignItems: 'center' }}>
                            <View style={{
                                flex: 1, width: 0, borderLeftWidth: 1.5,
                                borderLeftColor: '#E0E0E4', borderStyle: 'dashed',
                            }} />
                        </View>
                        <View style={{ flex: 1 }} />
                        {/* 间隙标注（绝对居中压在虚线上） */}
                        {showLabel && (
                            <View style={{
                                position: 'absolute',
                                left: 52, width: 20,
                                top: 0, bottom: 0,
                                justifyContent: 'center', alignItems: 'center',
                            }}>
                                <Text style={{
                                    fontSize: 9, color: '#D1D1D6',
                                    fontVariant: ['tabular-nums'], letterSpacing: 0.5,
                                    backgroundColor: ac?.isDark ? '#1C1C1E' : '#FFFFFF',
                                    paddingHorizontal: 3, fontWeight: '500',
                                }}>
                                    {labelText}
                                </Text>
                            </View>
                        )}
                    </View>
                );
            }

            // ★ 照亮状态：意识光束驱动（SKILL: 轴点照亮 + 卡片响应）
            const actionStartMins = toMins(a.start_time);
            const actionEndMins = getEndMins(a);
            const illuminationState = illuminationEnabled
                ? getNodeState(actionStartMins, effectiveMins, actionStartMins, actionEndMins)
                : 'past'; // 非今天初始 → 全亮，无分区

            elements.push(
                <TidalEnergyRow
                    key={a.id}
                    action={a}
                    illuminationState={illuminationState}
                    showTimelineTop={i > 0}
                    showTimelineBottom={i < timedActions.length - 1}
                    onPress={onOpenPlanDetail}
                    onEnergyFill={onEnergyFill}
                    calcDuration={calcDuration}
                    selectedDate={selectedDate}
                    onScrollLock={onScrollLock}
                    onCancelCheckIn={onCancelCheckIn}
                    linkedThoughts={actionThoughtsMap[a.id]}
                    onThoughtPress={onThoughtPress}
                    onPointerLayout={handlePointerLayout}
                />
            );

            // ── 日落锚点：插入在最后一个日间行动之后 ──
            if (i === sunsetInsertIdx) {
                elements.push(
                    <View key="sunset-gap" style={{ flexDirection: 'row', height: 12 }}>
                        <View style={{ width: 52 }} />
                        <View style={{ width: 20, alignItems: 'center' }}>
                            <View style={{
                                flex: 1, width: 0, borderLeftWidth: 1.5,
                                borderLeftColor: '#E0E0E4', borderStyle: 'dashed',
                            }} />
                        </View>
                        <View style={{ flex: 1 }} />
                    </View>,
                    <View key="sunset"
                        onLayout={(e) => handlePointerLayout('__sunset__', e.nativeEvent.layout)}
                        style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                        {(() => {
                            const sunTimes2 = getSunTimes();
                            const sunsetState = illuminationEnabled
                                ? getNodeState(sunTimes2.sunsetMins, effectiveMins)
                                : 'past';
                            const sunsetDotOpacity = sunsetState === 'future' ? 0.35 : 1.0;
                            return (<>
                                <View style={{ width: 52, alignItems: 'flex-end', paddingRight: 12 }}>
                                    <Text style={{ fontSize: 10, color: '#C7C7CC', fontVariant: ['tabular-nums'], fontWeight: '500', opacity: sunsetDotOpacity }}>
                                        {sunTimes.sunset}
                                    </Text>
                                </View>
                                <View style={{ width: 20, alignItems: 'center' }}>
                                    <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#D8D0E4', opacity: sunsetDotOpacity }} />
                                </View>
                                <View style={{ paddingLeft: 12 }}>
                                    <Text style={{ fontSize: 10, color: '#D1D1D6', letterSpacing: 0.5, fontWeight: '500', opacity: sunsetDotOpacity }}>
                                        日落
                                    </Text>
                                </View>
                            </>);
                        })()}
                    </View>
                );
            }
        });

        // ── 无行动时也显示日落 ──
        if (timedActions.length === 0) {
            const sunsetStateNoAction = illuminationEnabled
                ? getNodeState(sunTimes.sunsetMins, effectiveMins)
                : 'past';
            const sunsetOpacityNoAction = sunsetStateNoAction === 'future' ? 0.35 : 1.0;
            elements.push(
                <View key="sunset"
                    onLayout={(e) => handlePointerLayout('__sunset__', e.nativeEvent.layout)}
                    style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 4 }}>
                    <View style={{ width: 52, alignItems: 'flex-end', paddingRight: 12 }}>
                        <Text style={{ fontSize: 10, color: '#C7C7CC', fontVariant: ['tabular-nums'], fontWeight: '500', opacity: sunsetOpacityNoAction }}>
                            {sunTimes.sunset}
                        </Text>
                    </View>
                    <View style={{ width: 20, alignItems: 'center' }}>
                        <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#D8D0E4', opacity: sunsetOpacityNoAction }} />
                    </View>
                    <View style={{ paddingLeft: 12 }}>
                        <Text style={{ fontSize: 10, color: '#D1D1D6', letterSpacing: 0.5, fontWeight: '500', opacity: sunsetOpacityNoAction }}>
                            日落
                        </Text>
                    </View>
                </View>
            );
        }

        // ── 行动后渐隐虚线（日落→黄昏）── ★ 动态高度，给指针足够的物理空间 ──
        if (timedActions.length > 0) {
            // ★ 后日落区高度：今天时间越晚 → 空间越大，让指针能可视化移动
            const postSpacerH = (() => {
                if (!isToday) return 20;
                const nowMins = toMins(nowStr);
                const sunsetMins = sunTimes.sunsetMins;
                if (nowMins <= sunsetMins) return 20;
                // 日落后每小时增加 16px，最大 100px
                const hoursAfterSunset = (nowMins - sunsetMins) / 60;
                return Math.min(100, 20 + Math.round(hoursAfterSunset * 16));
            })();
            elements.push(
                <View key="post-spacer" style={{ flexDirection: 'row', height: postSpacerH }}>
                    <View style={{ width: 52 }} />
                    <View style={{ width: 20, alignItems: 'center' }}>
                        <View style={{
                            flex: 1, width: 0, borderLeftWidth: 1.5,
                            borderLeftColor: '#E0E0E4', borderStyle: 'dashed',
                            opacity: 0.5,
                        }} />
                    </View>
                    <View style={{ flex: 1 }} />
                </View>
            );
        }

        return elements;
    }, [timedActions, isToday, currentIdx, nowStr, ac,
        onOpenPlanDetail, onEnergyFill, calcDuration, selectedDate, onScrollLock,
        onCancelCheckIn, onThoughtPress, actionThoughtsMap, handlePointerLayout]);

    // 日记预览文本
    const diaryPreview = useMemo(() => {
        return todayDiary?.content?.replace(/<[^>]*>/g, '').trim().substring(0, 30);
    }, [todayDiary]);

    return (
        <>
            {/* 内容区域（卡片包裹已移至 DaseinView 层，统一包裹 TidalFlow + LinkedThoughts） */}
            <View style={{ paddingHorizontal: 0 }}>
            <View style={[styles.sectionHeaderRow, { paddingHorizontal: 0, marginTop: 0 }]}>
                {/* ── 标题区（淡出→切换内容→淡入） ── */}
                <Animated.View style={{ opacity: titleFade, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 }}>
                    {displayedTitle === '当下' ? (
                        <>
                            <Bounceable onPress={toggleDaseinView} hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}>
                                <Text style={[styles.sectionTitle, { color: ac?.text1 || '#111111' }]}>当下</Text>
                            </Bounceable>
                            <Bounceable onPress={onStartFocus} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="hourglass-outline" size={20} color="#AEAEB2" />
                            </Bounceable>
                        </>
                    ) : displayedTitle === '朝向' ? (
                        <>
                            <Bounceable onPress={toggleDaseinView} hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}>
                                <Text style={[styles.sectionTitle, { color: ac?.text1 || '#111111' }]}>朝向</Text>
                            </Bounceable>
                            <Ionicons name="eye-outline" size={14} color="#AEAEB2" />
                        </>
                    ) : (
                        <Text style={[styles.sectionTitle, { color: ac?.text1 || '#111111' }]}>{displayedTitle}</Text>
                    )}
                </Animated.View>
                {/* ── 工具栏：只在「当下」显示（朝向是「看」的空间，不是「做」的工具）── */}
                {!isDaseinView ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                        <Bounceable onPress={onDiaryPress} hitSlop={{top:10,bottom:10,left:10,right:10}}><Ionicons name="book-outline" size={22} color={ac.text1} /></Bounceable>
                        <Bounceable onPress={onAdd} hitSlop={{top:10,bottom:10,left:10,right:10}}><Ionicons name="add" size={24} color={ac.text1} /></Bounceable>
                    </View>
                ) : (
                    /* ── 朝向视角：规划全景入口 ── */
                    <Bounceable onPress={onNavigatePlanning} hitSlop={{top:10,bottom:10,left:10,right:10}}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Ionicons name="compass-outline" size={20} color={ac.text2} />
                            <Text style={{ fontSize: 12, color: ac.text3, letterSpacing: -0.2 }}>全景</Text>
                        </View>
                    </Bounceable>
                )}
            </View>

            <View>
                <View style={{ marginBottom: 6, position: 'relative' }}>
                    {selectedActions.length > 0 ? (
                        isDaseinView ? (
                            /* ★ 此在视角：按愿景分组 */
                            <>
                            {/* ★ 灵犀洞察（愿景占比文案）— 朝向视角专属 */}
                            {lingxiText?.text && (
                                <View style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 6,
                                    marginBottom: 12,
                                    paddingHorizontal: 2,
                                }}>
                                    <Ionicons name="sparkles" size={14} color={ac?.text3 || '#AEAEB2'} />
                                    <Text style={{
                                        fontSize: 12,
                                        color: ac?.text2 || '#8E8E93',
                                        letterSpacing: -0.2,
                                        flex: 1,
                                        lineHeight: 18,
                                    }} numberOfLines={2}>{lingxiText.text}</Text>
                                </View>
                            )}
                            <View>
                                {(() => {
                                    // 预计算所有行动的总分钟数（用于百分比）
                                    const allMins = selectedActions.reduce((sum, a) => {
                                        if (!a.start_time || !a.end_time) return sum;
                                        return sum + Math.max(0, toMins(a.end_time) - toMins(a.start_time));
                                    }, 0);

                                    return daseinGroups.map((group, gi) => {
                                        // 该组的总分钟数
                                        const groupMins = group.actions.reduce((sum, a) => {
                                            if (!a.start_time || !a.end_time) return sum;
                                            return sum + Math.max(0, toMins(a.end_time) - toMins(a.start_time));
                                        }, 0);
                                        const pct = allMins > 0 ? Math.round((groupMins / allMins) * 100) : 0;
                                        const h = Math.floor(groupMins / 60);
                                        const m = groupMins % 60;
                                        const timeStr = h > 0
                                            ? (m > 0 ? `${h}h${m}m` : `${h}h`)
                                            : (m > 0 ? `${m}m` : '');

                                        return (
                                    <View key={group.id} style={{ marginBottom: gi < daseinGroups.length - 1 ? 16 : 0 }}>
                                        {/* 愿景标题 */}
                                        <View style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            marginBottom: 2,
                                            paddingHorizontal: 2,
                                        }}>
                                            <View style={{
                                                width: 3,
                                                height: 16,
                                                borderRadius: 1.5,
                                                backgroundColor: group.id !== '__none__'
                                                    ? (group.soul?.color || '#007AFF')
                                                    : '#D1D1D6',
                                                marginRight: 8,
                                            }} />
                                            <Text style={{
                                                fontSize: 13,
                                                fontWeight: '600',
                                                color: group.id !== '__none__' ? (ac?.text1 || '#1C1C1E') : (ac?.text3 || '#AEAEB2'),
                                                letterSpacing: -0.2,
                                                flex: 1,
                                            }}>
                                                {group.id !== '__none__'
                                                    ? `→ ${group.title}`
                                                    : '→ 自由生长'}
                                            </Text>
                                            <View style={{
                                                backgroundColor: group.id !== '__none__'
                                                    ? `${group.soul?.color || '#007AFF'}15`
                                                    : (ac?.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'),
                                                borderRadius: 8,
                                                paddingHorizontal: 6,
                                                paddingVertical: 1,
                                            }}>
                                                <Text style={{
                                                    fontSize: 10,
                                                    fontWeight: '700',
                                                     color: group.id !== '__none__'
                                                        ? (group.soul?.color || '#007AFF')
                                                        : (ac?.text3 || '#AEAEB2'),
                                                    fontVariant: ['tabular-nums'],
                                                }}>
                                                    {group.actions.length}
                                                </Text>
                                            </View>
                                        </View>
                                        {/* ── 时间占比叙事 / 自由生长注解 ── */}
                                        {group.id !== '__none__' ? (
                                            timeStr !== '' && (
                                                <Text style={{
                                                    fontSize: 10,
                                                    color: ac?.text3 || '#C7C7CC',
                                                    letterSpacing: 0.3,
                                                    paddingLeft: 13,
                                                    marginBottom: 6,
                                                    fontVariant: ['tabular-nums'],
                                                }}>
                                                    今天 {timeStr} · 占你 {pct}% 的存在
                                                </Text>
                                            )
                                        ) : (
                                            <Text style={{
                                                fontSize: 10,
                                                color: ac?.text3 || '#C7C7CC',
                                                letterSpacing: 0.3,
                                                paddingLeft: 13,
                                                marginBottom: 6,
                                                fontStyle: 'italic',
                                            }}>
                                                不急着命名，让方向从行动中自己长出来
                                            </Text>
                                        )}
                                        {/* 该愿景下的行动 */}
                                        {group.actions.map(a => renderAction(a))}
                                    </View>
                                        );
                                    });
                                })()}
                            </View>


                            </>
                        ) : (
                        /* ★ 当下视角：时间轴（原有逻辑） */
                        <>
                            {/* ★ 整体容器卡片：包裹所有行动 + 指针 */}
                            <View style={[styles.actionsContainer, ac?.isDark && {
                                backgroundColor: ac.glassBg,
                                borderColor: ac.cardBorder,
                                shadowColor: ac.shadow,
                                shadowOpacity: ac.shadowOpacity,
                            }]}>
                            <View style={{ position: 'relative', overflow: 'visible' }} onLayout={handleContainerLayout}>
                                {timedElements}

                                {/* ★ 意识指针横线 — 所有日期都显示，绝对定位 */}
                                {pointerY !== null && (
                                    <Animated.View
                                        style={[
                                            tidalStyles.nowOverlayRow,
                                            {
                                                position: 'absolute',
                                                top: pointerY,
                                                marginTop: -18, // ★ 抵消 height: 36 的一半，让横线严格居中于 pointerY
                                                left: 0,
                                                right: 0,
                                                zIndex: 20,
                                                flexDirection: 'row',
                                                transform: [{ translateY: pointerTranslateY }],
                                            },
                                        ]}
                                        {...pointerPanResponder.panHandlers}
                                    >
                                        {/* \u2605 \u547c\u5438\u706f\u91d1\u8272\u5706\u70b9(\u5bf9\u9f50 timelineCol \u4e2d\u5fc3) + \u6781\u7ec6\u91d1\u7ebf */}
                                        <Animated.View style={[tidalStyles.nowDotGlowOuter, { opacity: pulseAnim }]}>
                                            <View style={tidalStyles.nowDotGlowInner} />
                                        </Animated.View>
                                        <View style={tidalStyles.nowOverlayLine} />
                                        
                                        {/* 右侧药丸：时间 + 日记预览 — 悬浮感 BlurView + Rim Light */}
                                        <Bounceable
                                            onPress={onDiaryPress}
                                            style={{ overflow: 'visible' }}
                                        >
                                            <View style={tidalStyles.nowPillWrapper}>
                                                <BlurView intensity={30} tint="light" style={tidalStyles.nowPillInner}>
                                                    <Text style={tidalStyles.nowPillTime}>{displayTime}</Text>
                                                    <Text
                                                        style={isToday
                                                            ? (diaryPreview ? tidalStyles.nowPillDiaryText : tidalStyles.nowPillDiaryHint)
                                                            : tidalStyles.nowPillDiaryHint
                                                        }
                                                        numberOfLines={1}
                                                    >
                                                        {isToday ? (diaryPreview || diaryHintText) : (selectedDateLabel || '')}
                                                    </Text>
                                                    {isToday && (
                                                        <Ionicons name="chevron-forward" size={10} color="rgba(212, 150, 10, 0.5)" style={{ marginLeft: 4 }} />
                                                    )}
                                                </BlurView>
                                            </View>
                                        </Bounceable>
                                    </Animated.View>
                                )}
                            </View>
                            </View>

                            {/* ── 不定时行动（待办）── */}
                            {untimedActions.length > 0 && (
                                <View style={[styles.actionsContainer, { marginTop: 24 }, ac?.isDark && {
                                    backgroundColor: ac.glassBg,
                                    borderColor: ac.cardBorder,
                                    shadowColor: ac.shadow,
                                    shadowOpacity: ac.shadowOpacity,
                                }]}>
                                    {untimedActions.map((a, i) => (
                                        <React.Fragment key={a.id}>
                                            {i > 0 && <View style={styles.actionDivider} />}
                                            <TidalEnergyRow
                                                action={a}
                                                isPast={false}
                                                isCurrent={false}
                                                showTimelineTop={false}
                                                showTimelineBottom={false}
                                                onPress={onOpenPlanDetail}
                                                onEnergyFill={onEnergyFill}
                                                calcDuration={calcDuration}
                                                selectedDate={selectedDate}
                                                onScrollLock={onScrollLock}
                                                onCancelCheckIn={onCancelCheckIn}
                                                linkedThoughts={actionThoughtsMap[a.id]}
                                                onThoughtPress={onThoughtPress}
                                            />
                                        </React.Fragment>
                                    ))}
                                </View>
                            )}


                        </>
                        )
                    ) : (
                        <View style={[styles.emptyCard, ac?.isDark && {
                            backgroundColor: ac.glassBg,
                            borderColor: ac.cardBorder,
                        }]}>
                            <View style={[styles.emptyIconWrap, ac?.isDark && { backgroundColor: 'rgba(255,255,255,0.06)' }]}>
                                <Ionicons name="planet-outline" size={32} color={ac?.isDark ? '#636366' : '#A1A1AA'} />
                            </View>
                            <Text style={[styles.emptyTitle, { color: ac?.text1 || '#111111' }]}>今日无事，好好休息</Text>
                            <Text style={[styles.emptySubtitle, { color: ac?.text2 || '#8E8E93' }]}>从一件小事开始。一棵树也是从一颗种子长出来的。</Text>
                            <Bounceable onPress={onAdd} scaleTo={0.95} style={[styles.emptyCtaBtn, ac?.isDark && { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                                <Text style={styles.emptyCtaText}>+ 安排行动</Text>
                            </Bounceable>
                            {isSelectedToday && (
                                <Bounceable
                                    onPress={onDiaryPress}
                                   
                                    style={tidalStyles.emptyDiaryRow}
                                >
                                    <Ionicons name="pencil-outline" size={13} color={ac?.text2 || '#3C3C43'} />
                                    <Text style={tidalStyles.nowDiaryHint}>{diaryHintText}</Text>
                                    <Ionicons name="chevron-forward" size={12} color={ac?.text2 || '#3C3C43'} />
                                </Bounceable>
                            )}
                        </View>
                    )}
            </View>
            </View>
            </View>

            {/* ── MomentBubble: 拖拽释放后弹出的轻量录入 ── */}
            <MomentBubble
                visible={showMomentBubble}
                timePoint={dragTimeRef.current || nowStr}
                onSubmit={handleMomentSubmit}
                onDismiss={() => setShowMomentBubble(false)}
            />
        </>
    );
});

export default TidalFlowSection;
