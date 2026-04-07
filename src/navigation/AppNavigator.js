/**
 * AppNavigator - 全局导航配置
 * 
 * 职责：定义 Tab 导航 + Stack 导航的完整路由树。
 * App.js 只负责字体加载和 Provider 包裹，所有导航逻辑在此文件中管理。
 * 
 * Tab Bar: 居中悬浮胶囊，3 个 Tab（仓库/想法/规划）
 * 「我的」: 从仓库页面右上角 ⚙️ 进入（Stack 页面）
 */
import React from 'react';
import { View, Animated, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarVisibilityProvider, useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

// Tab 页面（3 个主 Tab）
import HomeScreen from '@features/Warehouse/screens/HomeScreen';
import ThoughtsScreen from '@features/Thought/screens/ThoughtsScreen';
import ScheduleScreen from '@features/Schedule/screens/ScheduleScreen';
import ProfileScreen from '@features/Profile/screens/ProfileScreen';
import PlanPanoramaScreen from '@features/Schedule/screens/PlanPanoramaScreen';
import EnergyArcDetailScreen from '@features/Schedule/screens/EnergyArcDetailScreen';

// Feature 路由配置
import { museumRoutes } from '@features/Warehouse/routes';
import { thoughtRoutes } from '@features/Thought/routes';
import { profileRoutes } from '@features/Profile/routes';
import Bounceable from '@shared/components/ui/Bounceable';

// 合并所有 Feature 路由
const featureRoutes = [...museumRoutes, ...thoughtRoutes, ...profileRoutes];

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// --- Tab 配置 ---
const TAB_CONFIG = {
    Warehouse: {
        icon: 'home',
        iconOutline: 'home-outline',
        color: '#1C1C1E',
    },
    Thoughts: {
        icon: 'bulb',
        iconOutline: 'bulb-outline',
        color: '#1C1C1E',
    },
    Schedule: {
        icon: 'calendar',
        iconOutline: 'calendar-outline',
        color: '#1C1C1E',
    },
};

// --- 悬浮胶囊 Tab Bar ---
const FloatingCapsuleTabBar = ({ state, descriptors, navigation }) => {
    const insets = useSafeAreaInsets();
    const bottomOffset = insets.bottom > 0 ? insets.bottom - 16 : 6;
    const tabBarVis = useTabBarVisibility();
    const ac = useAdaptiveColors();
    const translateY = tabBarVis?.hideAnim?.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 100],
        extrapolate: 'clamp',
    }) || 0;

    return (
        <Animated.View style={{ height: 0, overflow: 'visible', transform: [{ translateY }] }}>
            <View style={[capsuleStyles.wrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
                {/* 第3层：氛围光 */}
                <View style={capsuleStyles.shadowLayer3}>
                    {/* 第2层：弥散光 */}
                    <View style={capsuleStyles.shadowLayer2}>
                        {/* 第1层：本影 + 内容 */}
                        <View style={[capsuleStyles.capsule, ac.isDark && {
                            borderColor: 'rgba(255,255,255,0.35)',
                            borderBottomColor: 'rgba(255,255,255,0.15)',
                        }]}>
                            <BlurView
                                tint={ac.isDark ? 'light' : 'default'}
                                intensity={ac.isDark ? 50 : 35}
                                style={capsuleStyles.blur}
                            />
                            <View style={[StyleSheet.absoluteFill, { 
                                backgroundColor: ac.isDark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.15)' 
                            }]} />
                            <View style={[StyleSheet.absoluteFill, {
                                borderTopWidth: StyleSheet.hairlineWidth * 2,
                                borderTopColor: ac.isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                                borderBottomWidth: StyleSheet.hairlineWidth,
                                borderBottomColor: ac.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                                borderLeftColor: 'transparent',
                                borderRightColor: 'transparent',
                            }]} pointerEvents="none" />
                            <View style={capsuleStyles.content}>
                                {state.routes.map((route, index) => {
                                    const isFocused = state.index === index;
                                    const config = TAB_CONFIG[route.name];
                                    if (!config) return null;

                                    const onPress = () => {
                                        const event = navigation.emit({
                                            type: 'tabPress',
                                            target: route.key,
                                            canPreventDefault: true,
                                        });
                                        if (!isFocused && !event.defaultPrevented) {
                                            navigation.navigate(route.name);
                                        }
                                    };

                                    const onLongPress = () => {
                                        navigation.emit({
                                            type: 'tabLongPress',
                                            target: route.key,
                                        });
                                    };

                                    const activeColor = ac.isDark
                                        ? (config.color === '#1C1C1E' ? '#F4F5F9' : config.color)
                                        : config.color;
                                    const inactiveColor = ac.isDark ? '#8E8E93' : '#8E8E93';

                                    return (
                                        <CapsuleTabItem
                                            key={route.key}
                                            iconName={isFocused ? config.icon : config.iconOutline}
                                            color={isFocused ? activeColor : inactiveColor}
                                            isFocused={isFocused}
                                            onPress={onPress}
                                            onLongPress={onLongPress}
                                        />
                                    );
                                })}
                            </View>
                        </View>
                    </View>
                </View>
            </View>
        </Animated.View>
    );
};

