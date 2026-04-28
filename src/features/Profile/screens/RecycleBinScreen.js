/**
 * RecycleBinScreen — 回收站
 *
 * 【定位】
 *   删除的想法/实体/行动会进入回收站（软删除），30 天后自动永久删除。
 *   用户可在此页面查看、恢复或提前永久删除。
 *
 * 【操作流】
 *   点击条目          → ActionSheet: 恢复 / 永久删除
 *   右上角清空按钮     → 清空回收站（永久删除全部）
 *   空状态            → 显示"回收站为空"
 */
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  expireUncategorizedItemsToRecycleBin,
  getRecycleBinItems,
  restoreRecycleItem,
  permanentlyDeleteItem,
} from "@shared/database";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import { useTheme } from "@shared/context/ThemeContext";
import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";

// 类型 → 图标 & 标签映射
const TYPE_MAP = {
  thought: { icon: "bulb-outline", label: "想法" },
  pile: { icon: "folder-open-outline", label: "想法文件夹" },
  book: { icon: "book-outline", label: "卡片堆" },
  board: { icon: "albums-outline", label: "白板" },
  diary: { icon: "journal-outline", label: "日记" },
  item: { icon: "cube-outline", label: "实体" },
  habit: { icon: "flash-outline", label: "行动" },
  goal: { icon: "flag-outline", label: "目标" },
  project: { icon: "briefcase-outline", label: "项目" },
  stage: { icon: "git-branch-outline", label: "阶段" },
};

const getTypeInfo = (type) =>
  TYPE_MAP[type] || { icon: "help-circle-outline", label: type || "未知" };

