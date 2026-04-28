/**
 * TidalEnergyRow.js — 潮汐流行动行 + 通用行动行
 * 从 DaseinView.js 提取，减轻主文件体积
 *
 * ── 情绪呼吸（时间锚点的灵魂色） ──
 *   产品哲学连接三维度：行为 + 情绪 + 愿景。
 *   用户打卡选择的情绪（😣😐😊🔥）不应挤进卡片内部。
 *   行动卡只承载行动本身；灵魂色收在左侧时间锚点上，
 *   保持时间流可读，也避免卡片变成任务管理器色块。
 *   数据来源：action._mood（由 enrichActionForDisplay 注入）
 *
 * ── 行动时长 Scrubber ──
 *   横向拖动行动行 → 行动卡自身显示临时进度填充 → 松手提交。
 *   卡片排版保持稳定；情绪不进入横向手势反馈。
 *
 * v4: 情绪呼吸灵魂色 + 指针提升到 TidalFlowSection
 */

import React, { useCallback } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useActionDurationScrub from '../hooks/useActionDurationScrub';
import ActionDurationScrubber, { ActionDurationProgressFill } from './ActionDurationScrubber';
import Bounceable from '@shared/components/ui/Bounceable';
import styles, { thoughtInlineStyles } from './DaseinView.styles';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { extractMentionTitles } from '@shared/database/mentionParser';
import {
    RAIL_W, RAIL_DOT_TOP, RAIL_DOT_SIZE,
} from './breathing-timeline/BreathingTimeline.constants';

