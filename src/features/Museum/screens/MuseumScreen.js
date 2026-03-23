import React, { useState, useEffect, useLayoutEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
} from "react-native";
import { Image } from 'expo-image';
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@shared/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as db from "@shared/database";
import Bounceable from '@shared/components/ui/Bounceable';

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 3;
const ITEM_WIDTH = width / COLUMN_COUNT;

// 双分区：落灰阁 (冷落期) 和 告别馆 (告别)
const ZONES = {
  DUSTY: "dusty", // 落灰阁
  FAREWELL: "farewell", // 告别馆
};

export default function MuseumScreen({ navigation }) {
  const { theme } = useTheme();
  const [activeZone, setActiveZone] = useState(ZONES.DUSTY);
  const [dustyItems, setDustyItems] = useState([]);
  const [farewellItems, setFarewellItems] = useState([]);

  // 隐藏原生导航栏，实现沉浸式
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadMuseumItems();
    });
    return unsubscribe;
  }, [navigation]);

  const loadMuseumItems = async () => {
    try {
      const allCats = await db.getCategoriesWithItems();
      let candidates = [];
      const traverse = (cats) => {
        cats.forEach((c) => {
          if (c.items) candidates.push(...c.items);
          if (c.children) traverse(c.children);
        });
      };
      traverse(allCats);

      const dusty = candidates.filter((i) => i.status === "冷落期");
      const farewell = candidates.filter((i) => i.status === "告别");

      dusty.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
      farewell.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

      setDustyItems(dusty);
      setFarewellItems(farewell);
    } catch (e) {
      console.error("Failed to load museum items", e);
    }
  };

  const currentItems = activeZone === ZONES.DUSTY ? dustyItems : farewellItems;

  const renderItem = ({ item }) => {
    const isFarewell = item.status === "告别";

    return (
      <Bounceable
        style={[styles.itemGrid, { borderColor: theme.colors.line }]}
        onPress={() => navigation.navigate("MuseumDetail", { item })}
      >
        {item.image ? (
          <Image
            source={item.image}
            style={[
              styles.itemImage,
              isFarewell && styles.farewellImage,
            ]}
            contentFit="cover"
          />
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
            <Ionicons
              name={isFarewell ? "image-outline" : "cube-outline"}
              size={24}
              color={theme.colors.secondaryText}
            />
          </View>
        )}

        {!isFarewell && (
          <View style={styles.dustyBadge}>
            <Text style={styles.dustyIcon}>🍂</Text>
          </View>
        )}

        {isFarewell && (
          <View style={styles.farewellBadge}>
            <Text style={styles.farewellIcon}>📸</Text>
          </View>
        )}

        <View style={[styles.overlay, isFarewell && styles.farewellOverlay]}>
          <Text style={styles.itemTitle} numberOfLines={1}>
            {item.title}
          </Text>
        </View>
      </Bounceable>
    );
  };

  const renderEmpty = () => {
    const isDustyZone = activeZone === ZONES.DUSTY;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name={isDustyZone ? "leaf-outline" : "albums-outline"}
          size={64}
          color={theme.colors.secondaryText}
        />
        <Text style={[styles.emptyText, { color: theme.colors.secondaryText }]}>
          {isDustyZone ? "这里空空如也..." : "一切仍在身边"}
        </Text>
        <Text
          style={[styles.emptySubText, { color: theme.colors.secondaryText }]}
        >
          {isDustyZone
            ? "暂时被遗忘的实体会出现在这里"
            : "完成使命的实体将永久珍藏于此"}
        </Text>
      </View>
    );
  };

  // 沉浸式 ListHeader：header + 分区切换 + 描述，跟随内容一起滚动
  const renderListHeader = useCallback(() => (
    <View>
      {/* Inline Header — 跟随内容一起推出 */}
      <View style={[styles.header, { borderBottomColor: theme.colors.line }]}>
        <Bounceable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={theme.colors.primaryText}
          />
        </Bounceable>
        <Text
          style={[styles.headerTitle, { color: theme.colors.primaryText }]}
        >
          旧物博物馆
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Segmented Control */}
      <View style={styles.segmentedContainer}>
        <Bounceable
          style={[
            styles.segmentBtn,
            activeZone === ZONES.DUSTY && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveZone(ZONES.DUSTY)}
        >
          <Text style={styles.segmentEmoji}>🍂</Text>
          <Text
            style={[
              styles.segmentText,
              activeZone === ZONES.DUSTY && styles.segmentTextActive,
            ]}
          >
            落灰阁
          </Text>
          <Text style={styles.segmentCount}>({dustyItems.length})</Text>
        </Bounceable>

        <Bounceable
          style={[
            styles.segmentBtn,
            activeZone === ZONES.FAREWELL && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveZone(ZONES.FAREWELL)}
        >
          <Text style={styles.segmentEmoji}>📸</Text>
          <Text
            style={[
              styles.segmentText,
              activeZone === ZONES.FAREWELL && styles.segmentTextActive,
            ]}
          >
            告别馆
          </Text>
          <Text style={styles.segmentCount}>({farewellItems.length})</Text>
        </Bounceable>
      </View>

      {/* 分区描述 */}
      <Text style={[styles.zoneDesc, { color: theme.colors.secondaryText }]}>
        {activeZone === ZONES.DUSTY
          ? "暂时被遗忘的实体，等待重拾"
          : "完成使命的实体，永久珍藏的回忆"}
      </Text>
    </View>
  ), [activeZone, dustyItems.length, farewellItems.length, theme]);

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <FlatList
          data={currentItems}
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
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  segmentedContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: "#F0F0F0",
    borderRadius: 12,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  segmentBtnActive: {
    backgroundColor: "#FFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  segmentText: {
    fontSize: 14,
    color: "#8E8E93",
    fontWeight: "600",
  },
  segmentTextActive: {
    color: "#4A4A4A",
    fontWeight: "700",
  },
  segmentCount: {
    fontSize: 12,
    color: "#8E8E93",
    marginLeft: 4,
  },
  zoneDesc: {
    textAlign: "center",
    fontSize: 12,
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
  farewellImage: {
    opacity: 0.85,
  },
  overlay: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 4,
    padding: 4,
  },
  farewellOverlay: {
    backgroundColor: "rgba(93, 64, 55, 0.8)",
  },
  itemTitle: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
  },
  dustyBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 12,
    padding: 2,
  },
  dustyIcon: {
    fontSize: 14,
  },
  farewellBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 12,
    padding: 2,
  },
  farewellIcon: {
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
});
