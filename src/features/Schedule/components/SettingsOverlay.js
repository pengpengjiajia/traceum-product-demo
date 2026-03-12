/**
 * SettingsOverlay — 底部上滑呼出的设置页面
 * 
 * 与 GraphOverlay（顶部下拉）完全对称：
 * - overlay 本身无背景色（透明），内容区自带背景
 * - peekAnim 驱动 translateY（从底部滑入）
 * - ProfileScreen 的 ScrollView 下拉越过顶部 → 关闭
 * - Animated.spring 弹性回弹（与 GraphOverlay 一致）
 */

import React, { useRef, useCallback } from 'react';
import {
    View, TouchableOpacity, StyleSheet,
    Animated, Dimensions,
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
    const hinted = useRef(false);

    const handleClose = useCallback(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
    }, [onClose]);

    // --- 检测 ProfileScreen ScrollView 的顶部 overscroll（对称 DaseinView 的 graph 逻辑）---
    const handleScroll = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;
        if (offsetY < 0) {
            if (Math.abs(offsetY) > DISMISS_THRESHOLD && !hinted.current) {
                hinted.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (Math.abs(offsetY) <= DISMISS_THRESHOLD) hinted.current = false;
        }
    }, []);

    const handleScrollEndDrag = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;
        if (offsetY < -DISMISS_THRESHOLD) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            handleClose();
        }
        hinted.current = false;
    }, [handleClose]);

    return (
        <Animated.View
            style={[
                s.overlay,
                {
                    bottom: -insets.bottom,
                    left: 0,
                    right: 0,
                    top: -insets.top,
                    transform: [{
                        translateY: peekAnim.interpolate({
                            inputRange: [0, SCREEN_HEIGHT],
                            outputRange: [SCREEN_HEIGHT, 0],
                            extrapolate: 'clamp',
                        }),
                    }],
                },
            ]}
            pointerEvents={visible ? 'auto' : 'none'}
        >
            {/* 设置页面内容 — 仅 visible 时渲染（与 GraphOverlay 对称） */}
            <View style={{ flex: 1 }}>
                {visible && (
                    <View style={{ flex: 1, backgroundColor: '#F4F5F9' }}>
                        {/* 安全区占位 */}
                        <View style={{ height: insets.top, backgroundColor: '#F4F5F9' }} />
                        <ProfileScreen
                            navigation={navigation}
                            onScroll={handleScroll}
                            onScrollEndDrag={handleScrollEndDrag}
                        />
                    </View>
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
    // 与 GraphOverlay 完全对称：overlay 无背景色
    overlay: {
        position: 'absolute',
        zIndex: 100,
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
