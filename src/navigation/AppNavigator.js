/**
 * AppNavigator - 全局导航配置
 *
 * 职责：定义 Tab 导航 + Stack 导航的完整路由树。
 * App.js 只负责字体加载和 Provider 包裹，所有导航逻辑在此文件中管理。
 *
 * Tab Bar: 居中悬浮胶囊，3 个 Tab（仓库/当下/想法）
 * 「我的」: 从仓库页面右上角 ⚙️ 进入（Stack 页面）
 */
import React from "react";
import { View, Animated, StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  TabBarVisibilityProvider,
  useTabBarVisibility,
} from "@shared/context/TabBarVisibilityContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";

// Tab 页面（3 个主 Tab）
import HomeScreen from "@features/Warehouse/screens/HomeScreen";
import ThoughtsScreen from "@features/Thought/screens/ThoughtsScreen";
import ScheduleScreen from "@features/Schedule/screens/ScheduleScreen";
import ProfileScreen from "@features/Profile/screens/ProfileScreen";
import PlanPanoramaScreen from "@features/Schedule/screens/PlanPanoramaScreen";
import EnergyArcDetailScreen from "@features/Schedule/screens/EnergyArcDetailScreen";

// Feature 路由配置
import { museumRoutes } from "@features/Warehouse/routes";
import { thoughtRoutes } from "@features/Thought/routes";
import { profileRoutes } from "@features/Profile/routes";
import Bounceable from "@shared/components/ui/Bounceable";
import { FLOATING_PILL, TAB_BAR } from "@shared/theme";
import { getScreenProductName } from "@shared/navigation/screenNames";

// 合并所有 Feature 路由
const featureRoutes = [...museumRoutes, ...thoughtRoutes, ...profileRoutes];

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// --- Tab 配置 ---
const TAB_CONFIG = {
  Warehouse: {
    icon: "home",
    iconOutline: "home-outline",
    color: "#1C1C1E",
  },
  Thoughts: {
    icon: "bulb",
    iconOutline: "bulb-outline",
    color: "#1C1C1E",
  },
  Schedule: {
    icon: "calendar",
    iconOutline: "calendar-outline",
    color: "#1C1C1E",
  },
};

