/**
 * SettingsOverlay — 底部上滑呼出的设置页面
 * 
 * 与 GraphOverlay（顶部下拉）对称：
 * - peekAnim 驱动 translateY（从底部滑入）
 * - 下拉超过阈值 → 关闭（对称操作）
 * - 渲染 ProfileScreen 内容
 */

import React, { useRef, useCallback } from 'react';
import {
    View, TouchableOpacity, StyleSheet,
    Animated, Dimensions, PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import ProfileScreen from '@features/Profile/screens/ProfileScreen';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DISMISS_THRESHOLD = 120;

const SettingsOverlay = ({
    visible,
    peekAnim,
    onClose,
    navigation,
}) => {
    const insets = useSafeAreaInsets();
    const dragY = useRef(new Animated.Value(0)).current;
    const hinted = useRef(false);

    const handleClose = useCallback(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
        dragY.setValue(0);
    }, [onClose]);

    // 顶部下拉手势 → 关闭设置
    const panResponder = useRef(PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => {
            if (g.dy > 0) {
                dragY.setValue(g.dy);
                if (g.dy > DISMISS_THRESHOLD && !hinted.current) {
                    hinted.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                }
                if (g.dy <= DISMISS_THRESHOLD) hinted.current = false;
            }
        },
        onPanResponderRelease: (_, g) => {
            hinted.current = false;
            if (g.dy > DISMISS_THRESHOLD) {
                // 超过阈值 → 关闭
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                handleClose();
            } else {
                // 未超过 → 弹回
                Animated.spring(dragY, {
                    toValue: 0,
                    useNativeDriver: false,
                    bounciness: 6,
                }).start();
            }
        },
    })).current;

    return (
        <Animated.View
            style={[
                s.overlay,
                {
                    bottom: -insets.bottom,
                    left: 0,
                    right: 0,
                    top: 0,
                    transform: [
                        {
                            translateY: peekAnim.interpolate({
                                inputRange: [0, SCREEN_HEIGHT],
                                outputRange: [SCREEN_HEIGHT, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                        { translateY: dragY },
                    ],
                },
            ]}
            pointerEvents={visible ? 'auto' : 'none'}
        >
            {/* 顶部拖拽条 — 下拉关闭 */}
            {visible && (
                <View {...panResponder.panHandlers} style={[s.dragHandle, { paddingTop: insets.top }]}>
                    <View style={s.dragPill} />
                </View>
            )}

            {/* 内容 */}
            <View style={{ flex: 1 }}>
                {visible && (
                    <ProfileScreen navigation={navigation} />
                )}
            </View>

            {/* 浮动关闭按钮 — 底部 */}
            {visible && (
                <TouchableOpacity
                    onPress={handleClose}
                    style={[s.closeBtn, { bottom: insets.bottom + 12, right: 16 }]}
                >
                    <Ionicons name="chevron-down" size={18} color="#6B7280" />
                </TouchableOpacity>
            )}
        </Animated.View>
    );
};

const s = StyleSheet.create({
    overlay: {
        position: 'absolute',
        zIndex: 100,
        backgroundColor: '#F4F5F9',
    },
    dragHandle: {
        alignItems: 'center',
        paddingBottom: 8,
        backgroundColor: '#F4F5F9',
        zIndex: 10,
    },
    dragPill: {
        width: 36,
        height: 5,
        borderRadius: 3,
        backgroundColor: '#C7C7CC',
        marginTop: 8,
    },
    closeBtn: {
        position: 'absolute',
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(237, 237, 239, 0.9)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
    },
});

export default SettingsOverlay;
