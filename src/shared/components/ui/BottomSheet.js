/**
 * BottomSheet — 跨平台通用底部弹出壳层
 *
 * 纯壳层组件，零业务逻辑：
 *   Modal(transparent) + Animated.spring + PanResponder 拖拽关闭
 *   内容通过 children 注入
 *
 * 跨平台：RN Modal + Animated + PanResponder（iOS / Android 行为一致）
 *
 * 【手势交互】
 *   向下拖拽卡片 → 卡片跟手移动 + 遮罩同步变淡
 *   松手时下移 > 120px → 关闭（先执行 onBeforeClose）
 *   松手时下移 < 120px → 弹簧回弹到原位
 *   点击遮罩 → 关闭
 *   Android 返回键 → 关闭
 *
 * 【键盘适配】
 *   键盘弹出时，卡片底部上移键盘高度，保持内容可见
 *   不使用 KeyboardAvoidingView（会推走整个卡片）
 *
 * Props:
 *   visible        — 是否显示
 *   onClose        — 关闭回调
 *   onBeforeClose  — 关闭前的异步回调（可选，用于保存等）
 *   height         — 弹出高度比例（默认 0.65）
 *   showGrabber    — 是否显示抓取手柄（默认 true）
 *   children       — 内容
 */

import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
    View, Modal, Animated, TouchableWithoutFeedback, PanResponder,
    StyleSheet, Dimensions, Keyboard, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DISMISS_THRESHOLD = 120;

export default function BottomSheet({
    visible,
    onClose,
    onBeforeClose,
    height = 0.65,
    showGrabber = true,
    children,
}) {
    const insets = useSafeAreaInsets();
    const ac = useAdaptiveColors('schedule');
    const sheetHeight = SCREEN_HEIGHT * height;
    const slideAnim = useRef(new Animated.Value(sheetHeight)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // ── 键盘高度追踪 ──
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSub = Keyboard.addListener(showEvent, (e) => {
            setKeyboardHeight(e.endCoordinates.height);
        });
        const hideSub = Keyboard.addListener(hideEvent, () => {
            setKeyboardHeight(0);
        });
        return () => { showSub.remove(); hideSub.remove(); };
    }, []);

    // Ref-Sync：PanResponder 闭包内需要最新的回调引用
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const onBeforeCloseRef = useRef(onBeforeClose);
    onBeforeCloseRef.current = onBeforeClose;
    const sheetHeightRef = useRef(sheetHeight);
    sheetHeightRef.current = sheetHeight;

    // ── 拖拽手势（PanResponder）──
    const panResponder = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) => {
            // 只在垂直拖拽 > 水平拖拽时捕获手势
            return gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.5;
        },
        onPanResponderGrant: () => {
            Keyboard.dismiss();
        },
        onPanResponderMove: (_, gs) => {
            // 向下拖拽跟手，向上拖拽加阻尼
            const dy = gs.dy > 0 ? gs.dy : gs.dy * 0.15;
            slideAnim.setValue(dy);
            // 遮罩透明度跟手变化
            const progress = Math.max(0, 1 - gs.dy / sheetHeightRef.current);
            fadeAnim.setValue(progress);
        },
        onPanResponderRelease: async (_, gs) => {
            if (gs.dy > DISMISS_THRESHOLD || gs.vy > 0.8) {
                // 超过阈值或速度足够 → 关闭
                if (onBeforeCloseRef.current) {
                    await onBeforeCloseRef.current();
                }
                Animated.parallel([
                    Animated.timing(slideAnim, {
                        toValue: sheetHeightRef.current,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                    Animated.timing(fadeAnim, {
                        toValue: 0,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                ]).start(() => {
                    onCloseRef.current?.();
                });
            } else {
                // 未超过阈值 → 弹簧回弹
                Animated.parallel([
                    Animated.spring(slideAnim, {
                        toValue: 0,
                        damping: 20,
                        stiffness: 300,
                        useNativeDriver: true,
                    }),
                    Animated.timing(fadeAnim, {
                        toValue: 1,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                ]).start();
            }
        },
    }), [slideAnim, fadeAnim]);

    // ── 打开/关闭动画 ──
    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    damping: 28,
                    stiffness: 300,
                    mass: 0.8,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 280,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            slideAnim.setValue(sheetHeight);
            fadeAnim.setValue(0);
        }
    }, [visible, sheetHeight]);

    // ── 点击遮罩 / Android 返回键关闭 ──
    const handleClose = useCallback(async () => {
        Keyboard.dismiss();
        if (onBeforeClose) {
            await onBeforeClose();
        }
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: sheetHeight,
                duration: 180, // 退出比进入快（spring体感~300ms的60%）
                useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 180,
                useNativeDriver: true,
            }),
        ]).start(() => {
            onClose();
        });
    }, [onClose, onBeforeClose, slideAnim, fadeAnim, sheetHeight]);

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            onRequestClose={handleClose}
        >
            {/* 半透明遮罩 */}
            <TouchableWithoutFeedback onPress={handleClose}>
                <Animated.View style={[st.backdrop, { opacity: fadeAnim }]} />
            </TouchableWithoutFeedback>

            {/* 弹出卡片 — 键盘弹出时底部留出键盘空间 */}
            <View style={[st.cardWrapper, { paddingBottom: keyboardHeight }]}>
                <Animated.View
                    style={[
                        st.card,
                        {
                            backgroundColor: ac.isDark ? '#2C2C2E' : '#FFFFFF',
                            maxHeight: SCREEN_HEIGHT - (insets.top || 20) - 20,
                            paddingBottom: keyboardHeight > 0 ? 8 : (insets.bottom || 16),
                            transform: [{ translateY: slideAnim }],
                        },
                    ]}
                    {...panResponder.panHandlers}
                >
                    {/* 抓取手柄 */}
                    {showGrabber && (
                        <View style={st.grabberWrap}>
                            <View style={[st.grabber, { backgroundColor: ac.isDark ? '#48484A' : '#D1D1D6' }]} />
                        </View>
                    )}

                    {/* 内容插槽 */}
                    {children}
                </Animated.View>
            </View>
        </Modal>
    );
}

const st = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.35)',
    },
    cardWrapper: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 20,
    },
    grabberWrap: {
        alignItems: 'center',
        paddingTop: 10,
        paddingBottom: 4,
    },
    grabber: {
        width: 36,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#D1D1D6',
    },
});
