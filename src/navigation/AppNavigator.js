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
import { View, Animated, Image, StyleSheet } from "react-native";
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
import { useLanguage } from "@shared/i18n";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";

// Tab 页面（3 个主 Tab）
import HomeScreen from "@features/Warehouse/screens/HomeScreen";
import ThoughtsScreen from "@features/Thought/screens/ThoughtsScreen";
import ScheduleScreen from "@features/Schedule/screens/ScheduleScreen";
import ProfileScreen from "@features/Profile/screens/ProfileScreen";
import PlanPanoramaScreen from "@features/Schedule/screens/PlanPanoramaScreen";

// Feature 路由配置
import { museumRoutes } from "@features/Warehouse/routes";
import { thoughtRoutes } from "@features/Thought/routes";
import { profileRoutes } from "@features/Profile/routes";
import { scheduleRoutes } from "@features/Schedule/routes";
import Bounceable from "@shared/components/ui/Bounceable";
import {
  TAB_BAR,
  getFloatingGlassMaterial,
} from "@shared/theme";
import { getScreenProductName } from "@shared/navigation/screenNames";

// 合并所有 Feature 路由
const featureRoutes = [
  ...museumRoutes,
  ...thoughtRoutes,
  ...profileRoutes,
  ...scheduleRoutes,
];

function getLocalizedFeatureOptions(route, translate) {
  const localizedTitle = getScreenProductName(route.name, translate);

  if (typeof route.options === "function") {
    return (props) => ({
      ...route.options(props),
      title: localizedTitle,
    });
  }

  return {
    ...route.options,
    title: localizedTitle,
  };
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const APP_TAB_ICON = require("../../assets/icon.png");
const APP_TAB_ICON_SIZE = 30;
const APP_TAB_ICON_RADIUS = 9;

// --- Tab 配置 ---
const TAB_CONFIG = {
  Warehouse: {
    icon: "home-outline",
    color: "#1C1C1E",
  },
  Thoughts: {
    icon: "document-text-outline",
    color: "#1C1C1E",
  },
  Schedule: {
    appIcon: true,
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
  const glassMaterial = getFloatingGlassMaterial({
    isDark: isWallpaperDark,
    supportsDenseBlur: true,
  });
  const translateY =
    tabBarVis?.hideAnim?.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 100],
      extrapolate: "clamp",
    }) || 0;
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
            {/* 第1层：本影 */}
            <View style={capsuleStyles.shadowCore}>
              <View style={capsuleStyles.capsule}>
                <BlurView
                  tint={glassMaterial.blurTint}
                  intensity={glassMaterial.blurIntensity}
                  style={capsuleStyles.blur}
                />
                <View
                  pointerEvents="none"
                  style={[
                    capsuleStyles.materialLayer,
                    { backgroundColor: glassMaterial.surfaceColor },
                  ]}
                />
                <View
                  pointerEvents="none"
                  style={[
                    capsuleStyles.materialLayer,
                    { backgroundColor: glassMaterial.washColor },
                  ]}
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
                        iconName={config.icon}
                        appIcon={config.appIcon}
                        isFocused={isFocused}
                        isDark={ac.isDark}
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
      </View>
    </Animated.View>
  );
};

// --- 单个 Tab 按钮 ---
const CapsuleTabItem = ({
  iconName,
  appIcon,
  color,
  isFocused,
  isDark,
  onPress,
  onLongPress,
}) => {
  const activeShadowColor = isDark
    ? "rgba(244,245,249,0.22)"
    : "rgba(28,28,30,0.18)";

  return (
    <Bounceable
      onPress={onPress}
      onLongPress={onLongPress}
      scaleTo={0.98}
      style={capsuleStyles.tabItem}
    >
      {appIcon ? (
        <EmbeddedAppIcon
          activeShadowColor={activeShadowColor}
          isDark={isDark}
          isFocused={isFocused}
        />
      ) : (
        <Ionicons
          name={iconName}
          size={TAB_BAR.iconSize}
          color={color}
          style={[
            capsuleStyles.tabIcon,
            isFocused && [
              capsuleStyles.tabIconActive,
              { textShadowColor: activeShadowColor },
            ],
          ]}
        />
      )}
    </Bounceable>
  );
};

