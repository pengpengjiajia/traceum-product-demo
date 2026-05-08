import React, { useState, useEffect, useLayoutEffect, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, Dimensions, Alert } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@shared/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { getFarewellMuseumItems } from "@shared/database";
import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 3;
const ITEM_WIDTH = width / COLUMN_COUNT;

/**
 * MuseumScreen — 旧物博物馆
 * 仅展示 status === "告别" 的实体。
 * "冷落期" 实体仍留在主仓库中，不进入此处。
 */
export default function MuseumScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [farewellItems, setFarewellItems] = useState([]);

  // 隐藏原生导航栏，实现沉浸式
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadFarewellItems();
    });
    return unsubscribe;
  }, [navigation]);

  const loadFarewellItems = async () => {
    try {
      const allFarewell = await getFarewellMuseumItems();
      setFarewellItems(allFarewell);
    } catch (e) {
      console.error("Failed to load museum items", e);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t("profile.alerts.farewellMuseumLoadFailed", "旧物博物馆暂时无法打开，请稍后再试。"),
      );
    }
  };

  const renderItem = ({ item }) => (
    <Bounceable
      style={[styles.itemGrid, { borderColor: theme.colors.line }]}
      onPress={() => navigation.navigate("MuseumDetail", { item })}
    >
      {item.image ? (
        <Image source={item.image} style={styles.itemImage} contentFit="cover" />
      ) : (
        <View
          style={[
            styles.itemImage,
            {
              backgroundColor: theme.colors.backgroundSecondary,
              justifyContent: "center",
              alignItems: "center",
            },
          ]}
        >
          <Ionicons name="image-outline" size={24} color={theme.colors.secondaryText} />
        </View>
      )}

      <View style={styles.farewellBadge}>
        <Text style={styles.farewellIcon}>📸</Text>
      </View>

      <View style={styles.overlay}>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {item.title}
        </Text>
      </View>
    </Bounceable>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="albums-outline" size={64} color={theme.colors.secondaryText} />
      <Text style={[styles.emptyText, { color: theme.colors.secondaryText }]}>
        {t("profile.farewellMuseum.emptyTitle", "一切仍在身边")}
      </Text>
      <Text style={[styles.emptySubText, { color: theme.colors.secondaryText }]}>
        {t("profile.farewellMuseum.emptySubtitle", "完成使命的实体将永久珍藏于此")}
      </Text>
    </View>
  );

  // 沉浸式 ListHeader：header + 描述，跟随内容一起滚动
  const renderListHeader = useCallback(
    () => (
      <View>
        {/* Inline Header — 跟随内容一起推出 */}
        <View style={[styles.header, { borderBottomColor: theme.colors.line }]}>
          <ToolbarIconButton
            onPress={() => navigation.goBack()}
            icon="chevron-back"
            color={theme.colors.primaryText}
            iconStyle={{ marginLeft: -2 }}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.primaryText }]}>
            {t("settings.items.farewellMuseum", "旧物博物馆")}
          </Text>
          <View style={{ width: 36, height: 36 }} />
        </View>

        {/* 描述 */}
        <Text style={[styles.zoneDesc, { color: theme.colors.secondaryText }]}>
          {t("profile.farewellMuseum.description", "完成使命的实体，永久珍藏的回忆")}
        </Text>
      </View>
    ),
    [navigation, theme, t],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <FlatList
          data={farewellItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={{ paddingBottom: 80 }}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmpty}
          initialNumToRender={12}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={true}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  zoneDesc: {
    textAlign: "center",
    fontSize: 13,
    marginVertical: 12,
    fontStyle: "italic",
  },
  itemGrid: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH * 1.2,
    padding: 4,
    position: "relative",
  },
  itemImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  overlay: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: "rgba(93, 64, 55, 0.8)",
    borderRadius: 4,
    padding: 4,
  },
  itemTitle: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  farewellBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    padding: 2,
  },
  farewellIcon: {
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: "600",
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
});
