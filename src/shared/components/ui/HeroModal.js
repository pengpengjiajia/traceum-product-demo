/**
 * HeroModal — 通用物理扩散英雄动画
 *
 * 将任意元素以弹簧动画从其屏幕位置扩散到全屏 Modal。
 *
 * 用法：
 *   const heroRef = useRef();
 *
 *   <HeroModal
 *     ref={heroRef}
 *     renderContent={({ onClose }) => <YourFullContent onClose={onClose} />}
 *   >
 *     <YourThumbnail />
 *   </HeroModal>
 *
 *   // 触发展开（通常在 onLongPress 里）：
 *   heroRef.current?.expand();
 *
 * 动效：
 *   - 展开：从元素测量到的 {x,y,width,height} 弹簧扩散到全屏
 *   - 关闭：弹簧收回原位后关闭 Modal
 *   - borderRadius 跟随缩放过渡
 */

import React, {
    useRef, useCallback, useState, useImperativeHandle, forwardRef,
} from 'react';
import {
    View, Modal, Animated, StyleSheet, Dimensions, Platform, StatusBar,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const STATUS_BAR_H = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

const SPRING_OPEN  = { tension: 120, friction: 9, useNativeDriver: false };
const SPRING_CLOSE = { tension: 160, friction: 14, useNativeDriver: false };

const HeroModal = forwardRef(({
    children,
    renderContent,
    originBorderRadius = 20,
    isDark = false,
}, ref) => {
    const containerRef = useRef(null);
    const [visible, setVisible] = useState(false);

    // 动画值（不能用 nativeDriver 因为要驱动 width/height/top/left）
    const animX      = useRef(new Animated.Value(0)).current;
    const animY      = useRef(new Animated.Value(0)).current;
    const animW      = useRef(new Animated.Value(SCREEN_W)).current;
    const animH      = useRef(new Animated.Value(SCREEN_H)).current;
    const animRadius = useRef(new Animated.Value(0)).current;
    const animOpacity = useRef(new Animated.Value(0)).current;

    // 记录原始 rect，用于 collapse
    const originRect = useRef({ x: 0, y: 0, width: SCREEN_W, height: SCREEN_H });

    // ── 展开 ──
    const expand = useCallback(() => {
        if (!containerRef.current) return;

        containerRef.current.measure((ox, oy, width, height, pageX, pageY) => {
            const rect = { x: pageX, y: pageY - STATUS_BAR_H, width, height };
            originRect.current = rect;

            // 初始化到元素位置
            animX.setValue(rect.x);
            animY.setValue(rect.y);
            animW.setValue(rect.width);
            animH.setValue(rect.height);
            animRadius.setValue(originBorderRadius);
            animOpacity.setValue(0);

            setVisible(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            // 弹簧扩散到全屏
            Animated.parallel([
                Animated.spring(animX,       { toValue: 0,              ...SPRING_OPEN }),
                Animated.spring(animY,       { toValue: 0,              ...SPRING_OPEN }),
                Animated.spring(animW,       { toValue: SCREEN_W,       ...SPRING_OPEN }),
                Animated.spring(animH,       { toValue: SCREEN_H,       ...SPRING_OPEN }),
                Animated.spring(animRadius,  { toValue: 0,              ...SPRING_OPEN }),
                Animated.timing(animOpacity, { toValue: 1, duration: 120, useNativeDriver: false }),
            ]).start();
        });
    }, [animX, animY, animW, animH, animRadius, animOpacity, originBorderRadius]);

    // ── 收起 ──
    const collapse = useCallback(() => {
        const rect = originRect.current;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        Animated.parallel([
            Animated.spring(animX,       { toValue: rect.x,     ...SPRING_CLOSE }),
            Animated.spring(animY,       { toValue: rect.y,     ...SPRING_CLOSE }),
            Animated.spring(animW,       { toValue: rect.width, ...SPRING_CLOSE }),
            Animated.spring(animH,       { toValue: rect.height,...SPRING_CLOSE }),
            Animated.spring(animRadius,  { toValue: originBorderRadius, ...SPRING_CLOSE }),
            Animated.timing(animOpacity, { toValue: 0, duration: 150, useNativeDriver: false }),
        ]).start(({ finished }) => {
            if (finished) setVisible(false);
        });
    }, [animX, animY, animW, animH, animRadius, animOpacity, originBorderRadius]);

    // 对外暴露 expand / collapse
    useImperativeHandle(ref, () => ({ expand, collapse }), [expand, collapse]);

    return (
        <>
            {/* 原始元素包裹（用于 measure） */}
            <View ref={containerRef} collapsable={false}>
                {children}
            </View>

            {/* Hero Modal */}
            <Modal
                visible={visible}
                transparent
                animationType="none"
                statusBarTranslucent
                onRequestClose={collapse}
            >
                {/* 背景蒙层 */}
                <Animated.View
                    style={[StyleSheet.absoluteFill, { opacity: animOpacity }]}
                    pointerEvents="none"
                >
                    <BlurView
                        intensity={isDark ? 50 : 30}
                        tint={isDark ? 'dark' : 'light'}
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={[StyleSheet.absoluteFill, {
                        backgroundColor: isDark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.15)',
                    }]} />
                </Animated.View>

                {/* 扩散容器 */}
                <Animated.View style={[
                    styles.heroContainer,
                    {
                        left: animX,
                        top: animY,
                        width: animW,
                        height: animH,
                        borderRadius: animRadius,
                        overflow: 'hidden',
                    },
                ]}>
                    {renderContent?.({ onClose: collapse })}
                </Animated.View>
            </Modal>
        </>
    );
});

HeroModal.displayName = 'HeroModal';

const styles = StyleSheet.create({
    heroContainer: {
        position: 'absolute',
        backgroundColor: '#FFFFFF',
        // 阴影只在展开过程中有意义（非全屏时）
        shadowColor: '#1C1C1E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
        elevation: 10,
    },
});

export default HeroModal;
