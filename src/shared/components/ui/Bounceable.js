/**
 * Bounceable — 弹簧触感按压组件
 *
 * 替代 TouchableOpacity 的廉价透明度效果，改为物理弹簧缩放。
 * 按下时缩小到 scaleTo（默认 0.96），松开后弹回原始大小。
 *
 * 使用 useNativeDriver: true 保证 60fps，不占 JS 线程。
 *
 * Props:
 *   haptic  — 按下时触发触觉反馈（默认 false）
 *
 * 用法:
 *   <Bounceable onPress={...}>
 *     <View>...</View>
 *   </Bounceable>
 *
 *   <Bounceable onPress={...} scaleTo={0.93} haptic>   // 更强的按压感 + 振动
 *     ...
 *   </Bounceable>
 */

import React, { useRef, useCallback } from 'react';
import { Animated, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';

const Bounceable = React.memo(React.forwardRef(({
    children,
    onPress,
    onLongPress,
    delayLongPress,
    scaleTo = 0.96,
    style,
    contentStyle,
    disabled = false,
    hitSlop,
    haptic = false,
    onPressIn,
    onPressOut,
    ...pressableProps
}, ref) => {
    const scale = useRef(new Animated.Value(1)).current;

    const animatePressIn = useCallback((event) => {
        onPressIn?.(event);
        if (haptic) Haptics.selectionAsync();
        Animated.spring(scale, {
            toValue: scaleTo,
            useNativeDriver: true,
            speed: 40,
            bounciness: 0,
        }).start();
    }, [scale, scaleTo, haptic, onPressIn]);

    const animatePressOut = useCallback((event) => {
        onPressOut?.(event);
        Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 24,
            bounciness: 4,
        }).start();
    }, [scale, onPressOut]);

    return (
        <Pressable
            {...pressableProps}
            ref={ref}
            onPress={onPress}
            onLongPress={onLongPress}
            delayLongPress={delayLongPress}
            onPressIn={animatePressIn}
            onPressOut={animatePressOut}
            disabled={disabled}
            hitSlop={hitSlop}
        >
            <Animated.View style={[style, contentStyle, { transform: [{ scale }] }]}>
                {children}
            </Animated.View>
        </Pressable>
    );
}));

Bounceable.displayName = 'Bounceable';

export default Bounceable;