// --- 悬浮胶囊 Tab Bar ---
const FloatingCapsuleTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const bottomOffset = insets.bottom > 0 ? insets.bottom - 16 : 6;
  const tabBarVis = useTabBarVisibility();
  const ac = useAdaptiveColors();
  const { isWallpaperDark } = useWallpaper();
  const translateY =
    tabBarVis?.hideAnim?.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 100],
      extrapolate: "clamp",
    }) || 0;
  const blurIntensity = isWallpaperDark
    ? FLOATING_PILL.blurIntensityDark
    : FLOATING_PILL.blurIntensityLight;
  const blurTint = isWallpaperDark ? FLOATING_PILL.tintDark : FLOATING_PILL.tintLight;
  const washColor = isWallpaperDark ? FLOATING_PILL.washDark : FLOATING_PILL.washLight;
  const surfaceColor = isWallpaperDark
    ? FLOATING_PILL.surfaceDark
    : FLOATING_PILL.surfaceLight;
  const borderColor = isWallpaperDark ? FLOATING_PILL.borderColorDark : FLOATING_PILL.borderColor;
  const borderBottomColor = isWallpaperDark
    ? FLOATING_PILL.borderBottomColorDark
    : FLOATING_PILL.borderBottomColor;
  const bevelTopColor = isWallpaperDark
    ? FLOATING_PILL.bevelTopColorDark
    : FLOATING_PILL.bevelTopColorLight;
  const bevelBottomColor = isWallpaperDark
    ? FLOATING_PILL.bevelBottomColorDark
    : FLOATING_PILL.bevelBottomColorLight;

  return (
    <Animated.View
      style={{ height: 0, overflow: "visible", transform: [{ translateY }] }}
    >
      <View
        style={[capsuleStyles.wrapper, { bottom: bottomOffset }]}
        pointerEvents="box-none"
      >
        {/* 第3层：氛围光 */}
        <View style={capsuleStyles.shadowLayer3}>
          {/* 第2层：弥散光 */}
          <View style={capsuleStyles.shadowLayer2}>
            {/* 第1层：本影 + 内容 */}
            <View
              style={[
                capsuleStyles.capsule,
                { borderColor, borderBottomColor },
              ]}
            >
              <BlurView
                tint={blurTint}
                intensity={blurIntensity}
                style={capsuleStyles.blur}
              />
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: surfaceColor },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: washColor },
                ]}
              />
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    borderTopWidth: StyleSheet.hairlineWidth * 2,
                    borderTopColor: bevelTopColor,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: bevelBottomColor,
                    borderLeftColor: "transparent",
                    borderRightColor: "transparent",
                  },
                ]}
                pointerEvents="none"
              />
              <View style={capsuleStyles.content}>
                {state.routes.map((route, index) => {
                  const isFocused = state.index === index;
                  const config = TAB_CONFIG[route.name];
                  if (!config) return null;

                  const onPress = () => {
                    const event = navigation.emit({
                      type: "tabPress",
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!isFocused && !event.defaultPrevented) {
                      navigation.navigate(route.name);
                    }
                  };

                  const onLongPress = () => {
                    navigation.emit({
                      type: "tabLongPress",
                      target: route.key,
                    });
                  };

                  const activeColor = ac.isDark
                    ? config.color === "#1C1C1E"
                      ? "#F4F5F9"
                      : config.color
                    : config.color;
                  const inactiveColor = ac.isDark ? "#8E8E93" : "#8E8E93";

                  return (
                    <CapsuleTabItem
                      key={route.key}
                      iconName={isFocused ? config.icon : config.iconOutline}
                      color={isFocused ? activeColor : inactiveColor}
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

// --- 单个 Tab 按钮 ---
const CapsuleTabItem = ({ iconName, color, onPress, onLongPress }) => {
  return (
    <Bounceable onPress={onPress} onLongPress={onLongPress} style={capsuleStyles.tabItem}>
      <Ionicons name={iconName} size={TAB_BAR.iconSize} color={color} />
    </Bounceable>
  );
};

const capsuleStyles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 999,
  },
  // 第3层：氛围光
  shadowLayer3: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.018,
    shadowRadius: 7.5,
  },
  // 第2层：弥散光
  shadowLayer2: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.024,
    shadowRadius: 3.6,
  },
  // 第1层：本影 + 内容
  capsule: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: "transparent",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: FLOATING_PILL.borderColor,
    borderBottomColor: FLOATING_PILL.borderBottomColor,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 12,
  },
  blur: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: TAB_BAR.height,
    paddingHorizontal: TAB_BAR.paddingHorizontal,
    paddingVertical: TAB_BAR.paddingVertical,
    gap: TAB_BAR.gap,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    width: TAB_BAR.itemSize,
    height: TAB_BAR.itemSize,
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
          position: "absolute",
          height: 0,
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
      sceneContainerStyle={{ backgroundColor: "transparent" }}
    >
      <Tab.Screen
        name="Warehouse"
        component={HomeScreen}
        options={{ title: getScreenProductName("Warehouse") }}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{ title: getScreenProductName("Schedule") }}
      />
      <Tab.Screen
        name="Thoughts"
        component={ThoughtsScreen}
        options={{ title: getScreenProductName("Thoughts") }}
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
        <NavigationContainer onStateChange={() => {}}>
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
                title: getScreenProductName("Profile"),
                headerShown: true,
                headerShadowVisible: false,
                headerStyle: { backgroundColor: ac.pageBg },
              }}
            />

            {/* 规划全景页 */}
            <Stack.Screen
              name="PlanPanorama"
              component={PlanPanoramaScreen}
              options={{
                headerShown: false,
              }}
            />

            {/* 能量弧线详情 */}
            <Stack.Screen
              name="EnergyArcDetail"
              component={EnergyArcDetailScreen}
              options={{
                title: getScreenProductName("EnergyArcDetail"),
                headerShown: true,
                headerShadowVisible: false,
                headerStyle: { backgroundColor: ac.pageBg },
                headerBackTitle: "返回",
              }}
            />

            {/* Feature 注入页面 */}
            {featureRoutes.map((route) => (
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
