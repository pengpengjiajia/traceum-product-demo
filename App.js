import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons'; // 使用 Expo 自带图标

import HomeScreen from './screens/HomeScreen';
import AddItemScreen from './screens/AddItemScreen';
import BioDetailScreen from './screens/BioDetailScreen';
import StackDetailScreen from './screens/StackDetailScreen';
import ProfileScreen from './screens/ProfileScreen';
import ScheduleScreen from './screens/ScheduleScreen';
import ThoughtsScreen from './screens/ThoughtsScreen';
import MuseumScreen from './screens/MuseumScreen';
import MuseumDetailScreen from './screens/MuseumDetailScreen';
import StatisticsScreen from './screens/StatisticsScreen';
import ThoughtDetailScreen from './screens/ThoughtDetailScreen';
import DataManagementScreen from './screens/DataManagementScreen';
import { ThemeProvider, useTheme } from './context/ThemeContext';

// 创建导航栈 (Stack Navigator)
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// --- 定义 Tab 导航器 ---
function MainTabs() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false, // 隐藏 Tab 内部页面的默认标题栏
        tabBarActiveTintColor: theme.colors.tabBarActive, // 动态颜色
        tabBarInactiveTintColor: theme.colors.tabBarInactive, // 动态颜色
        tabBarStyle: {
          backgroundColor: theme.colors.card, // 动态背景
          borderTopColor: theme.colors.line,  // 动态边框
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Warehouse') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Schedule') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'Thoughts') {
            iconName = focused ? 'bulb' : 'bulb-outline';
          } else if (route.name === 'Me') {
            iconName = focused ? 'person' : 'person-outline'; // "我的"图标
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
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

import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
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

            {/* 添加实体页面 */}
            <Stack.Screen
              name="AddItem"
              component={AddItemScreen}
              options={{
                title: '添加实体详情',
              }}
            />

            {/* 实体传记详情 */}
            <Stack.Screen
              name="BioDetail"
              component={BioDetailScreen}
              options={{
                presentation: 'modal',
                headerShown: false,
              }}
            />

            {/* 堆叠详情 */}
            <Stack.Screen
              name="StackDetail"
              component={StackDetailScreen}
              options={{
                title: 'Stack',
              }}
            />

            {/* 实体博物馆 */}
            <Stack.Screen
              name="Museum"
              component={MuseumScreen}
              options={{
                headerShown: false, // Full screen immersive
              }}
            />


            {/* 博物馆详情 (老旧风格) */}
            <Stack.Screen
              name="MuseumDetail"
              component={MuseumDetailScreen}
              options={{
                presentation: 'card',
                headerShown: false,
              }}
            />

            {/* 思考详情 */}
            <Stack.Screen
              name="ThoughtDetail"
              component={ThoughtDetailScreen}
              options={{
                headerShown: false,
              }}
            />

            {/* 数据统计 */}
            <Stack.Screen
              name="Statistics"
              component={StatisticsScreen}
              options={{
                headerShown: false,
              }}
            />

            {/* 数据管理中心 */}
            <Stack.Screen
              name="DataManagement"
              component={DataManagementScreen}
              options={{
                headerShown: false,
              }}
            />

            {/* 想法堆详情 (复用 ThoughtsScreen) */}
            <Stack.Screen
              name="ThoughtPile"
              component={ThoughtsScreen}
              options={{
                title: '想法堆',
                headerShown: false, // ThoughtsScreen handles its own header area
              }}
            />

          </Stack.Navigator>
        </NavigationContainer>
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}
