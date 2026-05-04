import React, { useCallback, useRef } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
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
    showMoodPicker,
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
            showMoodPicker ||
            shouldSuppressPress?.() ||
            isHorizontalDragRelease()
        ) {
            return;
        }
        onPress?.(action, 'habit');
    }, [action, isHorizontalDragRelease, isScrubbing, onPress, shouldSuppressPress, showMoodPicker]);

    const contentTextColor = checked ? '#8E8E93' : ac.text1;

    return (
        <View
            style={[
                styles.actionBody,
                (isScrubbing || showMoodPicker) && styles.actionBodyScrubbing,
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
                            { color: contentTextColor },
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
                                { color: contentTextColor },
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
