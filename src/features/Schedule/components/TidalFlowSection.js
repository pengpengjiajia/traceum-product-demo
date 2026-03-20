/**
 * TidalFlowSection.js — 「当下」区块
 * 从 DaseinView.js 提取，包含：
 *   - 标题行（当下 + 专注按钮 + 添加按钮）
 *   - 定时行动列表（TidalEnergyRow）
 *   - ★ 全天意识指针（NowPointerOverlay）— 可跨行动拖拽滑动
 *   - 独立日记入口（无定时行动时）
 *   - 无时间行动区（随时可做 ActionRow）
 *   - 空状态
 *
 * 【意识指针操作流】
 *   拖拽指针 → 指针跟手移动 + 时间实时更新
 *   拖过行动边界 → 轻触觉反馈(selectionAsync)
 *   松手(拖拽过) → 弹回当前时间位置 + 弹出 MomentBubble
 *   点击(未拖拽) → 打开日记
 *
 * 【PanResponder Ref-Sync 铁律】
 *   所有 PanResponder 回调中读取的 props/state 必须通过 ref 同步，
 *   因为 useRef(PanResponder.create({...})) 只在首次渲染执行一次。
 *
 * v3: Ref-Sync + 纯函数 yToTimeMins 逆映射 + 边界穿越触觉
 */

