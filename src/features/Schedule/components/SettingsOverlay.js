/**
 * SettingsOverlay — 底部上滑呼出的设置页面（Android 版）
 *
 * 关闭手势（3 种）：
 *   1. 顶部下拉 → RefreshControl（Android 原生下拉刷新机制，无手势冲突）
 *   2. 左右边缘横向滑动 → PanResponder（不与 ScrollView 垂直手势冲突）
 *   3. 导航返回（Android 系统返回键）
 *
 * 进入时自动隐藏底部 TabBar，退出时恢复。
 */

import React, { useRef, useCallback, useEffect, useMemo } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  PanResponder,
  RefreshControl,
  BackHandler,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import ProfileScreen from "@features/Profile/screens/ProfileScreen";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const EDGE_SWIPE_ZONE = 40; // 边缘滑动触发区域宽度
const EDGE_SWIPE_THRESHOLD = 80; // 横滑关闭阈值
const SETTINGS_OVERLAY_Z_INDEX = 1200;

const SettingsOverlay = ({ visible, peekAnim, onClose, navigation }) => {
  const insets = useSafeAreaInsets();
  const wasVisible = useRef(false);
  const ac = useAdaptiveColors("schedule");
  const tabBarVis = useTabBarVisibility();

  // ── 进入/退出时切换 TabBar 可见性 ──
  useEffect(() => {
    if (visible) {
      wasVisible.current = true;
      tabBarVis?.hide();
      return;
    }

    if (wasVisible.current) {
      wasVisible.current = false;
      tabBarVis?.show();
    }
  }, [visible, tabBarVis]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose?.();
  }, [onClose]);

  // ── 关闭手势 3：Android 系统返回键/侧滑返回 ──
  // ★ 当从设置内导航到子页面（如专注馆 DataCenter）时，Stack 中有多层路由。
  //   此时 BackHandler 不应拦截，让 React Navigation 的 Stack 正常 pop 子页面。
  //   只有当 Stack 回到 Main（无子页面）时，才拦截返回键关闭设置 overlay。
  useEffect(() => {
    if (!visible) return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      // 获取父级 Stack navigator 检查路由深度
      const stackNav = navigation?.getParent?.() || navigation;
      const stackState = stackNav?.getState?.();
      const stackRouteCount = stackState?.routes?.length || 1;
      if (stackRouteCount > 1) {
        // Stack 上有子页面（如 DataCenter），让 React Navigation 处理 pop
        return false;
      }
      handleClose();
      return true; // 阻止默认行为（退出 app）
    });
    return () => sub.remove();
  }, [visible, handleClose, navigation]);

  // ── 关闭手势 1：顶部下拉 → RefreshControl ──
  // Android 原生 pull-to-refresh 机制，与 ScrollView 完美兼容
  const handleRefreshClose = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    handleClose();
  }, [handleClose]);

  // ── 关闭手势 2：左右边缘横向滑动 ──
  // 横向手势不与 ScrollView 的垂直滚动冲突
  const touchStartX = useRef(0);
  const edgeSwipePan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (e, gs) => {
          const startX = e.nativeEvent.pageX - gs.dx;
          const screenWidth = Dimensions.get("window").width;
          const isFromLeftEdge = startX < EDGE_SWIPE_ZONE;
          const isFromRightEdge = startX > screenWidth - EDGE_SWIPE_ZONE;
          const isHorizontal =
            Math.abs(gs.dx) > 15 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5;
          return (isFromLeftEdge || isFromRightEdge) && isHorizontal;
        },
        onPanResponderRelease: (_, gs) => {
          if (Math.abs(gs.dx) > EDGE_SWIPE_THRESHOLD) {
            handleClose();
          }
        },
        onPanResponderTerminate: () => {},
      }),
    [handleClose],
  );

  return (
    <Animated.View
      style={[
        s.overlay,
        {
          bottom: -insets.bottom,
          left: 0,
          right: 0,
          top: -insets.top,
          transform: [
            {
              translateY: peekAnim.interpolate({
                inputRange: [0, SCREEN_HEIGHT],
                outputRange: [SCREEN_HEIGHT, 0],
                extrapolate: "clamp",
              }),
            },
          ],
        },
      ]}
      pointerEvents={visible ? "auto" : "none"}
    >
      {/* 设置页面内容 — 仅 visible 时渲染 */}
      <View style={{ flex: 1 }} {...edgeSwipePan.panHandlers}>
        {visible && (
          <View style={{ flex: 1, backgroundColor: ac.pageBg }}>
            {/* 安全区占位 */}
            <View style={{ height: insets.top, backgroundColor: ac.pageBg }} />
            <ProfileScreen
              navigation={navigation}
              onPullDownClose={handleRefreshClose}
            />
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const s = StyleSheet.create({
  overlay: {
    position: "absolute",
    zIndex: SETTINGS_OVERLAY_Z_INDEX,
  },
});

export default React.memo(SettingsOverlay);
