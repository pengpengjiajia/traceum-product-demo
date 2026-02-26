import React from "react";
import { View, Text, TextInput } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons"; // 使用 Expo 自带图标
import { BlurView } from "expo-blur";
import { Animated } from "react-native";
import {
  useFonts,
  NotoSerifSC_400Regular,
  NotoSerifSC_700Bold,
} from "@expo-google-fonts/noto-serif-sc";
import {
  useFonts as useSansFonts,
  NotoSansSC_300Light,
} from "@expo-google-fonts/noto-sans-sc";

import HomeScreen from "@features/Home/screens/HomeScreen";
import ThoughtsScreen from "@features/Thought/screens/ThoughtsScreen";
import ScheduleScreen from "@features/Schedule/screens/ScheduleScreen";
import ProfileScreen from "@features/Profile/screens/ProfileScreen";

import { museumRoutes } from "@features/Museum/routes";
import { thoughtRoutes } from "@features/Thought/routes";
import { profileRoutes } from "@features/Profile/routes";

const featureRoutes = [...museumRoutes, ...thoughtRoutes, ...profileRoutes];
import { ThemeProvider, useTheme } from "@shared/context/ThemeContext";

// 创建导航栈 (Stack Navigator)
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
  let inactiveColor = "#9CA3AF"; // Neutral Gray
  let iconSize = 24;
  let shadowStyle = {};

  if (routeName === "Warehouse") {
    iconName = focused ? "home" : "home-outline";
    activeColor = "#000000"; // Deep Blue or Black
  } else if (routeName === "Thoughts") {
    iconName = focused ? "bulb" : "bulb-outline";
    activeColor = "#F59E0B"; // Warm Amber
    if (focused) {
      shadowStyle = {
        textShadowColor: "rgba(245, 158, 11, 0.5)",
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
      };
    }
  } else if (routeName === "Schedule") {
    iconName = focused ? "calendar" : "calendar-outline";
    activeColor = "#000000"; // Teal or Black
  } else if (routeName === "Me") {
    iconName = focused ? "person" : "person-outline";
    activeColor = "#000000"; // Black
  }

  const color = focused ? activeColor : inactiveColor;

  return (
    <Animated.View
      style={[
        {
          transform: [{ scale: scaleValue }],
          justifyContent: "center",
          alignItems: "center",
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

// --- 定义 Tab 导航器 ---
function MainTabs() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true, // 恢复文字标签
        tabBarActiveTintColor: "#000",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarLabelStyle: {
          fontFamily: "NotoSerifSC_400Regular",
          fontSize: 10,
          marginBottom: 4,
        },
        tabBarStyle: {
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 10, // 安卓阴影
          backgroundColor: "transparent", // 透明背景，依靠 BlurView
          height: 80, // 增加高度容纳文字
          borderTopWidth: 0,
          paddingBottom: 25, // 为 iOS Home Indicator 留出空间
          paddingTop: 8,
          // 柔和的弥散阴影
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.05,
          shadowRadius: 10,
        },
        tabBarBackground: () => (
          <BlurView
            tint="light"
            intensity={80}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(255, 255, 255, 0.75)", // bg-white/80 approximate
            }}
          />
        ),
        tabBarItemStyle: {
          justifyContent: "center",
          alignItems: "center",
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
        options={{ title: "仓库" }}
      />
      <Tab.Screen
        name="Thoughts"
        component={ThoughtsScreen}
        options={{ title: "想法" }}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{ title: "规划" }}
      />
      <Tab.Screen
        name="Me"
        component={ProfileScreen}
        options={{ title: "我的" }}
      />
    </Tab.Navigator>
  );
}

import { GestureHandlerRootView } from "react-native-gesture-handler";

// --- 全局字体设置 (Global Font Setup) ---
// 覆盖 React Native 的 Text 和 TextInput 默认表现，应用思源黑体（细体）
if (!Text.defaultProps) Text.defaultProps = {};
Text.defaultProps.style = [{ fontFamily: "NotoSansSC_300Light" }];

// TextInput 也需要覆盖，否则占位符和输入文字还是系统默认字体
if (!TextInput.defaultProps) TextInput.defaultProps = {};
TextInput.defaultProps.style = [{ fontFamily: "NotoSansSC_300Light" }];

export default function App() {
  let [fontsLoaded] = useFonts({
    NotoSerifSC_400Regular,
    NotoSerifSC_700Bold,
  });

  let [fontsLoadedSans] = useSansFonts({
    NotoSansSC_300Light,
  });

  React.useEffect(() => {
    async function prepare() {
      // Keep splash screen visible while fonts load
      // await SplashScreen.preventAutoHideAsync();
    }
    prepare();
  }, []);

  if (!fontsLoaded || !fontsLoadedSans) {
    return null; // 这里可以替换成加载动画
  }

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Main"
            screenOptions={{
              headerTintColor: "#4A4A4A",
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
    </ThemeProvider>
  );
}
