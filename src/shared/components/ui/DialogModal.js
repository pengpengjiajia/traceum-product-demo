/**
 * DialogModal — 居中对话框壳层
 *
 * 纯壳层组件，零业务逻辑：
 *   Modal(transparent) + scale/fade 动画 + 点击遮罩关闭
 *   内容通过 children 注入
 *
 * Props:
 *   visible   — 是否显示
 *   onClose   — 关闭回调
 *   width     — 弹窗宽度（默认 SCREEN_W - 56）
 *   children  — 内容
 */

import React, { useEffect, useRef, useCallback } from 'react';
import {
    View, Modal, Animated, TouchableWithoutFeedback,
    StyleSheet, Dimensions,
} from 'react-native';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const { width: SCREEN_W } = Dimensions.get('window');

export default function DialogModal({
    visible,
    onClose,
    width = SCREEN_W - 56,
    children,
}) {
    const ac = useAdaptiveColors('schedule');
    const scaleAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const enterAnim = useRef(null);

    useEffect(() => {
        if (visible) {
            scaleAnim.setValue(0.88);
            fadeAnim.setValue(0);
            // 进入：spring 物理曲线（自然感）
            enterAnim.current = Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    damping: 22,
                    stiffness: 340,
                    mass: 0.8,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 180,
                    useNativeDriver: true,
                }),
            ]);
            enterAnim.current.start();
        }
    }, [fadeAnim, scaleAnim, visible]);

    const handleClose = useCallback(() => {
        // 中断进入动画（可中断铁律）
        if (enterAnim.current) enterAnim.current.stop();
        // 退出：比进入快（~65%），linear 更果断
        Animated.parallel([
            Animated.timing(scaleAnim, {
                toValue: 0.92,
                duration: 120,
                useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 120,
                useNativeDriver: true,
            }),
        ]).start(() => onClose());
    }, [fadeAnim, onClose, scaleAnim]);

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            onRequestClose={handleClose}
        >
            {/* 遮罩 */}
            <TouchableWithoutFeedback onPress={handleClose}>
                <Animated.View style={[st.backdrop, { opacity: fadeAnim }]} />
            </TouchableWithoutFeedback>

            {/* 居中卡片 */}
            <View style={st.center} pointerEvents="box-none">
                <Animated.View
                    style={[
                        st.card,
                        {
                            width,
                            backgroundColor: ac.isDark ? '#1C1C1E' : '#FFFFFF',
                            transform: [{ scale: scaleAnim }],
                            opacity: fadeAnim,
                        },
                    ]}
                >
                    {children}
                </Animated.View>
            </View>
        </Modal>
    );
}

const st = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        borderRadius: 20,
        paddingHorizontal: 24,
        paddingVertical: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 10,
    },
});