export default function RecycleBinScreen({ navigation, route }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const chipBackground = theme.dark ? "rgba(255,255,255,0.08)" : "rgba(142,142,147,0.1)";
  const chipBadgeBackground = theme.dark ? "rgba(255,255,255,0.12)" : "rgba(142,142,147,0.15)";
  const chipActiveBackground = COLORS.primaryText;
  const chipActiveText = COLORS.card;
  const chipBadgeActiveBackground = theme.dark
    ? "rgba(0,0,0,0.16)"
    : "rgba(255,255,255,0.25)";
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState(route?.params?.initialFilter || "all");
  const [sortOrder, setSortOrder] = useState("desc"); // 'desc' (newest) or 'asc' (oldest)

  const showOperationError = useCallback((message) => {
    Alert.alert("操作失败", message);
  }, []);

  const loadItems = useCallback(async () => {
    try {
      const days = await AsyncStorage.getItem("uncategorized_sediment_days");
      const sedimentDays = days ? parseInt(days, 10) || 0 : 0;
      if (sedimentDays > 0) {
        await expireUncategorizedItemsToRecycleBin(sedimentDays);
      }
      const result = await getRecycleBinItems();
      setItems(result);
    } catch (e) {
      console.error("[RecycleBinScreen] loadItems failed:", e);
      showOperationError("回收站数据加载失败，请稍后重试。");
    }
  }, [showOperationError]);

  useEffect(() => {
    setFilter(route?.params?.initialFilter || "all");
  }, [route?.params?.initialFilter]);

  useEffect(() => {
    loadItems();
    const unsubscribe = navigation.addListener("focus", loadItems);
    return unsubscribe;
  }, [navigation, loadItems]);

  const filteredItems = useMemo(() => {
    const data = filter === "all" ? items : items.filter((i) => i.source_type === filter);
    return [...data].sort((a, b) =>
      sortOrder === "desc" ? b.deleted_at - a.deleted_at : a.deleted_at - b.deleted_at,
    );
  }, [items, filter, sortOrder]);

  const categories = useMemo(() => {
    const types = ["all", ...new Set(items.map((i) => i.source_type))];
    return types;
  }, [items]);

  const daysRemaining = (deletedAt) => {
    const diff = Date.now() - deletedAt;
    return Math.max(0, 30 - Math.floor(diff / 86400000));
  };

  const handlePress = useCallback(
    (item) => {
      const runRestore = async () => {
        try {
          const restored = await restoreRecycleItem(item.source_table, item.id);
          if (!restored) {
            throw new Error("restoreRecycleItem returned false");
          }
          await loadItems();
        } catch (e) {
          console.error("[RecycleBinScreen] restore failed:", e);
          showOperationError("恢复失败，请稍后重试。");
        }
      };

      const runPermanentDelete = async () => {
        try {
          const deleted = await permanentlyDeleteItem(item.source_table, item.id);
          if (!deleted) {
            throw new Error("permanentlyDeleteItem returned false");
          }
          await loadItems();
        } catch (e) {
          console.error("[RecycleBinScreen] permanently delete failed:", e);
          showOperationError("永久删除失败，请稍后重试。");
        }
      };

      const typeInfo = getTypeInfo(item.source_type);
      showActionSheetWithOptions(
        {
          options: ["恢复", "永久删除", "取消"],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 2,
          title: item.title || "无题",
          message: `${typeInfo.label} · 还剩 ${daysRemaining(item.deleted_at)} 天自动清除`,
        },
        async (idx) => {
          if (idx === 0) {
            await runRestore();
          } else if (idx === 1) {
            Alert.alert("永久删除", `确定永久删除「${item.title || "无题"}」？`, [
              { text: "取消", style: "cancel" },
              {
                text: "删除",
                style: "destructive",
                onPress: async () => {
                  await runPermanentDelete();
                },
              },
            ]);
          }
        },
      );
    },
    [loadItems, showOperationError],
  );

  const handleEmptyFiltered = useCallback(() => {
    if (filteredItems.length === 0) return;
    const label = filter === "all" ? "全部" : TYPE_MAP[filter]?.label || filter;
    Alert.alert(
      "清空回收站",
      `确定永久删除${label} ${filteredItems.length} 条数据？此操作不可恢复。`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "清空",
          style: "destructive",
          onPress: async () => {
            try {
              for (const item of filteredItems) {
                const deleted = await permanentlyDeleteItem(item.source_table, item.id);
                if (!deleted) {
                  throw new Error(`permanentlyDeleteItem returned false for ${item.id}`);
                }
              }
              await loadItems();
            } catch (e) {
              console.error("[RecycleBinScreen] empty filtered failed:", e);
              showOperationError("清空回收站失败，请稍后重试。");
            }
          },
        },
      ],
    );
  }, [filteredItems, filter, loadItems, showOperationError]);

  const renderItem = useCallback(
    ({ item }) => {
      const typeInfo = getTypeInfo(item.source_type);
      const remaining = daysRemaining(item.deleted_at);
      const urgentColor = remaining <= 3 ? COLORS.delete : COLORS.secondaryText;
      const typeColor = COLORS.primaryText;
      return (
        <Bounceable
          style={[s.itemRow, { backgroundColor: COLORS.card }]}
          onPress={() => handlePress(item)}
        >
          <View style={[s.itemIcon, { backgroundColor: chipBackground }]}>
            <Ionicons name={typeInfo.icon} size={20} color={typeColor} />
          </View>
          <View style={s.itemContent}>
            <Text style={[s.itemTitle, { color: COLORS.primaryText }]} numberOfLines={1}>
              {item.title || "无题"}
            </Text>
            <Text style={[s.itemMeta, { color: urgentColor }]}>
              {typeInfo.label} · {remaining === 0 ? "即将删除" : `${remaining} 天后删除`}
            </Text>
          </View>
          <Ionicons name="ellipsis-horizontal" size={18} color={COLORS.secondaryText} />
        </Bounceable>
      );
    },
    [handlePress, COLORS, chipBackground],
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={[s.container, { backgroundColor: COLORS.background }]}
    >
      {/* Header */}
      <View style={s.header}>
        <ToolbarIconButton
          onPress={() => navigation.goBack()}
          icon="chevron-back"
          color={COLORS.primaryText}
          iconStyle={{ marginLeft: -2 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
        <Text style={[s.headerTitle, { color: COLORS.primaryText }]}>回收站</Text>
        <View style={s.headerRight}>
          <Bounceable
            onPress={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={[s.sortToggle, { backgroundColor: chipBackground }]}
          >
            <Ionicons
              name={sortOrder === "desc" ? "time-outline" : "time-outline"}
              size={15}
              color={COLORS.secondaryText}
            />
            <Text style={[s.sortToggleText, { color: COLORS.secondaryText }]}>
              {sortOrder === "desc" ? "最新" : "最早"}
            </Text>
          </Bounceable>
          {filteredItems.length > 0 && (
            <Bounceable
              onPress={handleEmptyFiltered}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={[s.clearBtn, { color: COLORS.delete }]}>清空</Text>
            </Bounceable>
          )}
        </View>
      </View>

      {/* 分类胶囊 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.filterScroll}
        contentContainerStyle={s.filterContainer}
      >
        {categories.map((cat) => {
          const isActive = filter === cat;
          return (
            <Bounceable
              key={cat}
              onPress={() => setFilter(cat)}
              style={[
                s.chip,
                { backgroundColor: isActive ? chipActiveBackground : chipBackground },
              ]}
            >
              <Text
                style={[s.chipText, { color: isActive ? chipActiveText : COLORS.secondaryText }]}
              >
                {cat === "all" ? "全部" : TYPE_MAP[cat]?.label || cat}
              </Text>
              {cat !== "all" && (
                <View
                  style={[
                    s.chipBadge,
                    {
                      backgroundColor: isActive
                        ? chipBadgeActiveBackground
                        : chipBadgeBackground,
                    },
                  ]}
                >
                  <Text
                    style={[
                      s.chipBadgeText,
                      { color: isActive ? chipActiveText : COLORS.secondaryText },
                    ]}
                  >
                    {items.filter((i) => i.source_type === cat).length}
                  </Text>
                </View>
              )}
              {cat === "all" && (
                <View
                  style={[
                    s.chipBadge,
                    {
                      backgroundColor: isActive
                        ? chipBadgeActiveBackground
                        : chipBadgeBackground,
                    },
                  ]}
                >
                  <Text
                    style={[
                      s.chipBadgeText,
                      { color: isActive ? chipActiveText : COLORS.secondaryText },
                    ]}
                  >
                    {items.length}
                  </Text>
                </View>
              )}
            </Bounceable>
          );
        })}
      </ScrollView>

      {/* 列表 */}
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => `${item.source_table}_${item.id}`}
        renderItem={renderItem}
        style={{ flex: 1 }}
        contentContainerStyle={
          filteredItems.length === 0 ? s.emptyContainer : { paddingBottom: 40 }
        }
        initialNumToRender={15}
        maxToRenderPerBatch={8}
        windowSize={5}
        ListEmptyComponent={
          <EmptyStateBlock
            icon="trash-outline"
            iconSize={40}
            iconColor={COLORS.secondaryText}
            title={filter === "all" ? "回收站为空" : "此分类暂无数据"}
            hint={
              filter === "all"
                ? "删除的想法、实体、行动会在此暂存 30 天"
                : "切换其他分类查看更多"
            }
            style={s.emptyState}
            titleStyle={[s.emptyText, { color: COLORS.primaryText }]}
            hintStyle={[s.emptyHint, { color: COLORS.secondaryText }]}
          />
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: "600" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  sortToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  sortToggleText: { fontSize: 13 },
  clearBtn: { fontSize: 15, fontWeight: "500" },

  // 分类胶囊
  filterScroll: { flexGrow: 0, marginBottom: 10 },
  filterContainer: { paddingHorizontal: 16, gap: 8, paddingBottom: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipText: { fontSize: 13, fontWeight: "500" },
  chipBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  chipBadgeText: { fontSize: 11, fontWeight: "600" },

  // 列表条目
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  itemContent: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: "500" },
  itemMeta: { fontSize: 13, marginTop: 2 },

  // 空状态
  emptyContainer: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  emptyState: { alignItems: "center", gap: 8 },
  emptyText: { fontSize: 15, fontWeight: "500" },
  emptyHint: { fontSize: 13, opacity: 0.6, textAlign: "center", paddingHorizontal: 40 },
});
