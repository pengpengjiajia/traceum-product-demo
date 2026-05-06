import React from 'react';
import { View, Text } from 'react-native';
import styles from '../DaseinView.styles';

export default function ActionTimeAnchor({
    visible,
    color,
    isFirst,
    isLast,
    isCurrent,
}) {
    return (
        <View style={styles.timeCol}>
            {visible ? (
                <>
                    <View
                        style={[
                            styles.timeAnchorLine,
                            isFirst && styles.timeAnchorLineFirst,
                            isLast && styles.timeAnchorLineLast,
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
    );
}

export function ActionTimeLabelStack({
    visible = true,
    startTime,
    durationLabel,
    textColor,
}) {
    if (!visible) {
        return <View style={styles.actionTimeStack} />;
    }

    return (
        <View style={styles.actionTimeStack}>
            <Text
                style={[styles.timeText, { color: textColor }]}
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
    );
}
