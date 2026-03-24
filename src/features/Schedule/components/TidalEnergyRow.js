/**
 * TidalEnergyRow.js — 潮汐流行动行 + 通用行动行
 * 从 DaseinView.js 提取，减轻主文件体积
 *
 * ── 情绪呼吸（灵魂色竖条的明暗） ──
 *   产品哲学连接三维度：行为 + 情绪 + 愿景。
 *   用户打卡选择的情绪（😣😐😊🔥）不应消失——
 *   它通过灵魂色竖条（styles.bar）的 opacity 静默回响：
 *     🔥 超棒 → opacity 1.0  （饱满发光）
 *     😊 顺畅 → opacity 0.8  （明亮）
 *     😐 一般 → opacity 0.55 （减淡）
 *     😣 吃力 → opacity 0.3  （冷却消隐）
 *     未记录 → opacity 1.0  （默认满色）
 *   用户不需要读数字。上午竖条饱满、下午暗淡——
 *   就是产品哲学说的「弧线自己会呼吸」。
 *   数据来源：action._mood（由 enrichActionForDisplay 注入）
 *
 * ── 能量滑动手势 ──
 *   左滑行动行 → 能量条填充 → 松手触发打卡 + 情绪选择
 *
 * v4: 情绪呼吸灵魂色 + 指针提升到 TidalFlowSection
 */

import React, { useCallback, useMemo } from 'react';
import { View, Text, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import useEnergySwipe from '../hooks/useEnergySwipe';
import Bounceable from '@shared/components/ui/Bounceable';
import styles, { tidalStyles, thoughtInlineStyles } from './DaseinView.styles';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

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
    const ac = useAdaptiveColors('schedule');

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ★ 告知 RNGH：此区域由 PanResponder 管理，不要干预
    const nativeGesture = useMemo(() => Gesture.Native(), []);

    return (
        <View style={styles.actionRow}>
            <GestureDetector gesture={nativeGesture}>
            <View onLayout={onRowLayout} style={[styles.actionRowBounceable, { overflow: 'visible' }]} {...panHandlers}>
                <View style={styles.rowCenter}>
                    <View style={styles.timeCol}>
                        {hasTime ? (
                            <>
                        <Text style={[styles.timeText, { color: ac.text2 }]}>{action.start_time}</Text>
                                {duration && <Text style={[styles.durationText, { color: ac.text3 }]}>{duration}</Text>}
                            </>
                        ) : (
                            <Text style={styles.timeDot}>·</Text>
                        )}
                    </View>
                    <View style={[styles.bar, { backgroundColor: color, shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 8, elevation: 4 }]} />
                    <View style={[styles.actionBody, { zIndex: 2 }]}>
                        <Text style={[styles.actionTitle, { color: ac.text1 }, checked && styles.actionTitleDone]} numberOfLines={1}>
                            {action.title}
                        </Text>
                        {tagLabel ? (
                            <View style={[styles.tag, { borderColor: ac?.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', backgroundColor: ac?.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}>
                                <Text style={[styles.tagLabel, { color: ac?.text3 || '#8E8E93' }]} numberOfLines={1}>{tagLabel}</Text>
                            </View>
                        ) : null}
                    </View>
                    {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                    <Animated.View style={[
                        styles.energyFillBase,
                        { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                          shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 6 },
                    ]} />
                    {isDragging && displayMinutes > 0 && (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    )}

                </View>
            </View>
            </GestureDetector>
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
    const ac = useAdaptiveColors('schedule');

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
    const nativeGesture = useMemo(() => Gesture.Native(), []);

    return (
        <View style={(isPast && !isCurrent) ? styles.pastOpacity : undefined} onLayout={onCardLayout}>
            {/* 外层包裹：position relative 让指针可以 absolute 定位 */}
            <View style={{ position: 'relative', overflow: 'visible' }}>
                {/* 行动卡片主体（承载 energy swipe 手势） */}
                <GestureDetector gesture={nativeGesture}>
                <View
                    style={[
                        styles.actionRow,
                        { position: 'relative', overflow: 'visible' },
                        // 当前行动不再单独高亮 — 意识指针已指示当前时间
                    ]}
                    {...panHandlers}
                >
                    {/* 时间文字 */}
                    <View style={styles.timeCol}>
                        <Text style={styles.timeText}>{action.start_time}</Text>
                        {duration && <Text style={styles.durationText}>{duration}</Text>}
                    </View>

                    {/* 灵魂线 — 情绪呼吸：打卡后的情绪值调节色彩明暗 */}
                    <View style={[styles.bar, {
                        backgroundColor: color,
                        opacity: action._mood != null
                            ? [0, 0.3, 0.55, 0.8, 1.0][action._mood] || 1
                            : 1,
                        shadowColor: color,
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.6,
                        shadowRadius: 8,
                        elevation: 4,
                    }]} />

                    {/* 内容 */}
                    <View style={[styles.actionBody, { zIndex: 2 }]}>
                        <Text style={[styles.actionTitle, { color: ac.text1 }, checked && styles.actionTitleDone]} numberOfLines={1}>
                            {action.title}
                        </Text>
                        {action._contextText ? (
                            <View style={[styles.tag, { borderColor: ac?.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', backgroundColor: ac?.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}>
                                <Text style={[styles.tagLabel, { color: ac?.text3 || '#8E8E93' }]} numberOfLines={1}>{action._contextText}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                    <Animated.View style={[
                        styles.energyFillBase,
                        { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                          shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 6 },
                    ]} />

                    {/* 拖拽时显示分钟数 */}
                    {isDragging && displayMinutes > 0 && (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    )}
                </View>
                </GestureDetector>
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
                            <Bounceable
                                key={t.id}
                               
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
                                <Ionicons name="chevron-forward" size={12} color={ac.text3} />
                            </Bounceable>
                        );
                    })}
                </View>
            )}

        </View>
    );
});

export default TidalEnergyRow;
