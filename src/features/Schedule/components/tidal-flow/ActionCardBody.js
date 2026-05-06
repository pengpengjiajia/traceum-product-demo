import React, { useCallback, useRef } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import {
    ACTION_DESCRIPTION_ACTIVE_COLOR,
    ACTION_DONE_TEXT_COLOR,
} from '../DaseinView.actionStyles';
import styles from '../DaseinView.styles';

const TOUCH_DRAG_CANCEL_PX = 6;
const TOUCH_DRAG_CANCEL_RATIO = 1.15;
const TOUCH_DRAG_SUPPRESS_MS = 900;

export default function ActionCardBody({
    action,
    display,
    ac,
    checked,
    isScrubbing,
    commitFeedbackVisible,
    onPress,
    shouldSuppressPress,
}) {
    const touchIntentRef = useRef({
        startX: 0,
        startY: 0,
        horizontalDrag: false,
        suppressUntil: 0,
    });

    const handleTouchStart = useCallback((event) => {
        const { pageX, pageY } = event.nativeEvent;
        touchIntentRef.current = {
            startX: pageX,
            startY: pageY,
            horizontalDrag: false,
            suppressUntil: 0,
        };
    }, []);

    const handleTouchMove = useCallback((event) => {
        const { pageX, pageY } = event.nativeEvent;
        const state = touchIntentRef.current;
        const absDx = Math.abs(pageX - state.startX);
        const absDy = Math.abs(pageY - state.startY);
        if (
            absDx > TOUCH_DRAG_CANCEL_PX &&
            absDx > absDy * TOUCH_DRAG_CANCEL_RATIO
        ) {
            state.horizontalDrag = true;
        }
    }, []);

    const handleTouchEnd = useCallback(() => {
        const state = touchIntentRef.current;
        if (state.horizontalDrag) {
            state.suppressUntil = Date.now() + TOUCH_DRAG_SUPPRESS_MS;
        }
    }, []);

    const isHorizontalDragRelease = useCallback(() => {
        const state = touchIntentRef.current;
        return state.horizontalDrag || Date.now() < state.suppressUntil;
    }, []);

    const handlePress = useCallback(() => {
        if (
            isScrubbing ||
            commitFeedbackVisible ||
            shouldSuppressPress?.() ||
            isHorizontalDragRelease()
        ) {
            return;
        }
        onPress?.(action, 'habit');
    }, [action, commitFeedbackVisible, isHorizontalDragRelease, isScrubbing, onPress, shouldSuppressPress]);

    const titleTextColor = checked ? ACTION_DONE_TEXT_COLOR : ac.text1;
    const descriptionTextColor = checked
        ? ACTION_DONE_TEXT_COLOR
        : ACTION_DESCRIPTION_ACTIVE_COLOR;

    return (
        <View
            style={[
                styles.actionBody,
                (isScrubbing || commitFeedbackVisible) && styles.actionBodyScrubbing,
            ]}
        >
            <Bounceable
                onPress={handlePress}
                scaleTo={0.97}
                style={styles.actionBodyPressable}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
            >
                <View style={styles.actionContentStack}>
                    <Text
                        style={[
                            styles.actionTitle,
                            { color: titleTextColor },
                            checked && styles.actionTitleDone,
                        ]}
                        numberOfLines={1}
                    >
                        {display.title}
                    </Text>
                    {display.description ? (
                        <Text
                            style={[
                                styles.actionDescription,
                                { color: descriptionTextColor },
                                checked && styles.actionDescriptionDone,
                            ]}
                            numberOfLines={3}
                        >
                            {display.description}
                        </Text>
                    ) : null}
                    {display.metaItems.length > 0 ? (
                        <View style={styles.actionMetaRow}>
                            {display.metaItems.map((item) => (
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
    );
}
