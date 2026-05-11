/**
 * TidalEnergyRow.js — shared ActionRow
 *
 * ── 行动时长 Scrubber ──
 *   横向拖动行动行 → 行动卡自身显示临时进度填充 → 松手提交。
 *   卡片排版保持稳定；第一版不展示情绪记录入口。
 *
 * v5: 情绪记录入口隐藏，横滑后只保留分钟提交反馈
 */

import React, { useMemo } from 'react';
import { View } from 'react-native';
import useActionDurationScrub from '../hooks/useActionDurationScrub';
import styles from './DaseinView.styles';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { useLanguage } from '@shared/i18n';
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
    overrideDurationLabel,
}) => {
    const { t } = useLanguage();
    const display = useMemo(
        () => buildActionRowDisplayModel(action, linkedThoughts, t),
        [action, linkedThoughts, t],
    );
    const { checked, color } = display;
    const hasPreviewImages = Array.isArray(display.imageUris) && display.imageUris.length > 0;
    const shouldShowTimeAnchor = showTimeAnchor && display.hasTimeAnchor;
    const ac = useAdaptiveColors('schedule');

    const {
        scrubX, isScrubbing, displayMinutes,
        commitFeedbackVisible, commitFeedbackFade,
        panHandlers, onGestureLayout, shouldSuppressPress,
    } = useActionDurationScrub({ action, onEnergyFill, onScrollLock });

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
                            visible={shouldShowTimeAnchor}
                            startTime={display.startTime}
                            durationLabel={overrideDurationLabel !== undefined ? overrideDurationLabel : display.durationLabel}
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
                                feedbackFade={commitFeedbackFade}
                                feedbackVisible={commitFeedbackVisible}
                                hasMedia={hasPreviewImages}
                                scrubX={scrubX}
                            />
                            <ActionCardBody
                                action={action}
                                display={display}
                                ac={ac}
                                checked={checked}
                                isScrubbing={isScrubbing}
                                commitFeedbackVisible={commitFeedbackVisible}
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