import React, { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import styles, { tidalStyles } from './DaseinView.styles';
import TidalEnergyRow from './TidalEnergyRow';
import Bounceable from '@shared/components/ui/Bounceable';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
import MomentBubble from './MomentBubble';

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
// ★ 纯函数：Y坐标 → 分钟数（timeToY 的精确逆映射）
//   无闭包依赖，PanResponder 内可安全调用
// ================================================================
const yToTimeMins = (absY, anchorsData, layoutsData) => {
    const anchors = anchorsData.map(a => {
        const layout = layoutsData[a.id];
        return layout ? { ...a, y: layout.y, h: layout.height } : null;
    }).filter(Boolean);

    if (anchors.length === 0) return null;

    // 在第一个行动之前 → 钳位到第一个行动起始
    if (absY <= anchors[0].y) return anchors[0].startMins;

    // 在最后一个行动之后 → 钳位到末行动结束时间
    // （产品哲学：只有安排了行动的时间才有意义，不外推）
    const last = anchors[anchors.length - 1];
    const lastBottom = last.y + last.h;
    if (absY >= lastBottom) {
        return last.endMins;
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

// 根据分钟数判断所在区域 ID（用于边界穿越触觉反馈）
const findZoneForMins = (mins, anchorsData) => {
    for (let i = 0; i < anchorsData.length; i++) {
        if (mins < anchorsData[i].startMins) return `gap_before_${i}`;
        if (mins < anchorsData[i].endMins) return `action_${anchorsData[i].id}`;
    }
    return 'after_last';
};

// 获取指针可滑动的 Y 边界（纯函数，PanResponder 内可安全调用）
const getPointerBounds = (anchorsData, layoutsData) => {
    if (anchorsData.length === 0) return null;
    const firstLayout = layoutsData[anchorsData[0].id];
    const lastLayout = layoutsData[anchorsData[anchorsData.length - 1].id];
    if (!firstLayout || !lastLayout) return null;
    return { minY: firstLayout.y, maxY: lastLayout.y + lastLayout.height };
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
    renderAction,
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

    // ================================================================
    // ★ 全天指针系统
    // ================================================================

    const actionLayoutsRef = useRef({});
    const [layoutVersion, setLayoutVersion] = useState(0); // ★ 触发 pointerY 重算

    const handlePointerLayout = useCallback((actionId, layout) => {
        actionLayoutsRef.current[actionId] = layout;
        // ★ 拖拽期间不触发 pointerY 重算，避免 baseY 跳变导致卡顿
        if (!isDraggingPointer.current) {
            setLayoutVersion(v => v + 1);
        }
    }, []);

    // 构建时间→Y映射的锚点数组 (按时间排序)
    const timeAnchors = useMemo(() => {
        if (timedActions.length === 0) return [];
        return timedActions.map(a => ({
            id: a.id,
            startMins: toMins(a.start_time),
            endMins: getEndMins(a),
        }));
    }, [timedActions]);

    // 时间(mins) → Y坐标(px, 相对于 timedActions容器)
    const timeToY = useCallback((mins) => {
        if (timeAnchors.length === 0) return 0;

        const layouts = actionLayoutsRef.current;

        // 构建带 layout 的锚点
        const anchors = timeAnchors.map(a => {
            const layout = layouts[a.id];
            return layout ? { ...a, y: layout.y, h: layout.height } : null;
        }).filter(Boolean);

        if (anchors.length === 0) return 0;

        // 在第一个行动之前
        if (mins <= anchors[0].startMins) {
            return anchors[0].y;
        }

        // 在最后一个行动之后 → 外推
        const last = anchors[anchors.length - 1];
        if (mins >= last.endMins) {
            // 线性外推：每分钟 = 行高 / 行动时长 的像素
            const pxPerMin = last.h / Math.max(last.endMins - last.startMins, 1);
            return last.y + last.h + (mins - last.endMins) * pxPerMin;
        }

        // 在某个行动的时间范围内
        for (const anchor of anchors) {
            if (mins >= anchor.startMins && mins < anchor.endMins) {
                const progress = (mins - anchor.startMins) / Math.max(anchor.endMins - anchor.startMins, 1);
                return anchor.y + progress * anchor.h;
            }
        }

        // 在两个行动之间 → 线性插值间隙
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
    const dragZoneRef = useRef(null); // 边界穿越触觉追踪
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
    useEffect(() => { nowStrRef.current = nowStr; }, [nowStr]);
    useEffect(() => { timeAnchorsRef.current = timeAnchors; }, [timeAnchors]);
    useEffect(() => { onScrollLockRef.current = onScrollLock; }, [onScrollLock]);
    useEffect(() => { onDiaryPressRef.current = onDiaryPress; }, [onDiaryPress]);
    // pointerYRef 在 pointerY 计算后同步（见下方）

    // ================================================================
    // ★ RNGH Gesture.Pan — manualActivation 立即抢占 ScrollView
    //   activeOffsetY 无法赢得 ScrollView 的阈值竞争
    //   manualActivation(true) + onTouchesDown 立即激活
    //   → ScrollView 的手势识别器自动失败
    // ================================================================
    const pointerGesture = useMemo(() =>
        Gesture.Pan()
            .manualActivation(true)
            .onTouchesDown((_, stateManager) => {
                // ★ 触摸瞬间立即激活，抢在 ScrollView 之前
                stateManager.activate();
            })
            .onStart(() => {
                onScrollLockRef.current?.(true);
                pointerDragY.stopAnimation();
                pointerDragY.setValue(0);
                isDraggingPointer.current = false;   // 等超阈值才设 true
                dragTimeRef.current = null;
                dragZoneRef.current = null;
            })
            .onUpdate((e) => {
                if (Math.abs(e.translationY) > DRAG_THRESHOLD) {
                    if (!isDraggingPointer.current) {
                        isDraggingPointer.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }

                    // ★ 边界钳位
                    const baseY = pointerYRef.current ?? 0;
                    let absY = baseY + e.translationY;
                    const bounds = getPointerBounds(timeAnchorsRef.current, actionLayoutsRef.current);
                    if (bounds) {
                        absY = Math.max(bounds.minY, Math.min(bounds.maxY, absY));
                    }
                    const clampedDy = absY - baseY;
                    pointerDragY.setValue(clampedDy);

                    // ★ 精确时间计算
                    const mins = yToTimeMins(absY, timeAnchorsRef.current, actionLayoutsRef.current);
                    const timeStr = mins !== null ? toTimeStr(mins) : nowStrRef.current;

                    // ★ 边界穿越触觉
                    if (mins !== null) {
                        const zone = findZoneForMins(mins, timeAnchorsRef.current);
                        if (dragZoneRef.current !== null && dragZoneRef.current !== zone) {
                            Haptics.selectionAsync();
                        }
                        dragZoneRef.current = zone;
                    }

                    dragTimeRef.current = timeStr;

                    // ★ rAF 节流
                    if (dragRafId.current) cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = requestAnimationFrame(() => {
                        setDragTimeStr(timeStr);
                    });
                }
            })
            .onEnd(() => {
                if (dragRafId.current) {
                    cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = null;
                }
                onScrollLockRef.current?.(false);

                if (isDraggingPointer.current) {
                    // 拖拽结束 → 弹回 + MomentBubble
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Animated.spring(pointerDragY, {
                        toValue: 0, useNativeDriver: true,
                        damping: 14, stiffness: 200,
                    }).start();
                    setShowMomentBubble(true);
                } else {
                    // 未超阈值 → 当作点击 → 打开日记
                    onDiaryPressRef.current?.();
                }
                isDraggingPointer.current = false;
                dragZoneRef.current = null;
                setDragTimeStr(null);
            })
            .onFinalize(() => {
                // 强制清理（包括手势取消/失败）
                if (isDraggingPointer.current) {
                    onScrollLockRef.current?.(false);
                    isDraggingPointer.current = false;
                    dragZoneRef.current = null;
                    setDragTimeStr(null);
                    if (dragRafId.current) {
                        cancelAnimationFrame(dragRafId.current);
                        dragRafId.current = null;
                    }
                    Animated.spring(pointerDragY, {
                        toValue: 0, useNativeDriver: true,
                        damping: 14, stiffness: 200,
                    }).start();
                }
            }),
    [], );

    const displayTime = dragTimeStr || nowStr;

    const handleMomentSubmit = useCallback((data) => {
        setShowMomentBubble(false);
        onMomentRecord?.({
            ...data,
            // 尝试匹配拖拽时间对应的行动
            actionId: null,
            actionTitle: null,
        });
    }, [onMomentRecord]);

    // 计算指针的 Y 位置
    // eslint-disable-next-line react-hooks/exhaustive-deps -- layoutVersion 驱动 ref 数据更新后重算
    const pointerY = useMemo(() => {
        if (!isToday || timedActions.length === 0) return null;
        const nowMins = toMins(nowStr);
        return timeToY(nowMins);
    }, [isToday, nowStr, timedActions, timeToY, layoutVersion]);

    // ★ Ref-Sync: pointerY 供 PanResponder 读取
    useEffect(() => { pointerYRef.current = pointerY ?? 0; }, [pointerY]);

    // 预计算 timed 元素
    const timedElements = useMemo(() => {
        return timedActions.map((a, i) => {
            const isPast = isToday && (() => {
                if (a.end_time) return a.end_time <= nowStr;
                if (a.planned_minutes > 0 && a.start_time) {
                    const [sh, sm] = a.start_time.split(':').map(Number);
                    const endMins = sh * 60 + sm + a.planned_minutes;
                    const [nh, nm] = nowStr.split(':').map(Number);
                    return endMins <= nh * 60 + nm;
                }
                return a.start_time < nowStr && i !== currentIdx;
            })();
            const isCurrent = isToday && i === currentIdx;
            const showTop = i > 0;
            const showBottom = i < timedActions.length - 1;

            return (
                <TidalEnergyRow
                    key={a.id}
                    action={a}
                    isPast={isPast}
                    isCurrent={isCurrent}
                    showTimelineTop={showTop}
                    showTimelineBottom={showBottom}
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
    }, [timedActions, isToday, currentIdx, nowStr,
        onOpenPlanDetail, onEnergyFill, calcDuration, selectedDate, onScrollLock,
        onCancelCheckIn, onThoughtPress, actionThoughtsMap, handlePointerLayout]);

    // 日记预览文本
    const diaryPreview = useMemo(() => {
        return todayDiary?.content?.replace(/<[^>]*>/g, '').trim().substring(0, 30);
    }, [todayDiary]);

    return (
        <>
            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>当下</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TouchableOpacity
                        onPress={onStartFocus}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        activeOpacity={0.5}
                        style={{
                            width: 34, height: 34, borderRadius: 17,
                            borderWidth: 1.5,
                            borderColor: 'rgba(0,0,0,0.08)',
                            justifyContent: 'center', alignItems: 'center',
                        }}
                    >
                        <Ionicons name="hourglass-outline" size={17} color="#9CA3AF" />
                    </TouchableOpacity>
                    <GlassAddButton onPress={onAdd} size={34} />
                </View>
            </View>

            <View>
                <View style={{ marginBottom: 6 }}>
                    {selectedActions.length > 0 ? (
                        <>
                            <View
                                style={{ position: 'relative', overflow: 'visible' }}
                            >
                                {timedElements}

                                {/* ★ 全天意识光标 — 覆盖在所有 timed 行动之上 */}
                                {isToday && pointerY !== null && currentIdx >= 0 && (
                                    <Animated.View
                                        pointerEvents="box-none"
                                        style={[
                                            tidalStyles.nowOverlayRow,
                                            {
                                                top: pointerY,
                                                zIndex: 20,
                                                transform: [{ translateY: pointerTranslateY }],
                                            },
                                        ]}
                                    >
                                        <View style={tidalStyles.nowOverlayAnchor} />
                                        <View style={tidalStyles.nowOverlayLine} />
                                        <GestureDetector gesture={pointerGesture}>
                                            <View style={tidalStyles.nowPill}>
                                                <Text style={tidalStyles.nowPillTime}>{displayTime}</Text>
                                                <View style={tidalStyles.nowPillDivider} />
                                                <Ionicons name="pencil-outline" size={10} color="#007AFF" />
                                                <Text
                                                    style={diaryPreview ? tidalStyles.nowPillDiaryText : tidalStyles.nowPillDiaryHint}
                                                    numberOfLines={1}
                                                >
                                                    {diaryPreview || diaryHintText}
                                                </Text>
                                                <Ionicons name="chevron-forward" size={10} color="rgba(0,122,255,0.4)" />
                                            </View>
                                        </GestureDetector>
                                    </Animated.View>
                                )}
                            </View>

                            {/* 今日无定时行动 or 全是未来行动时，独立显示日记入口 */}
                            {showStandaloneDiary && (() => {
                                const standalonePreview = todayDiary?.content?.replace(/<[^>]*>/g, '').trim().substring(0, 40);
                                return (
                                    <View style={tidalStyles.diaryTimelineRow}>
                                        <View style={tidalStyles.timelineCol}>
                                            <View style={{ flex: 1 }} />
                                            <View style={tidalStyles.nowDotGlowOuter}>
                                                <View style={tidalStyles.nowDotGlowInner} />
                                            </View>
                                            <View style={timedActions.length > 0 || untimedActions.length > 0 ? tidalStyles.timelineLineBottom : { flex: 1 }} />
                                        </View>
                                        
                                        <View style={tidalStyles.diaryStandaloneRow}>
                                            <TouchableOpacity 
                                                onPress={onDiaryPress} 
                                                activeOpacity={0.7}
                                                style={tidalStyles.nowPill}
                                            >
                                                <Text style={tidalStyles.nowPillTime}>{nowStr}</Text>
                                                <View style={tidalStyles.nowPillDivider} />
                                                <Ionicons name="pencil-outline" size={10} color="#007AFF" />
                                                <Text
                                                    style={standalonePreview ? tidalStyles.nowPillDiaryText : tidalStyles.nowPillDiaryHint}
                                                    numberOfLines={1}
                                                >
                                                    {standalonePreview || diaryHintText}
                                                </Text>
                                                <Ionicons name="chevron-forward" size={10} color="rgba(0,122,255,0.4)" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                );
                            })()}

                            {/* 无时间行动（随时可做） */}
                            {untimedActions.length > 0 && (
                                <View style={tidalStyles.untimedSection}>
                                    {timedActions.length > 0 && (
                                        <View style={tidalStyles.untimedDivider}>
                                            <View style={tidalStyles.untimedDividerLine} />
                                            <Text style={tidalStyles.untimedDividerText}>随时</Text>
                                            <View style={tidalStyles.untimedDividerLine} />
                                        </View>
                                    )}
                                    {untimedActions.map(a => renderAction(a))}
                                </View>
                            )}
                        </>
                    ) : (
                        <View style={styles.emptyCard}>
                            <View style={styles.emptyIconWrap}>
                                <Ionicons name="planet-outline" size={32} color="#A1A1AA" />
                            </View>
                            <Text style={styles.emptyTitle}>今日无事，好好休息</Text>
                            <Text style={styles.emptySubtitle}>从一件小事开始。一棵树也是从一颗种子长出来的。</Text>
                            <Bounceable onPress={onAdd} scaleTo={0.95} style={styles.emptyCtaBtn}>
                                <Text style={styles.emptyCtaText}>+ 安排行动</Text>
                            </Bounceable>
                            {isSelectedToday && (
                                <TouchableOpacity
                                    onPress={onDiaryPress}
                                    activeOpacity={0.6}
                                    style={tidalStyles.emptyDiaryRow}
                                >
                                    <Ionicons name="pencil-outline" size={13} color="#007AFF" />
                                    <Text style={tidalStyles.nowDiaryHint}>{diaryHintText}</Text>
                                    <Ionicons name="chevron-forward" size={12} color="#007AFF" />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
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
