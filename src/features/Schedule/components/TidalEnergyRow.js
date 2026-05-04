/**
 * TidalEnergyRow.js — shared ActionRow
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

import React, { useMemo } from 'react';
import { View } from 'react-native';
import useActionDurationScrub from '../hooks/useActionDurationScrub';
import styles from './DaseinView.styles';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { buildActionRowDisplayModel } from './tidal-flow/actionDisplayModel';
import ActionTimeAnchor, { ActionTimeLabelStack } from './tidal-flow/ActionTimeAnchor';
import ActionCardBody from './tidal-flow/ActionCardBody';
import ActionDurationLayer from './tidal-flow/ActionDurationLayer';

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
    const display = useMemo(
        () => buildActionRowDisplayModel(action, linkedThoughts),
        [action, linkedThoughts],
    );
    const { checked, color } = display;
    const shouldShowTimeAnchor = showTimeAnchor && !!action.start_time;
    const ac = useAdaptiveColors('schedule');

    const {
        scrubX, isScrubbing, displayMinutes,
        showMoodPicker, moodFade,
        panHandlers, onGestureLayout, shouldSuppressPress,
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
                    <ActionTimeAnchor
                        visible={shouldShowTimeAnchor}
                        color={color}
                        isFirst={isFirstTimeAnchor}
                        isLast={isLastTimeAnchor}
                        isCurrent={isCurrent}
                    />

                    <View style={styles.actionTimelineContent}>
                        <ActionTimeLabelStack
                            startTime={display.startTime}
                            durationLabel={display.durationLabel}
                            textColor={ac.text2}
                        />

                        <View
                            {...panHandlers}
                            onLayout={onGestureLayout}
                            collapsable={false}
                            style={[
                                styles.actionAnchorCard,
                                isCurrent && styles.actionAnchorCardCurrent,
                                checked && styles.actionAnchorCardDone,
                                { position: "relative", minWidth: 0 },
                            ]}
                        >
                            <ActionDurationLayer
                                active={isScrubbing}
                                color={color}
                                displayMinutes={displayMinutes}
                                feedbackFade={moodFade}
                                feedbackVisible={showMoodPicker}
                                scrubX={scrubX}
                            />
                            <ActionCardBody
                                action={action}
                                display={display}
                                ac={ac}
                                checked={checked}
                                isScrubbing={isScrubbing}
                                showMoodPicker={showMoodPicker}
                                onPress={onPress}
                                shouldSuppressPress={shouldSuppressPress}
                            />
                        </View>
                    </View>

                </View>
            </View>
        </View>
    );
});
ActionRow.displayName = 'ActionRow';
