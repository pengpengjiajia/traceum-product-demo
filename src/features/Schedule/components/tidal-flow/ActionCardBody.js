import React, { useCallback, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Bounceable from '@shared/components/ui/Bounceable';
import ZoomableImagePreviewModal from '@shared/components/ui/ZoomableImagePreviewModal';
import {
    ACTION_DESCRIPTION_ACTIVE_COLOR,
    ACTION_DONE_TEXT_COLOR,
} from '../DaseinView.actionStyles';
import styles from '../DaseinView.styles';

const TOUCH_DRAG_CANCEL_PX = 6;
const TOUCH_DRAG_CANCEL_RATIO = 1.15;
const TOUCH_DRAG_SUPPRESS_MS = 900;
const ACTION_CARD_VISIBLE_IMAGES = 3;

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
    const [previewImageUri, setPreviewImageUri] = useState(null);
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

    const handlePreviewImage = useCallback((uri, event) => {
        event?.stopPropagation?.();
        if (isScrubbing || commitFeedbackVisible || shouldSuppressPress?.()) return;
        setPreviewImageUri(uri);
    }, [commitFeedbackVisible, isScrubbing, shouldSuppressPress]);

    const handleClosePreviewImage = useCallback(() => {
        setPreviewImageUri(null);
    }, []);

    const titleTextColor = checked ? ACTION_DONE_TEXT_COLOR : ac.text1;
    const descriptionTextColor = checked
        ? ACTION_DONE_TEXT_COLOR
        : ACTION_DESCRIPTION_ACTIVE_COLOR;
    const imageUris = Array.isArray(display.imageUris) ? display.imageUris : [];
    const visibleImageUris = imageUris.slice(0, ACTION_CARD_VISIBLE_IMAGES);
    const hiddenImageCount = Math.max(0, imageUris.length - visibleImageUris.length);
    const scrubActive = isScrubbing || commitFeedbackVisible;

    return (
        <View style={styles.actionBody}>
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
                            scrubActive && styles.actionTextScrubbing,
                        ]}
                        numberOfLines={1}
                    >
                        {display.title}
                    </Text>
                    {/* 备注在上，当日记录在下，纯文本堆叠 */}
                    {display.notePreview ? (
                        <Text
                            style={[
                                styles.actionDescription,
                                { color: descriptionTextColor },
                                checked && styles.actionDescriptionDone,
                                scrubActive && styles.actionTextScrubbing,
                            ]}
                            numberOfLines={2}
                        >
                            {display.notePreview}
                        </Text>
                    ) : null}
                    {display.momentPreview ? (
                        <Text
                            style={[
                                styles.actionDescription,
                                { color: descriptionTextColor },
                                checked && styles.actionDescriptionDone,
                                scrubActive && styles.actionTextScrubbing,
                            ]}
                            numberOfLines={2}
                        >
                            {display.momentPreview}
                        </Text>
                    ) : null}
                    {/* 兜底：两者都无时用旧 description */}
                    {!display.notePreview && !display.momentPreview && display.description ? (
                        <Text
                            style={[
                                styles.actionDescription,
                                { color: descriptionTextColor },
                                checked && styles.actionDescriptionDone,
                                scrubActive && styles.actionTextScrubbing,
                            ]}
                            numberOfLines={3}
                        >
                            {display.description}
                        </Text>
                    ) : null}
                    {visibleImageUris.length > 0 ? (
                        <View style={styles.actionImagePreviewRow}>
                            {visibleImageUris.map((uri, index) => (
                                <Bounceable
                                    key={`${uri}_${index}`}
                                    scaleTo={0.96}
                                    style={[
                                        styles.actionImageThumb,
                                        checked && styles.actionImageThumbDone,
                                    ]}
                                    onPress={(event) => handlePreviewImage(uri, event)}
                                    onPressIn={(event) => event?.stopPropagation?.()}
                                >
                                    <Image
                                        source={{ uri }}
                                        style={styles.actionImageThumbImage}
                                        contentFit="cover"
                                    />
                                </Bounceable>
                            ))}
                            {hiddenImageCount > 0 ? (
                                <View style={styles.actionImageMoreBadge}>
                                    <Text style={styles.actionImageMoreText}>
                                        +{hiddenImageCount}
                                    </Text>
                                </View>
                            ) : null}
                        </View>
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
            <ZoomableImagePreviewModal
                visible={!!previewImageUri}
                uri={previewImageUri}
                onClose={handleClosePreviewImage}
            />
        </View>
    );
}
