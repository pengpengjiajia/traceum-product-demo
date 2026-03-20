/**
 * TidalEnergyRow.js — 潮汐流行动行 + 通用行动行
 * 从 DaseinView.js 提取，减轻主文件体积
 *
 * v3: 指针已提升到 TidalFlowSection 层级，实现全天滑动
 *     本组件只负责行动卡片渲染 + 能量滑动手势
 */

import React, { useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import useEnergySwipe from '../hooks/useEnergySwipe';
import Bounceable from '@shared/components/ui/Bounceable';
import styles, { tidalStyles, thoughtInlineStyles } from './DaseinView.styles';

const MOOD_OPTIONS = [
    { value: 1, emoji: '😣', label: '吃力' },
    { value: 2, emoji: '😐', label: '一般' },
    { value: 3, emoji: '😊', label: '顺畅' },
    { value: 4, emoji: '🔥', label: '超棒' },
];



// ── 通用行动行（无时间轴版本）──
export const ActionRow = React.memo(({ action, onPress, onCheckIn, calcDuration, selectedDate, onEnergyFill, onScrollLock, onCancelCheckIn }) => {
    const checked = action._isChecked;
    const color = action._soul?.color || '#007AFF';
    const hasTime = action.start_time;
    const duration = calcDuration(action.start_time, action.end_time);
    const tagLabel = action._contextText || '';

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ★ 告知 RNGH：此区域由 PanResponder 管理，不要干预
    const nativeGesture = useMemo(() => Gesture.Native().disallowInterruption(true), []);

    return (
        <View style={styles.actionRow}>
            <GestureDetector gesture={nativeGesture}>
            <View onLayout={onRowLayout} style={[styles.actionRowBounceable, { overflow: 'visible' }]} {...panHandlers}>
                <View style={styles.rowCenter}>
                    <View style={styles.timeCol}>
                        {hasTime ? (
                            <>
                                <Text style={styles.timeText}>{action.start_time}</Text>
                                {duration && <Text style={styles.durationText}>{duration}</Text>}
                            </>
                        ) : (
                            <Text style={styles.timeDot}>·</Text>
                        )}
                    </View>
                    <View style={[styles.bar, { backgroundColor: color, shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 8, elevation: 4 }]} />
                    <View style={[styles.actionBody, { zIndex: 2 }]}>
                        <Text style={[styles.actionTitle, checked && styles.actionTitleDone]} numberOfLines={1}>
                            {action.title}
                        </Text>
                        {tagLabel ? (
                            <View style={[styles.tag, { borderColor: color + '60' }]}>
                                <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>{tagLabel}</Text>
                            </View>
                        ) : null}
                    </View>
                    {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                    <Animated.View style={[
                        styles.energyFillBase,
                        { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                          shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.55, shadowRadius: 20, elevation: 8 },
                    ]} />
                    {isDragging && displayMinutes > 0 && (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    )}

                </View>
            </View>
            {showMoodPicker && (
                <Animated.View style={[styles.moodPickerRow, { opacity: moodFade }]}>
                    {MOOD_OPTIONS.map(m => (
                        <Bounceable key={m.value} onPress={() => handleMoodSelect(m.value)} scaleTo={0.85} style={styles.moodBtn}>
                            <Text style={styles.moodEmoji}>{m.emoji}</Text>
                        </Bounceable>
                    ))}
                </Animated.View>
            )}
        </View>
    );
});

// ── 潮汐流行动行（时间轴 + 能量条）──
// 指针已提升到 TidalFlowSection，本组件不再渲染指针
const TidalEnergyRow = React.memo(({
    action, isPast, isCurrent, showTimelineTop, showTimelineBottom,
    onPress, onEnergyFill, calcDuration, selectedDate, onScrollLock, onCancelCheckIn,
    linkedThoughts, onThoughtPress,
    onPointerLayout, // 回报 layout 给父级用于指针定位
}) => {
    const color = action._soul?.color || '#007AFF';
    const checked = action._isChecked;
    const duration = calcDuration(action.start_time, action.end_time);

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ── 行高测量（回报给父级用于指针定位） ──
    const onCardLayout = useCallback((e) => {
        onRowLayout?.(e);
        onPointerLayout?.(action.id, e.nativeEvent.layout);
    }, [onRowLayout, onPointerLayout, action.id]);

    // ★ 告知 RNGH：此区域由 PanResponder 管理，不要干预
    const nativeGesture = useMemo(() => Gesture.Native().disallowInterruption(true), []);

    return (
        <View style={(isPast && !isCurrent) ? styles.pastOpacity : undefined}>
            {/* 外层包裹：position relative 让指针可以 absolute 定位 */}
            <View style={{ position: 'relative', overflow: 'visible' }}>
                {/* 行动卡片主体（承载 energy swipe 手势） */}
                <GestureDetector gesture={nativeGesture}>
                <View
                    style={[
                        styles.actionRow,
                        { position: 'relative', overflow: 'visible', borderRadius: 14 },
                        // ┃ 投射层呼吸（§3.4 ❶）—— 当前行动微微发光，「这一刻你在这里」
                        isCurrent && !checked && {
                            backgroundColor: color + '08',
                            shadowColor: color,
                            shadowOffset: { width: 0, height: 0 },
                            shadowOpacity: 0.12,
                            shadowRadius: 12,
                            elevation: 2,
                        },
                    ]}
                    onLayout={onCardLayout}
                    {...panHandlers}
                >
                    {/* 时间轴线（左侧） */}
                    <View style={tidalStyles.timelineCol}>
                        {showTimelineTop ? <View style={tidalStyles.timelineLineTop} /> : <View style={styles.flexSpacer} />}
                        {isCurrent && !checked ? (
                            <View style={tidalStyles.nowDotGlowOuter}>
                                <View style={tidalStyles.nowDotGlowInner} />
                            </View>
                        ) : (
                            <View style={[tidalStyles.timelineDot, checked && {
                                backgroundColor: '#34C759',
                                shadowColor: '#34C759',
                                shadowOffset: { width: 0, height: 0 },
                                shadowOpacity: 0.5,
                                shadowRadius: 6,
                                elevation: 3,
                            }]} />
                        )}
                        {showTimelineBottom ? <View style={tidalStyles.timelineLineBottom} /> : <View style={styles.flexSpacer} />}
                    </View>

                    {/* 时间文字 */}
                    <View style={styles.timeCol}>
                        <Text style={styles.timeText}>{action.start_time}</Text>
                        {duration && <Text style={styles.durationText}>{duration}</Text>}
                    </View>

                    {/* 灵魂线 */}
                    <View style={[styles.bar, { backgroundColor: color, shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 8, elevation: 4 }]} />

                    {/* 内容 */}
                    <View style={[styles.actionBody, { zIndex: 2 }]}>
                        <Text style={[styles.actionTitle, checked && styles.actionTitleDone]} numberOfLines={1}>
                            {action.title}
                        </Text>
                        {action._contextText ? (
                            <View style={[styles.tag, { borderColor: color + '30', backgroundColor: color + '12' }]}>
                                <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>{action._contextText}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                    <Animated.View style={[
                        styles.energyFillBase,
                        { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                          shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.55, shadowRadius: 20, elevation: 8 },
                    ]} />

                    {/* 拖拽时显示分钟数 */}
                    {isDragging && displayMinutes > 0 && (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    )}
                </View>
            </View>
            {showMoodPicker && (
                <Animated.View style={[styles.moodPickerRow, { opacity: moodFade }]}>
                    {MOOD_OPTIONS.map(m => (
                        <Bounceable key={m.value} onPress={() => handleMoodSelect(m.value)} scaleTo={0.85} style={styles.moodBtn}>
                            <Text style={styles.moodEmoji}>{m.emoji}</Text>
                        </Bounceable>
                    ))}
                </Animated.View>
            )}

            {/* ── 行动关联想法 · 内联显示 ── */}
            {linkedThoughts && linkedThoughts.length > 0 && (
                <View style={thoughtInlineStyles.thoughtsArea}>
                    {linkedThoughts.map(t => {
                        const timeStr = t.created_at
                            ? new Date(t.created_at).toTimeString().substring(0, 5)
                            : '';
                        return (
                            <TouchableOpacity
                                key={t.id}
                                activeOpacity={0.7}
                                onPress={() => onThoughtPress?.(t, 'view')}
                                style={thoughtInlineStyles.thoughtRow}
                            >
                                <Text style={thoughtInlineStyles.thoughtIcon}>💭</Text>
                                <Text style={thoughtInlineStyles.thoughtTime}>{timeStr}</Text>
                                <Text
                                    style={thoughtInlineStyles.thoughtTitle}
                                    numberOfLines={1}
                                >
                                    {t.title || t.content?.replace(/<[^>]*>/g, '').substring(0, 30) || '无题想法'}
                                </Text>
                                <Ionicons name="chevron-forward" size={12} color="#C7C7CC" />
                            </TouchableOpacity>
                        );
                    })}
                </View>
            )}

        </View>
    );
});

export default TidalEnergyRow;
