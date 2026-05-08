import React from 'react';
import ActionDurationScrubber, { ActionDurationProgressFill } from '../ActionDurationScrubber';
import styles from '../DaseinView.styles';

export default function ActionDurationLayer({
    active,
    color,
    displayMinutes,
    feedbackFade,
    feedbackVisible,
    hasMedia,
    scrubX,
}) {
    return (
        <>
            <ActionDurationProgressFill
                active={active}
                color={color}
                feedbackFade={feedbackFade}
                feedbackVisible={feedbackVisible}
                scrubX={scrubX}
            />
            <ActionDurationScrubber
                active={active}
                color={color}
                displayMinutes={displayMinutes}
                feedbackFade={feedbackFade}
                feedbackVisible={feedbackVisible}
                style={[
                    styles.durationScrubCardPill,
                    hasMedia && styles.durationScrubCardPillWithMedia,
                ]}
            />
        </>
    );
}
