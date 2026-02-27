/**
 * AppNavigator - 全局导航配置
 * 
 * 职责：定义 Tab 导航 + Stack 导航的完整路由树。
 * App.js 只负责字体加载和 Provider 包裹，所有导航逻辑在此文件中管理。
 */
import React from 'react';
import { Animated } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme } from '@shared/context/ThemeContext';

// Tab 页面（4 个主 Tab）
import HomeScreen from '@features/Home/screens/HomeScreen';
import ThoughtsScreen from '@features/Thought/screens/ThoughtsScreen';
import ScheduleScreen from '@features/Schedule/screens/ScheduleScreen';
import ProfileScreen from '@features/Profile/screens/ProfileScreen';

// Feature 路由配置
import { museumRoutes } from '@features/Museum/routes';
import { thoughtRoutes } from '@features/Thought/routes';
import { profileRoutes } from '@features/Profile/routes';

// 合并所有 Feature 路由
const featureRoutes = [...museumRoutes, ...thoughtRoutes, ...profileRoutes];

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// --- 动画图标组件 ---
const TabBarIcon = ({ focused, routeName }) => {
    const scaleValue = React.useRef(
        new Animated.Value(focused ? 1.1 : 1),
    ).current;

    React.useEffect(() => {
        Animated.spring(scaleValue, {
            toValue: focused ? 1.15 : 1,
            friction: 4,
            tension: 100,
            useNativeDriver: true,
        }).start();
    }, [focused]);

    let iconName;
    let activeColor;
    let inactiveColor = '#9CA3AF';
    let iconSize = 24;
    let shadowStyle = {};

    if (routeName === 'Warehouse') {
        iconName = focused ? 'home' : 'home-outline';
        activeColor = '#000000';
    } else if (routeName === 'Thoughts') {
        iconName = focused ? 'bulb' : 'bulb-outline';
        activeColor = '#F59E0B';
        if (focused) {
            shadowStyle = {
                textShadowColor: 'rgba(245, 158, 11, 0.5)',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 10,
            };
        }
    } else if (routeName === 'Schedule') {
        iconName = focused ? 'calendar' : 'calendar-outline';
        activeColor = '#000000';
    } else if (routeName === 'Me') {
        iconName = focused ? 'person' : 'person-outline';
        activeColor = '#000000';
    }

    const color = focused ? activeColor : inactiveColor;

    return (
        <Animated.View
            style={[
                {
                    transform: [{ scale: scaleValue }],
                    justifyContent: 'center',
                    alignItems: 'center',
                },
            ]}
        >
            <Ionicons
                name={iconName}
                size={iconSize}
                color={color}
                style={shadowStyle}
            />
        </Animated.View>
    );
};

// --- 底部 Tab 导航器 ---
function MainTabs() {
    const { theme } = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: '#000',
                tabBarInactiveTintColor: '#9CA3AF',
                tabBarLabelStyle: {
                    fontFamily: 'NotoSerifSC_400Regular',
                    fontSize: 10,
                    marginBottom: 4,
                },
                tabBarStyle: {
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    elevation: 10,
                    backgroundColor: 'transparent',
                    height: 80,
                    borderTopWidth: 0,
                    paddingBottom: 25,
                    paddingTop: 8,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: 0.05,
                    shadowRadius: 10,
                },
                tabBarBackground: () => (
                    <BlurView
                        tint="light"
                        intensity={80}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: 'rgba(255, 255, 255, 0.75)',
                        }}
                    />
                ),
                tabBarItemStyle: {
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: 0,
                },
                tabBarIcon: ({ focused }) => (
                    <TabBarIcon focused={focused} routeName={route.name} />
                ),
            })}
        >
            <Tab.Screen
                name="Warehouse"
                component={HomeScreen}
                options={{ title: '仓库' }}
            />
            <Tab.Screen
                name="Thoughts"
                component={ThoughtsScreen}
                options={{ title: '想法' }}
            />
            <Tab.Screen
                name="Schedule"
                component={ScheduleScreen}
                options={{ title: '规划' }}
            />
            <Tab.Screen
                name="Me"
                component={ProfileScreen}
                options={{ title: '我的' }}
            />
        </Tab.Navigator>
    );
}

// --- 主导航器 (Stack + Tab 嵌套) ---
export default function AppNavigator() {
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
            <NavigationContainer
                onStateChange={() => { }}
            >
                <Stack.Navigator
                    initialRouteName="Main"
                    screenOptions={{
                        headerTintColor: '#4A4A4A',
                        headerBackTitleVisible: false,
                    }}
                >
                    {/* 主界面 (包含底部导航的 Tab 页) */}
                    <Stack.Screen
                        name="Main"
                        component={MainTabs}
                        options={{ headerShown: false }}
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
        </GestureHandlerRootView>
    );
}
