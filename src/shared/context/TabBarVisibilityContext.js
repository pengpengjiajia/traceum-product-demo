/**
 * TabBarVisibilityContext — 控制底部胶囊 Tab Bar 的可见性
 * 
 * 当设置覆盖层、图谱等全屏面板打开时，通知 Tab Bar 向下滑出隐藏。
 * 动画速度与面板弹出同步，偏慢偏流畅。
 */
import React, { createContext, useContext, useRef, useCallback } from 'react';
import { Animated, Easing } from 'react-native';

const TabBarVisibilityContext = createContext(null);

export function TabBarVisibilityProvider({ children }) {
    // 0 = 可见，1 = 隐藏
    const hideAnim = useRef(new Animated.Value(0)).current;

    const hide = useCallback(() => {
        Animated.timing(hideAnim, {
            toValue: 1,
            duration: 420,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            useNativeDriver: true,
        }).start();
    }, [hideAnim]);

    const show = useCallback(() => {
        Animated.timing(hideAnim, {
            toValue: 0,
            duration: 420,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            useNativeDriver: true,
        }).start();
    }, [hideAnim]);

    return (
        <TabBarVisibilityContext.Provider value={{ hideAnim, hide, show }}>
            {children}
        </TabBarVisibilityContext.Provider>
    );
}

export function useTabBarVisibility() {
    return useContext(TabBarVisibilityContext);
}