// --- 单个 Tab 按钮（带缩放动画）---
const CapsuleTabItem = ({ iconName, color, isFocused, onPress, onLongPress }) => {
    const scaleValue = React.useRef(new Animated.Value(1)).current;

    React.useEffect(() => {
        Animated.spring(scaleValue, {
            toValue: isFocused ? 1.15 : 1,
            friction: 4,
            tension: 100,
            useNativeDriver: true,
        }).start();
    }, [isFocused]);

    return (
        <Bounceable
            onPress={onPress}
            onLongPress={onLongPress}
           
            style={capsuleStyles.tabItem}
        >
            <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
                {/* 弥散发光底座背景 — 仅亮色 Tab 有光晕，深色跳过避免灰点 */}
                {isFocused && color !== '#1C1C1E' && (
                    <View style={[
                        StyleSheet.absoluteFillObject,
                        {
                            backgroundColor: color,
                            borderRadius: 20,
                            top: 2, bottom: 2, left: 2, right: 2,
                            opacity: 0.15,
                            shadowColor: color,
                            shadowOffset: { width: 0, height: 0 },
                            shadowOpacity: 0.6,
                            shadowRadius: 12,
                        }
                    ]} />
                )}

                <Ionicons
                    name={iconName}
                    size={26}
                    color={color}
                    style={
                        isFocused && color === '#1C1C1E'
                            ? {
                                textShadowColor: 'rgba(245, 158, 11, 0.5)',
                                textShadowOffset: { width: 0, height: 0 },
                                textShadowRadius: 10,
                            }
                            : undefined
                    }
                />
            </Animated.View>
        </Bounceable>
    );
};

const capsuleStyles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 999,
    },
    // 第3层：氛围光
    shadowLayer3: {
        borderRadius: 20,
        borderCurve: 'continuous',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.018,
        shadowRadius: 15,
    },
    // 第2层：弥散光
    shadowLayer2: {
        borderRadius: 20,
        borderCurve: 'continuous',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.024,
        shadowRadius: 6,
    },
    // 第1层：本影 + 内容
    capsule: {
        borderRadius: 20,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
        borderBottomColor: 'rgba(0,0,0,0.04)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
        elevation: 12,
    },
    blur: {
        ...StyleSheet.absoluteFillObject,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 28,
        paddingVertical: 10,
        gap: 36,
    },
    tabItem: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 36,
    },

});

// --- 底部 Tab 导航器（3 个 Tab + 悬浮胶囊）---
function MainTabs() {
    return (
        <Tab.Navigator
            initialRouteName="Schedule"
            tabBar={(props) => <FloatingCapsuleTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    position: 'absolute',
                    height: 0,
                    borderTopWidth: 0,
                    elevation: 0,
                },
            }}
            sceneContainerStyle={{ backgroundColor: 'transparent' }}
        >
            <Tab.Screen
                name="Warehouse"
                component={HomeScreen}
                options={{ title: '仓库' }}
            />
            <Tab.Screen
                name="Schedule"
                component={ScheduleScreen}
                options={{ title: '规划' }}
            />
            <Tab.Screen
                name="Thoughts"
                component={ThoughtsScreen}
                options={{ title: '想法' }}
            />
        </Tab.Navigator>
    );
}

// --- 主导航器 (Stack + Tab 嵌套) ---
export default function AppNavigator() {
    const ac = useAdaptiveColors();
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            {/*
             * onSave / onDelete 回调通过 route.params 传递的问题说明：
             * 
             * React Navigation 会对 route.params 中的非序列化值（函数）发出警告。
             * 目前 onSave/onDelete 回调深度嵌入了 6+ 个页面（30+ 处调用），
             * 贸然全面替换风险极高。
             * 
             * 短期方案：通过自定义 state validation 过滤掉已知安全的函数参数。
             * 长期方案：逐步迁移到 EventBus (@shared/utils/eventBus.js)。
             * 
             * 注意：此 App 不使用 state persistence（状态持久化），
             * 所以 onSave 函数不可序列化这件事不会造成任何实际问题。
             */}
            <TabBarVisibilityProvider>
                <NavigationContainer
                    onStateChange={() => { }}
                >
                    <Stack.Navigator
                        initialRouteName="Main"
                        screenOptions={{
                            headerTintColor: ac.text1,
                            headerBackTitleVisible: false,
                        }}
                    >
                        {/* 主界面 (包含底部导航的 Tab 页) */}
                        <Stack.Screen
                            name="Main"
                            component={MainTabs}
                            options={{ headerShown: false }}
                        />

                        {/* 设置/我的页面（从仓库右上角 ⚙️ 进入） */}
                        <Stack.Screen
                            name="Profile"
                            component={ProfileScreen}
                            options={{
                                title: '设置',
                                headerShown: true,
                                headerShadowVisible: false,
                                headerStyle: { backgroundColor: ac.pageBg },
                            }}
                        />

                        {/* 规划全景二级页面 */}
                        <Stack.Screen
                            name="PlanPanorama"
                            component={PlanPanoramaScreen}
                            options={{
                                title: '规划全景',
                                headerShown: true,
                                headerShadowVisible: false,
                                headerStyle: { backgroundColor: ac.pageBg },
                                headerBackTitle: '返回',
                            }}
                        />

                        {/* 能量弧线详情 */}
                        <Stack.Screen
                            name="EnergyArcDetail"
                            component={EnergyArcDetailScreen}
                            options={{
                                title: '能量弧线',
                                headerShown: true,
                                headerShadowVisible: false,
                                headerStyle: { backgroundColor: ac.pageBg },
                                headerBackTitle: '返回',
                            }}
                        />

                        {/* Feature 注入页面 */}
                        {featureRoutes.map(route => (
                            <Stack.Screen
                                key={route.name}
                                name={route.name}
                                component={route.component}
                                options={route.options}
                            />
                        ))}
                    </Stack.Navigator>
                </NavigationContainer>
            </TabBarVisibilityProvider>
        </GestureHandlerRootView>
    );
}
