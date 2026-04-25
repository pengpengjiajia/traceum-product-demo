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
import styles, { thoughtInlineStyles } from './DaseinView.styles';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import {
    RAIL_W, RAIL_DOT_TOP, RAIL_DOT_SIZE,
} from './breathing-timeline/BreathingTimeline.constants';

const MOOD_OPTIONS = [
    { value: 1, emoji: '😣', label: '吃力' },
    { value: 2, emoji: '😐', label: '一般' },
    { value: 3, emoji: '😊', label: '顺畅' },
    { value: 4, emoji: '🔥', label: '超棒' },
];



// ── 通用行动行（无时间轴版本）──
export const ActionRow = React.memo(({ action, onPress, onCheckIn, selectedDate, onEnergyFill, onScrollLock, onCancelCheckIn }) => {
    const checked = action._isChecked;
    const color = action._soul?.color || '#007AFF';
    const hasTime = action.start_time;
    const actionTitle = action.title?.trim() || "行动";

    const tagLabel = action._contextText || '';
    const ac = useAdaptiveColors('schedule');

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes, isInCancelZone,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ★ 告知 RNGH：此区域由 PanResponder 管理，不要干预
    const nativeGesture = useMemo(() => Gesture.Native(), []);

    return (
        <View style={styles.actionRow}>
            <GestureDetector gesture={nativeGesture}>
            <View
                onLayout={onRowLayout}
                style={[styles.actionRowBounceable, { overflow: 'visible', flex: 1 }]}
                {...panHandlers}
            >
                <View style={styles.rowCenter}>
                    <View style={styles.timeCol}>
                        {hasTime ? (
                            <>
                                <Text style={[styles.timeText, { color: ac.text2 }]}>{action.start_time}</Text>
                            </>
                        ) : (
                            <Text style={styles.timeDot}>·</Text>
                        )}
                    </View>

                    <View style={[styles.actionCard, { position: "relative", minWidth: 0 }]}>
                        <View style={[styles.actionBody, { zIndex: 2, paddingLeft: 0 }]}>
                            <Text
                                style={[
                                    styles.actionTitle,
                                    { color: ac.text1 },
                                    checked && styles.actionTitleDone,
                                ]}
                                numberOfLines={1}
                            >
                                {actionTitle}
                            </Text>
                            {tagLabel ? (
                                <View
                                    style={[
                                        styles.tag,
                                        {
                                            borderColor: ac?.isDark
                                                ? "rgba(255,255,255,0.1)"
                                                : "rgba(0,0,0,0.06)",
                                            backgroundColor: ac?.isDark
                                                ? "rgba(255,255,255,0.04)"
                                                : "rgba(0,0,0,0.02)",
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[styles.tagLabel, { color: ac?.text3 || "#8E8E93" }]}
                                        numberOfLines={1}
                                    >
                                        {tagLabel}
                                    </Text>
                                </View>
                            ) : null}
                        </View>

                        {/* ★ 能量条填充层 — 朝向视图也贴在卡片内容区内，不挤压标题宽度 */}
                        <Animated.View
                            style={[
                                styles.energyFillBase,
                                {
                                    width: fillWidth,
                                    opacity: fillOpacity,
                                    backgroundColor: color + "18",
                                    shadowColor: color,
                                    shadowOffset: { width: 0, height: 0 },
                                    shadowOpacity: 0.35,
                                    shadowRadius: 14,
                                    elevation: 6,
                                },
                            ]}
                        />
                    </View>

                    {isDragging && (isInCancelZone ? (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color: '#FF3B30' }]}>取消</Text>
                        </View>
                    ) : displayMinutes > 0 ? (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    ) : null)}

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
ActionRow.displayName = 'ActionRow';

// ── 潮汐流行动行（时间轴 + 能量条）──
// 指针已提升到 TidalFlowSection，本组件不再渲染指针
const TidalEnergyRow = React.memo(({
    action, showTimelineTop, showTimelineBottom,
    onPress, onEnergyFill, selectedDate, onScrollLock, onCancelCheckIn,
    linkedThoughts, onThoughtPress,
    onPointerLayout,
}) => {
    const color = action._soul?.color || '#007AFF';
    const checked = action._isChecked;

    const ac = useAdaptiveColors('schedule');

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes, isInCancelZone,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ★ 告知 RNGH：此区域由 PanResponder 管理，不要干预
    const nativeGesture = useMemo(() => Gesture.Native(), []);

    // ── 行高测量：必须放在最外层 View，才能得到相对于容器的正确 y ──
    const onOuterLayout = useCallback((e) => {
        onRowLayout?.(e);
        onPointerLayout?.(action.id, e.nativeEvent.layout);
    }, [onRowLayout, onPointerLayout, action.id]);

    return (
        <View onLayout={onOuterLayout}>
            <GestureDetector gesture={nativeGesture}>
            <View
                style={[
                    styles.actionRow,
                    { overflow: 'visible' },
                ]}
                {...panHandlers}
            >
                    {/* ── Rail 列：时间 + 轴线合并（RAIL_W=44px）── */}
                    <View style={{
                        width: RAIL_W,
                        alignSelf: 'stretch',
                        position: 'relative',
                        overflow: 'visible',
                    }}>
                        {action.start_time ? (
                            <>
                                {/* 时间文字：顶部对齐圆点 */}
                                <View style={{ position: 'absolute', top: RAIL_DOT_TOP, left: 0, right: 14 }}>
                                    <Text style={[styles.timeText, { textAlign: 'right' }]}>
                                        {action.start_time}
                                    </Text>

                                </View>
                                {/* ── 时间轴线：弥散光 + 核线 ── */}
                                <View style={{
                                    position: 'absolute',
                                    top: 0, bottom: 0, right: 1,
                                    width: 6, borderRadius: 3,
                                    backgroundColor: '#9E9A94', opacity: 0.12,
                                }} />
                                <View style={{
                                    position: 'absolute',
                                    top: 0, bottom: 0, right: 3,
                                    width: 1.5, borderRadius: 1,
                                    backgroundColor: '#8A8680', opacity: 0.7,
                                }} />
                                {/* 行动起点圆点 */}
                                <View style={{
                                    position: 'absolute',
                                    top: RAIL_DOT_TOP, right: 0,
                                    width: RAIL_DOT_SIZE, height: RAIL_DOT_SIZE,
                                    borderRadius: RAIL_DOT_SIZE / 2,
                                    backgroundColor: color,
                                    zIndex: 2,
                                }} />
                            </>
                        ) : (
                            <View style={{
                                position: 'absolute',
                                top: 8,
                                right: 0,
                                width: 18,
                                height: 18,
                                borderRadius: 9,
                                borderWidth: 1.5,
                                borderColor: checked ? '#C7C7CC' : '#E5E5EA',
                                backgroundColor: checked ? '#F4F5F9' : 'transparent',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                                {checked && <Ionicons name="checkmark" size={12} color="#AEAEB2" />}
                            </View>
                        )}
                    </View>


                    {/* ── 右列：独立的行动卡片与能量条 ── */}
                    <View style={[
                        styles.actionCard,
                        { position: 'relative' }
                    ]}>
                        {/* 文本与标签内容区 */}
                        <View style={[styles.actionBody, { zIndex: 2, paddingLeft: 0 }]}>
                            <Text 
                                style={[
                                    styles.actionTitle, 
                                    { color: ac.text1 }, 
                                    checked && styles.actionTitleDone
                                ]} 
                                numberOfLines={1}
                            >
                                {action.title}
                            </Text>
                            {action._contextText ? (
                                <View style={[styles.tag, { borderColor: ac?.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', backgroundColor: ac?.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}>
                                    <Text style={[styles.tagLabel, { color: ac?.text3 || '#8E8E93' }]} numberOfLines={1}>{action._contextText}</Text>
                                </View>
                            ) : null}
                        </View>

                        {/* ★ 能量条填充层 — 移入卡片内，紧贴内壁 */}
                        <Animated.View style={[
                            styles.energyFillBase,
                            { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                              shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 6 },
                        ]} />
                    </View>

                    {/* 拖拽时显示分钟数 / 取消区显示"取消" */}
                    {isDragging && (isInCancelZone ? (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color: '#FF3B30' }]}>取消</Text>
                        </View>
                    ) : displayMinutes > 0 ? (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    ) : null)}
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
TidalEnergyRow.displayName = 'TidalEnergyRow';

export default TidalEnergyRow;