const normalizeCardText = (value) => String(value || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^[\s>*-]+/gm, '')
    .replace(/[_*~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const firstMeaningfulThoughtText = (linkedThoughts = []) => {
    const thought = linkedThoughts.find((item) =>
        normalizeCardText(item?.content || item?.title),
    );
    return normalizeCardText(thought?.content || thought?.title || '');
};

const getActionCardDescription = (action, linkedThoughts, actionTitle) => {
    const directText = normalizeCardText(
        action?._bodyText || action?.content || action?.description || '',
    );
    const fallbackText = firstMeaningfulThoughtText(linkedThoughts);
    const text = directText || fallbackText;
    if (!text || text === actionTitle) return '';
    return text;
};

const compactMetaText = (value, maxLength = 18) => {
    const text = normalizeCardText(value);
    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength)}…`;
};

const getMentionLabels = (action, linkedThoughts = []) => {
    const existing = Array.isArray(action?._mentionLabels) ? action._mentionLabels : [];
    if (existing.length > 0) return existing;

    const source = [
        action?.content,
        action?.description,
        ...linkedThoughts.flatMap((thought) => [thought?.title, thought?.content]),
    ].filter(Boolean).join('\n');
    return extractMentionTitles(source);
};

const getActionMetaItems = (action, linkedThoughts) => {
    const items = [];
    const locationText = compactMetaText(action?._locationText || action?.location, 16);
    const projectText = compactMetaText(action?._projectTitle || action?._contextText, 18);
    const mentionLabels = getMentionLabels(action, linkedThoughts);

    if (locationText) {
        items.push({ key: 'location', icon: 'location-sharp', label: locationText });
    }
    if (projectText) {
        items.push({ key: 'project', icon: 'folder-outline', label: projectText });
    }
    if (mentionLabels.length > 0) {
        const visibleMentions = mentionLabels.slice(0, 2).map((label) => `@${label}`);
        const extra = mentionLabels.length > 2 ? ` +${mentionLabels.length - 2}` : '';
        items.push({
            key: 'mentions',
            icon: 'people-outline',
            label: `${visibleMentions.join(' · ')}${extra}`,
        });
    }

    return items.slice(0, 3);
};

const formatActionDuration = (action) => {
    if (!action?.start_time || !action?.end_time) return "";
    const [sh, sm] = action.start_time.split(":").map(Number);
    const [eh, em] = action.end_time.split(":").map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    if (!Number.isFinite(mins) || mins <= 0) return "";
    if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return m > 0 ? `${h}h${m}m` : `${h}h`;
    }
    return `${mins}m`;
};

// ── 通用行动行（无时间轴版本）──
export const ActionRow = React.memo(({
    action,
    onPress,
    onCheckIn,
    selectedDate,
    onEnergyFill,
    onScrollLock,
    onCancelCheckIn,
    showTimeAnchor = false,
    isFirstTimeAnchor = false,
    isLastTimeAnchor = false,
    isCurrent = false,
    linkedThoughts = [],
}) => {
    const checked = action._isChecked;
    const color = action._soul?.color || '#8E9AAF';
    const startTime = action.start_time || "—";
    const durationLabel = formatActionDuration(action);
    const actionTitle = action.title?.trim() || "行动";
    const shouldShowTimeAnchor = showTimeAnchor && !!action.start_time;
    const cardDescription = getActionCardDescription(action, linkedThoughts, actionTitle);
    const metaItems = getActionMetaItems(action, linkedThoughts);
    const ac = useAdaptiveColors('schedule');

    const {
        scrubX, isScrubbing, displayMinutes,
        showMoodPicker, moodFade,
        panHandlers, onGestureLayout,
    } = useActionDurationScrub({ action, checked, selectedDate, onEnergyFill, onScrollLock });

    return (
        <View style={styles.actionRow}>
            <View
                style={[styles.actionRowBounceable, { overflow: 'visible', flex: 1 }]}
            >
                <View
                    style={[
                        styles.actionRowSurface,
                    ]}
                >
                    <View style={styles.timeCol}>
                        {shouldShowTimeAnchor ? (
                            <>
                                <View
                                    style={[
                                        styles.timeAnchorLine,
                                        isFirstTimeAnchor && styles.timeAnchorLineFirst,
                                        isLastTimeAnchor && styles.timeAnchorLineLast,
                                    ]}
                                />
                                <View
                                    style={[
                                        styles.timeAnchorDot,
                                        { backgroundColor: color },
                                        isCurrent && styles.timeAnchorDotCurrent,
                                    ]}
                                />
                            </>
                        ) : null}
                    </View>

                    <View style={styles.actionTimelineContent}>
                        <View style={styles.actionTimeStack}>
                            <Text
                                style={[styles.timeText, { color: ac.text2 }]}
                                numberOfLines={1}
                            >
                                {startTime}
                            </Text>
                            {durationLabel ? (
                                <Text style={styles.durationText} numberOfLines={1}>
                                    {durationLabel}
                                </Text>
                            ) : null}
                        </View>

                        <View
                            onLayout={onGestureLayout}
                            style={[
                                styles.actionAnchorCard,
                                isCurrent && styles.actionAnchorCardCurrent,
                                checked && styles.actionAnchorCardDone,
                                { position: "relative", minWidth: 0 },
                            ]}
                            {...panHandlers}
                        >
                            <ActionDurationProgressFill
                                active={isScrubbing}
                                color={color}
                                feedbackFade={moodFade}
                                feedbackVisible={showMoodPicker}
                                scrubX={scrubX}
                            />
                            <View
                                style={[
                                    styles.actionBody,
                                    (isScrubbing || showMoodPicker) && styles.actionBodyScrubbing,
                                ]}
                            >
                                <Bounceable
                                    onPress={() => onPress?.(action, 'habit')}
                                    scaleTo={0.97}
                                    style={styles.actionBodyPressable}
                                >
                                    <View style={styles.actionContentStack}>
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
                                        {cardDescription ? (
                                            <Text
                                                style={[styles.actionDescription, { color: ac.text2 }]}
                                                numberOfLines={3}
                                            >
                                                {cardDescription}
                                            </Text>
                                        ) : null}
                                        {metaItems.length > 0 ? (
                                            <View style={styles.actionMetaRow}>
                                                {metaItems.map((item) => (
                                                    <View key={item.key} style={styles.actionMetaItem}>
                                                        <Ionicons
                                                            name={item.icon}
                                                            size={12}
                                                            color={ac.text3}
                                                            style={styles.actionMetaIcon}
                                                        />
                                                        <Text
                                                            style={[styles.actionMetaText, { color: ac.text3 }]}
                                                            numberOfLines={1}
                                                        >
                                                            {item.label}
                                                        </Text>
                                                    </View>
                                                ))}
                                            </View>
                                        ) : null}
                                    </View>
                                </Bounceable>
                            </View>
                            <ActionDurationScrubber
                                active={isScrubbing}
                                color={color}
                                displayMinutes={displayMinutes}
                                feedbackFade={moodFade}
                                showMoodPicker={showMoodPicker}
                                style={styles.durationScrubCardPill}
                            />
                        </View>
                    </View>

                </View>
            </View>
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
    const color = action._soul?.color || '#8E9AAF';
    const checked = action._isChecked;

    const ac = useAdaptiveColors('schedule');

    const {
        scrubX, isScrubbing, displayMinutes,
        showMoodPicker, moodFade,
        panHandlers, onGestureLayout,
    } = useActionDurationScrub({ action, checked, selectedDate, onEnergyFill, onScrollLock });

    // ── 行高测量：必须放在最外层 View，才能得到相对于容器的正确 y ──
    const onOuterLayout = useCallback((e) => {
        onPointerLayout?.(action.id, e.nativeEvent.layout);
    }, [onPointerLayout, action.id]);

    return (
        <View onLayout={onOuterLayout}>
            <View
                style={[
                    styles.actionRow,
                    { overflow: 'visible' },
                ]}
            >
                    {/* ── Rail 列：时间 + 轴线合并 ── */}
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
                                borderWidth: StyleSheet.hairlineWidth,
                                borderColor: checked ? '#C7C7CC' : '#E5E5EA',
                                backgroundColor: checked ? '#F4F5F9' : 'transparent',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                            </View>
                        )}
                    </View>


                    {/* ── 右列：独立的行动卡片与能量条 ── */}
                    <View style={[
                        styles.actionCard,
                        { position: 'relative' }
                    ]} onLayout={onGestureLayout} {...panHandlers}>
                        <ActionDurationProgressFill
                            active={isScrubbing}
                            color={color}
                            feedbackFade={moodFade}
                            feedbackVisible={showMoodPicker}
                            scrubX={scrubX}
                        />
                        {/* 文本与标签内容区 */}
                        <Bounceable
                            onPress={() => onPress?.(action, 'habit')}
                            scaleTo={0.97}
                            style={[
                                styles.actionBody,
                                { paddingLeft: 0 },
                                (isScrubbing || showMoodPicker) && styles.actionBodyScrubbing,
                            ]}
                        >
                            <View>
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
                        </Bounceable>
                        <ActionDurationScrubber
                            active={isScrubbing}
                            color={color}
                            displayMinutes={displayMinutes}
                            feedbackFade={moodFade}
                            showMoodPicker={showMoodPicker}
                            style={styles.durationScrubCardPill}
                        />
                    </View>
                </View>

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
