/**
 * SettingsOverlay — 底部上滑呼出的设置页面
 *
 * 与 GraphOverlay（顶部下拉）完全对称：
 * - overlay 本身无背景色（透明），内容区自带背景
 * - peekAnim 驱动 translateY（从底部滑入）
 * - ProfileScreen 的 ScrollView 下拉越过顶部 → 关闭
 * - Animated.spring 弹性回弹（与 GraphOverlay 一致）
 */

import React, { useRef, useCallback, useEffect } from "react";
import { View, StyleSheet, Animated, Dimensions } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import ProfileScreen from "@features/Profile/screens/ProfileScreen";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const DISMISS_THRESHOLD = 120;
const SETTINGS_OVERLAY_Z_INDEX = 1200;

const SettingsOverlay = ({ visible, peekAnim, onClose, navigation }) => {
  const insets = useSafeAreaInsets();
  const hinted = useRef(false);
  const wasVisible = useRef(false);
  const ac = useAdaptiveColors("schedule");
  const tabBarVis = useTabBarVisibility();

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

  // --- 检测 ProfileScreen ScrollView 的顶部 overscroll（对称 DaseinView 的 graph 逻辑）---
  const handleScroll = useCallback((e) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    if (offsetY < 0) {
      if (Math.abs(offsetY) > DISMISS_THRESHOLD && !hinted.current) {
        hinted.current = true;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
      if (Math.abs(offsetY) <= DISMISS_THRESHOLD) hinted.current = false;
    }
  }, []);

  const handleScrollEndDrag = useCallback(
    (e) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      if (offsetY < -DISMISS_THRESHOLD) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        handleClose();
      }
      hinted.current = false;
    },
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
      {/* 设置页面内容 — 仅 visible 时渲染（与 GraphOverlay 对称） */}
      <View style={{ flex: 1 }}>
        {visible && (
          <View style={{ flex: 1, backgroundColor: ac.pageBg }}>
            {/* 安全区占位 */}
            <View style={{ height: insets.top, backgroundColor: ac.pageBg }} />
            <ProfileScreen
              navigation={navigation}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            />
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const s = StyleSheet.create({
  // 与 GraphOverlay 完全对称：overlay 无背景色
  overlay: {
    position: "absolute",
    zIndex: SETTINGS_OVERLAY_Z_INDEX,
  },
  closeBtn: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(237, 237, 239, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default React.memo(SettingsOverlay);
