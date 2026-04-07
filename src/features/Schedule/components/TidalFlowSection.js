/**
 * TidalFlowSection.js — 「当下」区块（编排层）
 *
 * 从 DaseinView.js 提取，是此在空间（DaseinView）的核心渲染区块。
 *
 * ═══════════════════════════════════════════════════════════════
 * 架构
 * ═══════════════════════════════════════════════════════════════
 *
 * 拆分为 4 个文件：
 *   BreathingTimeline.constants.js — 设计 Token + 纯函数
 *   usePointerSystem.js            — 指针状态 + 手势 + 映射
 *   NowPointerOverlay.js           — 指针 UI（圆点+线+药丸）
 *   TidalFlowSection.js（本文件）  — 编排层
 *
 * ═══════════════════════════════════════════════════════════════
 * 设计哲学
 * ═══════════════════════════════════════════════════════════════
 *
 * 产品哲学：「此在空间真正在做的事情是：陪你走完一天从
 *            被活过去 到 被看见了 的那段路。」
 *
 * ── 「当下 ↔ 朝向」视角切换 ──
 *   当下（默认）：行动按时间轴排列 → 回答「我此刻在做什么」
 *   朝向：同样的行动按愿景分组 → 回答「这些事正带我去哪里」
 *
 * ── 間 (Ma) —— 行动之间的动态间距 ──
 *   间距公式：2 + 8·log₂(gap+1)，对数曲线符合人对时间的心理感知
 *
 * v6: 架构拆分 — 指针系统提取为独立 hook + 组件
 */

