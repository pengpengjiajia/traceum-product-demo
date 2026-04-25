/**
 * DataCenterScreen — 回望
 *
 * 「拥有」: 英雄数字 + 日均摊销 + 蒙尘警示 + 陪伴最久 + 月度趋势 + 博物馆
 * 「行动」: 累计专注 + 灵魂色分布 + 月度趋势
 * 「创作」: 想法总数 + 类型构成 + 月度产出
 */

import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  Animated,
  Dimensions,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";

import { useTheme } from "@shared/context/ThemeContext";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import DraggablePillRow from "@features/Warehouse/components/DraggablePillRow";
import { getItemStats, getRecentFarewellItems } from "@shared/database/items";
import { getFocusStats } from "@shared/database/pomodoro";
import { getThoughtStats } from "@shared/database/thoughts";

import {
  PossessTab,
  ActionTab,
  CreateTab,
} from "../components/DataCenterTabSections";
import { createDataCenterStyles } from "./DataCenterScreen.styles";

const { width } = Dimensions.get("window");
const MUSEUM_TILE = (width - 32 - 32) / 4.5;
const styles = createDataCenterStyles(MUSEUM_TILE);

const TABS = [
  { id: "possess", label: "拥有", icon: "cube-outline" },
  { id: "action", label: "行动", icon: "timer-outline" },
  { id: "create", label: "创作", icon: "pencil-outline" },
];

export default function DataCenterScreen({ navigation }) {
  const { theme } = useTheme();
  const colors = theme.colors;

  const [activeTab, setActiveTab] = useState("possess");
  const [itemStats, setItemStats] = useState(null);
  const [focusStats, setFocusStats] = useState(null);
  const [thoughtStats, setThoughtStats] = useState(null);
  const [museumItems, setMuseumItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const accentColor = colors.accent || "#007AFF";
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";
  const dustyBackground = colors.warningSurface || colors.backgroundSecondary || "#FFF9ED";
  const dustyTextColor =
    colors.warningText || colors.primaryTextMuted || colors.secondaryText || "#A06000";

  const loadAll = useCallback(async () => {
    setLoading(true);
    fadeAnim.setValue(0);

    try {
      const [items, focus, thoughts, museum] = await Promise.all([
        getItemStats(),
        getFocusStats(),
        getThoughtStats(),
        getRecentFarewellItems(16),
      ]);

      setItemStats(items);
      setFocusStats(focus);
      setThoughtStats(thoughts);
      setMuseumItems(museum || []);
    } catch (error) {
      console.error("[DataCenterScreen] loadAll failed:", error);
      Alert.alert("加载失败", "回望数据加载失败，请稍后重试。");
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }).start();
    }
  }, [fadeAnim]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
      return () => fadeAnim.setValue(0);
    }, [fadeAnim, loadAll]),
  );

  const switchTab = useCallback(
    (nextTab) => {
      if (nextTab === activeTab) return;
      fadeAnim.setValue(0);
      setActiveTab(nextTab);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
    },
    [activeTab, fadeAnim],
  );

  const renderActiveTab = () => {
    if (activeTab === "possess") {
      return (
        <PossessTab
          styles={styles}
          colors={colors}
          navigation={navigation}
          itemStats={itemStats}
          museumItems={museumItems}
          accentColor={accentColor}
          lineColor={lineColor}
          dustyBackground={dustyBackground}
          dustyTextColor={dustyTextColor}
        />
      );
    }

    if (activeTab === "action") {
      return (
        <ActionTab
          styles={styles}
          colors={colors}
          focusStats={focusStats}
          accentColor={accentColor}
          lineColor={lineColor}
        />
      );
    }

    return (
      <CreateTab
        styles={styles}
        colors={colors}
        thoughtStats={thoughtStats}
        accentColor={accentColor}
        lineColor={lineColor}
      />
    );
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ToolbarIconButton
          onPress={() => navigation.goBack()}
          icon="chevron-back"
          color={colors.primaryText}
          iconStyle={{ marginLeft: -2 }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        />
        <Text style={[styles.headerTitle, { color: colors.primaryText }]}>回望</Text>
        <View style={styles.headerSpacer} />
      </View>

      <DraggablePillRow
        pills={TABS}
        activeId={activeTab}
        onPress={switchTab}
        style={styles.tabNav}
      />

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={colors.secondaryText} />
        </View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          {renderActiveTab()}
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