const EmbeddedAppIcon = ({ activeShadowColor, isDark, isFocused }) => (
  <View style={capsuleStyles.tabAppIconSlot}>
    <View
      style={[
        capsuleStyles.tabAppIconShadow,
        !isFocused && capsuleStyles.tabAppIconInactive,
        isFocused && [
          capsuleStyles.tabAppIconShadowActive,
          { shadowColor: activeShadowColor },
        ],
      ]}
    >
      <View style={capsuleStyles.tabAppIconSurface}>
        <Image
          source={APP_TAB_ICON}
          resizeMode="cover"
          style={capsuleStyles.tabAppIconImage}
        />
        <View
          pointerEvents="none"
          style={[
            capsuleStyles.tabAppIconRim,
            {
              borderColor: isDark
                ? "rgba(244,245,249,0.16)"
                : "rgba(28,28,30,0.08)",
            },
          ]}
        />
        <View pointerEvents="none" style={capsuleStyles.tabAppIconWash} />
      </View>
    </View>
  </View>
);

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
    overflow: "visible",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.018,
    shadowRadius: 7.5,
  },
  // 第2层：弥散光
  shadowLayer2: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    overflow: "visible",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.024,
    shadowRadius: 3.6,
  },
  // 第1层：本影。阴影必须在裁切层外，否则会被裁成上下两条脏边。
  shadowCore: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    overflow: "visible",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.052,
    shadowRadius: 5,
    elevation: 8,
  },
  // 裁切 + 内容层：这里只做玻璃材质，不画离散边线。
  capsule: {
    borderRadius: TAB_BAR.radius,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  blur: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: TAB_BAR.radius,
  },
  materialLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: TAB_BAR.radius,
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
    position: "relative",
    overflow: "visible",
  },
  tabIcon: {
    zIndex: 1,
  },
  tabIconActive: {
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: TAB_BAR.activeIconShadowRadius,
  },
  tabAppIconSlot: {
    width: APP_TAB_ICON_SIZE,
    height: APP_TAB_ICON_SIZE,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  tabAppIconShadow: {
    width: APP_TAB_ICON_SIZE,
    height: APP_TAB_ICON_SIZE,
    borderRadius: APP_TAB_ICON_RADIUS,
    backgroundColor: "rgba(246,245,241,0.72)",
  },
  tabAppIconShadowActive: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.34,
    shadowRadius: TAB_BAR.activeIconShadowRadius,
  },
  tabAppIconInactive: {
    opacity: 0.62,
  },
  tabAppIconSurface: {
    flex: 1,
    borderRadius: APP_TAB_ICON_RADIUS,
    overflow: "hidden",
  },
  tabAppIconImage: {
    width: "100%",
    height: "100%",
  },
  tabAppIconRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: APP_TAB_ICON_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabAppIconWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
});

// --- 底部 Tab 导航器（3 个 Tab + 悬浮胶囊）---
function MainTabs() {
  const { t } = useLanguage();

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
        options={{ title: getScreenProductName("Warehouse", t) }}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{ title: getScreenProductName("Schedule", t) }}
      />
      <Tab.Screen
        name="Thoughts"
        component={ThoughtsScreen}
        options={{ title: getScreenProductName("Thoughts", t) }}
      />
    </Tab.Navigator>
  );
}

// --- 主导航器 (Stack + Tab 嵌套) ---
export default function AppNavigator() {
  const ac = useAdaptiveColors();
  const { t } = useLanguage();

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
                title: getScreenProductName("Profile", t),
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

            {/* Feature 注入页面 */}
            {featureRoutes.map((route) => (
              <Stack.Screen
                key={route.name}
                name={route.name}
                component={route.component}
                options={getLocalizedFeatureOptions(route, t)}
              />
            ))}
          </Stack.Navigator>
        </NavigationContainer>
      </TabBarVisibilityProvider>
    </GestureHandlerRootView>
  );
}