import React, { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { View, Text, Animated, LayoutAnimation } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import DayRecordCard from './DayRecordCard';
import styles, { tidalStyles } from './DaseinView.styles';
import TidalEnergyRow from './TidalEnergyRow';
import Bounceable from '@shared/components/ui/Bounceable';
import MomentBubble from './MomentBubble';
import getSunTimes from '@shared/utils/sunTimes';
import {
    toMins, toTimeStr, getEndMins,
    maSpacing,
    RAIL_W,
} from './breathing-timeline/BreathingTimeline.constants';
import { timeToY } from './breathing-timeline/timeMapping';
import usePointerSystem from './breathing-timeline/usePointerSystem';
import NowPointerOverlay from './breathing-timeline/NowPointerOverlay';

const weekDayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const TidalFlowSection = React.memo(({
    selectedActions,
    timedActions,
    untimedActions,
    selectedDate,
    todayStr,
    nowStr,
    todayDiary,
    todayThoughts = [],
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
    onDiarySaved,
    onThoughtSaved,
    onThoughtPress,
    onMomentRecord,
    onViewMoment,
    onCapsuleCapture,
    onStartFocus,
    onAdd,
    onPileSettings,
    isDaseinView = false,
    onToggleDaseinView,
    onNavigatePlanning,
    onTimeProgressChange,
    renderAction,

    exploreTimeMins,
    exploreLabel,
    todayMoments = [],
    ac,
}) => {
    const isToday = selectedDate === todayStr;

    // ── 日记/想法面板开关 + 渐入渐出动画 ──
    const [isDiaryView, setIsDiaryView] = useState(false);
    const [recordCardTab, setRecordCardTab] = useState('diary');
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // 关闭：1→0 后卸载
    const toggleDiaryView = useCallback(() => {
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
        }).start(() => setIsDiaryView(false));
    }, [fadeAnim]);

    // 打开日记Tab：挂载 → 0→1
    const openDiaryTab = useCallback(() => {
        fadeAnim.setValue(0);
        setRecordCardTab('diary');
        setIsDiaryView(true);
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    }, [fadeAnim]);

    // 打开想法Tab：挂载 → 0→1
    const openThoughtsTab = useCallback(() => {
        fadeAnim.setValue(0);
        setRecordCardTab('thoughts');
        setIsDiaryView(true);
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    }, [fadeAnim]);

    // ★ Ref 桥接：onPointerTap 依赖 capsuleState
    const handlePointerTapRef = useRef(null);
    const handlePointerTapStable = useCallback(() => {
        handlePointerTapRef.current?.();
    }, []);

    // ================================================================
    // ★ 指针系统（精简版：仅位置 + 手势）
    // ================================================================
    const {
        pointerY,
        effectiveMins,
        dragTimeStr,
        pointerDragY,
        handlePointerLayout,
        handleContainerLayout,
        pointerPanResponder,
        dragTimeRef,
        anchors,
        nowMins,
    } = usePointerSystem({
        timedActions,
        nowStr,
        isToday,
        exploreTimeMins,
        onScrollLock,
        onPointerTap: handlePointerTapStable,
        onTimeProgressChange,
    });

    // ================================================================
    // ★ 从 usePointerSystem 移出的业务逻辑
    // ================================================================

    // 当前行动索引
    const currentIdx = useMemo(() => {
        if (!isToday) return -1;
        const nm = toMins(nowStr);
        return timedActions.findIndex(a => {
            const s = toMins(a.start_time);
            const e = getEndMins(a);
            return nm >= s && nm < e;
        });
    }, [isToday, nowStr, timedActions]);

    // displayTime — 胶囊时间显示
    const fallbackTime = timedActions.length > 0 ? timedActions[0].start_time : nowStr;
    const displayTime = (exploreTimeMins != null && exploreTimeMins > 0)
        ? toTimeStr(exploreTimeMins)
        : (dragTimeStr || (isToday ? nowStr : fallbackTime));

    // selectedDateLabel
    const selectedDateLabel = useMemo(() => {
        if (isToday) return null;
        const [, m, d] = selectedDate.split('-');
        const dt = new Date(selectedDate + 'T00:00:00');
        return `${parseInt(m)}/${parseInt(d)} ${weekDayNames[dt.getDay()]}`;
    }, [isToday, selectedDate]);

    // sunriseY / sunsetY
    const sunriseY = useMemo(() => {
        if (!anchors) return null;
        const y = timeToY(getSunTimes().sunriseMins, anchors, 0, nowMins);
        return y > 0 ? y : null;
    }, [anchors, nowMins]);

    const sunsetY = useMemo(() => {
        if (!anchors) return null;
        const y = timeToY(getSunTimes().sunsetMins, anchors, 0, nowMins);
        return y > 0 ? y : null;
    }, [anchors, nowMins]);

    // momentBubble
    const [showMomentBubble, setShowMomentBubble] = useState(false);

    const handleMomentSubmit = useCallback((data) => {
        setShowMomentBubble(false);
        onMomentRecord?.({
            ...data,
            actionId: null,
            actionTitle: null,
        });
    }, [onMomentRecord]);

    // shouldHint — 指针提示动画
    const shouldHint = isToday && currentIdx >= 0;

    // ── 黄昏：今日所有定时行动已成过去 ──
    const isDusk = useMemo(() => {
        if (!isToday || timedActions.length === 0) return false;
        const lastAction = timedActions[timedActions.length - 1];
        const lastEndMins = getEndMins(lastAction);
        const [nh, nm] = nowStr.split(':').map(Number);
        return (nh * 60 + nm) > lastEndMins;
    }, [isToday, timedActions, nowStr]);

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
    // ★ timedElements — 时间轴分段渲染
    // ================================================================
    const timedElements = useMemo(() => {
        const elements = [];
        const sunTimes = getSunTimes();
        const { sunriseMins, sunsetMins } = sunTimes;

        // 自然标记已改为容器层 absolute 覆盖渲染，此处不再嵌入 spacer/gap

        // ── pre-spacer：第一个行动之前的时间段 ──
        if (timedActions.length > 0) {
            const firstStart = toMins(timedActions[0].start_time);
            const preSpacerH = Math.max(16, Math.min(28, maSpacing(firstStart)));
            elements.push(
                <View key="pre-spacer" style={{ flexDirection: 'row', height: preSpacerH }}>
                    <View style={{ width: RAIL_W, alignSelf: 'stretch', position: 'relative' }}>
                        <View style={{ position: 'absolute', top: 0, bottom: 0, right: 1, width: 6, borderRadius: 3, backgroundColor: '#9E9A94', opacity: 0.12 }} />
                        <View style={{ position: 'absolute', top: 0, bottom: 0, right: 3, width: 1.5, borderRadius: 1, backgroundColor: '#8A8680', opacity: 0.7 }} />
                    </View>
                    <View style={{ flex: 1 }} />
                </View>
            );
        }

        timedActions.forEach((a, i) => {
            // ── Ma 間距 ──
            if (i > 0) {
                const prevAction    = timedActions[i - 1];
                const prevEndMins   = getEndMins(prevAction);
                const currStartMins = toMins(a.start_time);
                const gapMinutes    = Math.max(0, currStartMins - prevEndMins);
                const spacing       = maSpacing(gapMinutes);
                const gaph = spacing;

                elements.push(
                    <View
                        key={`ma-${prevAction.id}-${a.id}`}
                        style={{ flexDirection: 'row', height: gaph, position: 'relative' }}
                    >
                        <View style={{ width: RAIL_W, alignSelf: 'stretch', position: 'relative' }}>
                            <View style={{ position: 'absolute', top: 0, bottom: 0, right: 1, width: 6, borderRadius: 3, backgroundColor: '#9E9A94', opacity: 0.12 }} />
                            <View style={{ position: 'absolute', top: 0, bottom: 0, right: 3, width: 1.5, borderRadius: 1, backgroundColor: '#8A8680', opacity: 0.7 }} />
                        </View>
                        <View style={{ flex: 1 }} />
                    </View>
                );
            }

            elements.push(
                <TidalEnergyRow
                    key={a.id}
                    action={a}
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
        });

        // ── post-spacer：最后一个行动之后（对称 pre-spacer）──
        if (timedActions.length > 0) {
            const lastEndMins = getEndMins(timedActions[timedActions.length - 1]);
            const postGapMins = Math.max(0, 1439 - lastEndMins);
            const postSpacerH = Math.max(16, Math.min(28, maSpacing(postGapMins)));
            elements.push(
                <View key="post-spacer" style={{ flexDirection: 'row', height: postSpacerH }}>
                    <View style={{ width: RAIL_W, alignSelf: 'stretch', position: 'relative' }}>
                        <View style={{ position: 'absolute', top: 0, bottom: 0, right: 1, width: 6, borderRadius: 3, backgroundColor: '#9E9A94', opacity: 0.12 }} />
                        <View style={{ position: 'absolute', top: 0, bottom: 0, right: 3, width: 1.5, borderRadius: 1, backgroundColor: '#8A8680', opacity: 0.7 }} />
                    </View>
                    <View style={{ flex: 1 }} />
                </View>
            );
        }

        return elements;
    }, [timedActions, isToday, currentIdx, nowStr, ac,
        onOpenPlanDetail, onEnergyFill, calcDuration, selectedDate, onScrollLock,
        onCancelCheckIn, onThoughtPress, actionThoughtsMap, handlePointerLayout,
        effectiveMins, isToday]);

    // 日记预览文本（strip HTML + Markdown 语法符号）
    // ★ 临近此刻标记：指针在某个 moment ±15分钟内时，胶囊右侧显示该想法
    const nearMoment = useMemo(() => {
        if (todayMoments.length === 0) return null;
        let closest = null;
        let minDiff = Infinity;
        for (const m of todayMoments) {
            const [mh, mm2] = (m.time_point || '00:00').split(':').map(Number);
            const mMins = mh * 60 + mm2;
            const diff = Math.abs(effectiveMins - mMins);
            if (diff <= 15 && diff < minDiff) {
                minDiff = diff;
                closest = m;
            }
        }
        return closest;
    }, [todayMoments, effectiveMins]);

    // ★ 胶囊上下文状态机（SKILL 铁律 #11）
    const capsuleState = useMemo(() => {
        const isDragging = dragTimeStr != null;

        if (!isDragging) {
            // 当下（未拖拽）: 时间 + “记录”
            return { label: '记录想法', mode: 'record', hasDot: false };
        }

        if (nearMoment) {
            // 拖到某时段 · 有想法
            return { label: nearMoment.title, mode: 'viewMoment', hasDot: true };
        }

        // 拖到某时段 · 无想法 → 记录/安排行动
        if (!isToday) {
            const isPastDate = selectedDate < todayStr;
            return { label: isPastDate ? '记录行动' : '安排行动', mode: 'addAction', hasDot: false };
        }

        const nowMins = toMins(nowStr);
        return {
            label: effectiveMins < nowMins ? '记录行动' : '安排行动',
            mode: 'addAction',
            hasDot: false,
        };
    }, [dragTimeStr, nearMoment, isToday, selectedDate, todayStr, effectiveMins, nowStr]);

    // ★ 胶囊点击（Pressable onPress）
    const handleCapsulePress = useCallback(() => {
        if (capsuleState.mode === 'record') {
            openThoughtsTab();
        } else if (capsuleState.mode === 'viewMoment' && nearMoment) {
            onViewMoment?.(nearMoment);
        } else if (capsuleState.mode === 'addAction') {
            onAdd?.({ startTime: displayTime });
        }
    }, [capsuleState.mode, nearMoment, openThoughtsTab, onViewMoment, onAdd, displayTime]);

    // ★ 指针区域点击（PanResponder 非拖拽 tap）—— 复用同一逻辑
    const handlePointerTap = useCallback(() => {
        handleCapsulePress();
    }, [handleCapsulePress]);

    // ★ Ref-Sync: 将最新 handleCapsulePress 写入 ref 桥接
    useEffect(() => {
        handlePointerTapRef.current = handleCapsulePress;
    }, [handleCapsulePress]);

    return (
        <>
            <View style={{ paddingHorizontal: 0 }}>
            <View style={[styles.sectionHeaderRow, { paddingHorizontal: 0, marginTop: 0 }]}>
                {/* ── 标题区 ── */}
                <Animated.View style={{ opacity: titleFade, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 }}>
                    {displayedTitle === '当下' ? (
                        <>
                            <Bounceable onPress={toggleDaseinView} hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}>
                                <Text style={[styles.sectionTitle, { color: ac?.text1 || '#1C1C1E' }]}>当下</Text>
                            </Bounceable>
                            <Bounceable onPress={onStartFocus} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="hourglass-outline" size={20} color="#AEAEB2" />
                            </Bounceable>
                        </>
                    ) : displayedTitle === '朝向' ? (
                        <>
                            <Bounceable onPress={toggleDaseinView} hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}>
                                <Text style={[styles.sectionTitle, { color: ac?.text1 || '#1C1C1E' }]}>朝向</Text>
                            </Bounceable>
                            <Ionicons name="eye-outline" size={14} color="#AEAEB2" />
                        </>
                    ) : (
                        <Text style={[styles.sectionTitle, { color: ac?.text1 || '#1C1C1E' }]}>{displayedTitle}</Text>
                    )}
                </Animated.View>
                {/* ── 工具栏 ── */}
                {!isDaseinView ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Bounceable onPress={openDiaryTab} hitSlop={{top:10,bottom:10,left:10,right:10}}>
                            <MaterialCommunityIcons
                                name={isDiaryView ? 'notebook-edit' : ((diaryHintText && diaryHintText.trim().length > 0) ? 'notebook-edit' : 'notebook-edit-outline')}
                                size={22}
                                color={isDiaryView ? (ac.accent || ac.text1) : ac.text1}
                            />
                        </Bounceable>
                    </View>
                ) : (
                    <Bounceable onPress={onNavigatePlanning} hitSlop={{top:10,bottom:10,left:10,right:10}}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Ionicons name="compass-outline" size={20} color={ac.text2} />
                            <Text style={{ fontSize: 13, color: ac.text3, letterSpacing: -0.2 }}>全景</Text>
                        </View>
                    </Bounceable>
                )}
            </View>

            <View style={{ flex: 1, minHeight: 320 }}>
                {isDiaryView ? (
                    <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
                    <DayRecordCard
                        todayDiary={todayDiary}
                        todayThoughts={todayThoughts}
                        selectedDate={selectedDate}
                        onClose={toggleDiaryView}
                        onDiarySaved={onDiarySaved}
                        onThoughtSaved={onThoughtSaved}
                        onThoughtPress={onThoughtPress}
                        initialTab={recordCardTab}
                        ac={ac}
                    />
                    </Animated.View>
                ) : (
                <View>
                <View style={{ marginBottom: 6, position: 'relative' }}>
                    {selectedActions.length > 0 ? (
                        isDaseinView ? (
                            /* ★ 此在视角：按愿景分组 */
                            <>
                            <View>
                                {(() => {
                                    const allMins = selectedActions.reduce((sum, a) => {
                                        if (!a.start_time || !a.end_time) return sum;
                                        return sum + Math.max(0, toMins(a.end_time) - toMins(a.start_time));
                                    }, 0);

                                    return daseinGroups.map((group, gi) => {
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
                                                    : '#E5E5EA',
                                                marginRight: 8,
                                            }} />
                                            <Text style={{
                                                fontSize: 13,
                                                fontWeight: '600',
                                                color: group.id !== '__none__' ? (ac?.text1 || '#1C1C1E') : (ac?.text3 || '#8E8E93'),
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
                                                        : (ac?.text3 || '#8E8E93'),
                                                    fontVariant: ['tabular-nums'],
                                                }}>
                                                    {group.actions.length}
                                                </Text>
                                            </View>
                                        </View>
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
                                        {group.actions.map(a => renderAction(a))}
                                    </View>
                                        );
                                    });
                                })()}
                            </View>
                            </>
                        ) : (
                        /* ★ 当下视角：时间轴 */
                        <>
                            <View style={[styles.actionsContainer, ac?.isDark && {
                                backgroundColor: ac.glassBg,
                                borderColor: ac.cardBorder,
                                shadowColor: ac.shadow,
                                shadowOpacity: ac.shadowOpacity,
                            }]}>
                            <View style={{ position: 'relative', overflow: 'visible' }} onLayout={handleContainerLayout}>
                                {timedElements}

                                {/* ★ 自然标记：absolute 覆盖层，与 NowPointerOverlay 同层，坐标系一致 */}
                                {(() => {
                                    const _st = getSunTimes();
                                    return [
                                        sunriseY !== null && (() => {
                                            const isPast = isToday && _st.sunriseMins < effectiveMins;
                                            const c = isPast ? '#F2A154' : '#E8E0D0';
                                            return (
                                                <View key="sunrise-marker" pointerEvents="none" style={{ position: 'absolute', top: sunriseY - 4, left: 0, width: RAIL_W, height: 8, overflow: 'visible', zIndex: 10, opacity: isPast ? 1.0 : 0.65 }}>
                                                    <Text style={{ position: 'absolute', right: 11, fontSize: 8, color: isPast ? '#F2A154' : '#B8B5B0', fontVariant: ['tabular-nums'], fontWeight: isPast ? '700' : '400', letterSpacing: 0.2, lineHeight: 8 }}>{_st.sunrise}</Text>
                                                    <View style={{ position: 'absolute', right: 1, top: 1, width: 6, height: 6, borderRadius: 3, borderWidth: isPast ? 0 : 1.5, borderColor: c, backgroundColor: isPast ? c : 'transparent' }} />
                                                </View>
                                            );
                                        })(),
                                        sunsetY !== null && (() => {
                                            const isPast = isToday && _st.sunsetMins < effectiveMins;
                                            const c = isPast ? '#B8A4D2' : '#D8D0E4';
                                            return (
                                                <View key="sunset-marker" pointerEvents="none" style={{ position: 'absolute', top: sunsetY - 4, left: 0, width: RAIL_W, height: 8, overflow: 'visible', zIndex: 10, opacity: isPast ? 1.0 : 0.65 }}>
                                                    <Text style={{ position: 'absolute', right: 11, fontSize: 8, color: isPast ? '#B8A4D2' : '#B8B5B0', fontVariant: ['tabular-nums'], fontWeight: isPast ? '700' : '400', letterSpacing: 0.2, lineHeight: 8 }}>{_st.sunset}</Text>
                                                    <View style={{ position: 'absolute', right: 1, top: 1, width: 6, height: 6, borderRadius: 3, borderWidth: isPast ? 0 : 1.5, borderColor: c, backgroundColor: isPast ? c : 'transparent' }} />
                                                </View>
                                            );
                                        })(),
                                    ].filter(Boolean);
                                })()}

                                {/* ★ 此刻（Moment）○ 点：捕捉想法的时间锚 */}
                                {anchors && todayMoments.map(m => {
                                    const [mh, mm2] = (m.time_point || '00:00').split(':').map(Number);
                                    const mMins = mh * 60 + mm2;
                                    const dotY = timeToY(mMins, anchors, 0, nowMins);
                                    if (!dotY || dotY <= 0) return null;
                                    const isNear = exploreTimeMins !== null
                                        && Math.abs(exploreTimeMins - mMins) <= 15;
                                    return (
                                        <View
                                            key={m.id}
                                            pointerEvents="none"
                                            style={{
                                                position: 'absolute',
                                                top: dotY - 5,
                                                left: 0,
                                                width: RAIL_W,
                                                alignItems: 'flex-end',
                                                paddingRight: 2,
                                                zIndex: 15,
                                                overflow: 'visible',
                                            }}
                                        >
                                            {/* ○ 圆点 */}
                                            <View style={{
                                                width: 6, height: 6, borderRadius: 3,
                                                backgroundColor: isNear ? '#D4960A' : 'transparent',
                                                borderWidth: 1.5,
                                                borderColor: isNear ? '#D4960A' : 'rgba(212,150,10,0.45)',
                                            }} />
                                            {/* 临近时展开内容气泡 */}
                                            {isNear && (
                                                <View style={{
                                                    position: 'absolute',
                                                    left: RAIL_W + 6,
                                                    top: -8,
                                                    backgroundColor: 'rgba(255,249,230,0.97)',
                                                    borderRadius: 10,
                                                    paddingHorizontal: 10,
                                                    paddingVertical: 5,
                                                    maxWidth: 200,
                                                    borderWidth: 1,
                                                    borderColor: 'rgba(212,150,10,0.18)',
                                                    shadowColor: '#D4960A',
                                                    shadowOffset: { width: 0, height: 2 },
                                                    shadowOpacity: 0.12,
                                                    shadowRadius: 6,
                                                }}>
                                                    <Text style={{
                                                        fontSize: 13, color: '#5C3D0A',
                                                        lineHeight: 16,
                                                    }} numberOfLines={2}>
                                                        {m.title || '无题'}
                                                    </Text>
                                                    <Text style={{ fontSize: 10, color: '#B8961A', marginTop: 2 }}>
                                                        {m.time_point}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                    );
                                })}

                                {/* ★ 意识指针 */}
                                <NowPointerOverlay
                                    pointerY={pointerY}
                                    pointerDragY={pointerDragY}
                                    displayTime={displayTime}
                                    selectedDateLabel={selectedDateLabel}
                                    capsuleLabel={capsuleState.label}
                                    capsuleHasDot={capsuleState.hasDot}
                                    onCapsulePress={handleCapsulePress}
                                    onCapture={openThoughtsTab}
                                    panHandlers={pointerPanResponder.panHandlers}
                                    shouldHint={shouldHint}
                                />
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
                                <Ionicons name="planet-outline" size={32} color={ac?.isDark ? '#8E8E93' : '#A1A1AA'} />
                            </View>
                            <Text style={[styles.emptyTitle, { color: ac?.text1 || '#1C1C1E' }]}>今日无事，好好休息</Text>
                            <Text style={[styles.emptySubtitle, { color: ac?.text2 || '#8E8E93' }]}>从一件小事开始。一棵树也是从一颗种子长出来的。</Text>
                            <Bounceable onPress={onAdd} scaleTo={0.95} style={[styles.emptyCtaBtn, ac?.isDark && { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                                <Text style={styles.emptyCtaText}>+ 安排行动</Text>
                            </Bounceable>
                            {isSelectedToday && (
                                <Bounceable
                                    onPress={toggleDiaryView}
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
                )}
            </View>
            </View>

            {/* ── MomentBubble ── */}
            <MomentBubble
                visible={showMomentBubble}
                timePoint={displayTime || nowStr}
                onSubmit={handleMomentSubmit}
                onDismiss={() => setShowMomentBubble(false)}
            />
        </>
    );
});

export default TidalFlowSection;
