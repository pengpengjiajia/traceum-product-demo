import { useRef, useState, useCallback } from "react";
import { Animated, PanResponder, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

/**
 * useDrawer
 * 封装 Wishlist 侧边抽屉的动画状态和手势控制。
 */
export function useDrawer() {
    const DRAWER_WIDTH = width * 0.75;

    const [isDrawerOpen, setDrawerOpen] = useState(false);
    const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;

    const openDrawer = useCallback(() => {
        setDrawerOpen(true);
        Animated.parallel([
            Animated.spring(drawerAnim, {
                toValue: 0, useNativeDriver: true, tension: 65, friction: 11,
            }),
            Animated.timing(overlayOpacity, {
                toValue: 1, duration: 250, useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const closeDrawer = useCallback(() => {
        Animated.parallel([
            Animated.timing(drawerAnim, {
                toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true,
            }),
            Animated.timing(overlayOpacity, {
                toValue: 0, duration: 200, useNativeDriver: true,
            }),
        ]).start(() => setDrawerOpen(false));
    }, []);

    const drawerPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: (evt) => {
                return evt.nativeEvent.pageX < 20 && !isDrawerOpen;
            },
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                return (
                    evt.nativeEvent.pageX < 40 &&
                    gestureState.dx > 10 &&
                    Math.abs(gestureState.dy) < 30
                );
            },
            onPanResponderMove: (evt, gestureState) => {
                if (gestureState.dx > 0) {
                    const newValue = Math.min(0, -DRAWER_WIDTH + gestureState.dx);
                    drawerAnim.setValue(newValue);
                    overlayOpacity.setValue(Math.min(1, gestureState.dx / DRAWER_WIDTH));
                }
            },
            onPanResponderRelease: (evt, gestureState) => {
                if (gestureState.dx > DRAWER_WIDTH * 0.3) {
                    openDrawer();
                } else {
                    closeDrawer();
                }
            },
        }),
    ).current;

    return {
        isDrawerOpen, openDrawer, closeDrawer,
        drawerAnim, overlayOpacity, drawerPanResponder,
        DRAWER_WIDTH,
    };
}
