import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { getEntityValueMuseumItems } from "@shared/database";
import { getWarehouseStatusLabel } from "../utils/displayLabels";

const formatCurrency = (value, fallback = "¥0") => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) return fallback;
  if (amount >= 10000) {
    const valueInWan = amount / 10000;
    const precision = valueInWan >= 10 ? 0 : 1;
    return `¥${valueInWan.toFixed(precision)}万`;
  }
  return `¥${Math.round(amount).toLocaleString("zh-CN")}`;
};

const formatDailyCurrency = (value, t, fallback = null) => {
  const amount = Number(value || 0);
  const daySuffix = t("profile.valueMuseum.perDay", "/天");
  const emptyValue = fallback || `¥0${daySuffix}`;
  if (!Number.isFinite(amount) || amount <= 0) return emptyValue;
  if (amount >= 10000) return `${formatCurrency(amount)}${daySuffix}`;
  if (amount >= 100) return `¥${Math.round(amount).toLocaleString("zh-CN")}${daySuffix}`;
  return `¥${amount.toFixed(amount >= 10 ? 1 : 2)}${daySuffix}`;
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = String(dateStr).split("-");
  if (!month || !day) return String(dateStr);
  return `${Number(month)}.${Number(day)}`;
};

const formatValuePeriod = (item, t) => {
  const start = formatShortDate(item.valueStartDate || item.date);
  if (!start) return "";

  const end = formatShortDate(item.valueEndDate);
  if (item.status === "告别") {
    return end ? `${start}-${end}` : start;
  }

  return `${start}-${t("profile.valueMuseum.untilNow", "至今")}`;
};

const formatHeldDays = (days, t) => {
  const value = Number(days || 0);
  if (!Number.isFinite(value) || value <= 0) return "";
  return t("profile.valueMuseum.heldDays", "持有 {{count}} 天", { count: value });
};

const ValueSummary = ({ summary, colors, lineColor, t }) => (
  <View style={[styles.summaryCard, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
    <Text style={[styles.summaryEyebrow, { color: colors.secondaryText }]}>
      {t("profile.valueMuseum.summaryEyebrow", "日均持有总价")}
    </Text>
    <Text style={[styles.summaryValue, { color: colors.primaryText }]}>
      {formatDailyCurrency(summary.totalDailyValue, t)}
    </Text>
    <View style={styles.summaryStats}>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>{summary.count}</Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.valueMuseum.recordsLabel", "价值记录")}
        </Text>
      </View>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>
          {formatCurrency(summary.totalValue)}
        </Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.valueMuseum.totalValueLabel", "总价值")}
        </Text>
      </View>
    </View>
  </View>
);

const EmptyState = ({ colors, t }) => (
  <View style={styles.emptyState}>
    <Ionicons name="pricetag-outline" size={26} color={colors.secondaryText} />
    <Text style={[styles.emptyTitle, { color: colors.primaryText }]}>
      {t("profile.valueMuseum.emptyTitle", "尚无价值记录")}
    </Text>
    <Text style={[styles.emptySubtitle, { color: colors.secondaryText }]}>
      {t("profile.valueMuseum.emptySubtitle", "同时记录日期和价格后会出现在这里")}
    </Text>
  </View>
);

export default function EntityValueMuseumScreen({ navigation }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const colors = theme.colors;
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";
  const [items, setItems] = useState([]);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const loadValueItems = useCallback(async () => {
    try {
      const nextItems = await getEntityValueMuseumItems();
      setItems(nextItems);
    } catch (error) {
      console.error("Failed to load entity value museum", error);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t("profile.alerts.entityValueMuseumLoadFailed", "实体价值馆暂时无法打开，请稍后再试。"),
      );
    }
  }, [t]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      void loadValueItems();
    });
    return unsubscribe;
  }, [loadValueItems, navigation]);

  const summary = useMemo(() => {
    const totalValue = items.reduce((sum, item) => sum + (item.priceValue || 0), 0);
    const totalDailyValue = items.reduce((sum, item) => sum + (item.dailyValue || 0), 0);
    return {
      count: items.length,
      totalValue,
      totalDailyValue,
    };
  }, [items]);

  const renderHeader = useCallback(
    () => (
      <View>
        <View style={styles.header}>
          <ToolbarIconButton
            onPress={() => navigation.goBack()}
            icon="chevron-back"
            color={colors.primaryText}
            iconStyle={{ marginLeft: -2 }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          />
          <Text style={[styles.headerTitle, { color: colors.primaryText }]}>
            {t("settings.items.entityValueMuseum", "实体价值馆")}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <ValueSummary summary={summary} colors={colors} lineColor={lineColor} t={t} />
      </View>
    ),
    [colors, lineColor, navigation, summary, t],
  );

  const renderItem = useCallback(
    ({ item }) => {
      const meta = [
        formatValuePeriod(item, t),
        formatHeldDays(item.heldDays, t),
        item.status === "告别"
          ? t("profile.valueMuseum.farewellStatus", "已告别")
          : getWarehouseStatusLabel(item.status, t),
      ].filter(Boolean);

      return (
        <Bounceable
          scaleTo={0.98}
          onPress={() =>
            navigation.navigate("AddItem", {
              item,
              categoryTitle: t("profile.valueMuseum.entityDetail", "实体详情"),
            })
          }
          style={[
            styles.valueRow,
            { backgroundColor: colors.card, borderColor: lineColor, shadowColor: colors.primaryText },
          ]}
        >
          {item.image ? (
            <Image source={item.image} style={styles.itemImage} contentFit="cover" />
          ) : (
            <View
              style={[
                styles.itemImage,
                styles.itemImageFallback,
                { backgroundColor: colors.background, borderColor: lineColor },
              ]}
            >
              <Ionicons name="cube-outline" size={20} color={colors.secondaryText} />
            </View>
          )}
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: colors.primaryText }]} numberOfLines={2}>
              {item.title || t("profile.valueMuseum.unnamedEntity", "未命名实体")}
            </Text>
            <Text style={[styles.itemMeta, { color: colors.secondaryText }]} numberOfLines={1}>
              {meta.join(" · ")}
            </Text>
          </View>
          <View style={styles.priceBlock}>
            <Text style={[styles.dailyValueText, { color: colors.primaryText }]} numberOfLines={1}>
              {formatDailyCurrency(item.dailyValue, t)}
            </Text>
            <Text style={[styles.priceText, { color: colors.secondaryText }]} numberOfLines={1}>
              {t("profile.valueMuseum.totalPrice", "总价 {{value}}", {
                value: formatCurrency(item.priceValue),
              })}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.secondaryText} />
          </View>
        </Bounceable>
      );
    },
    [colors, lineColor, navigation, t],
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={<EmptyState colors={colors} t={t} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={6}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80,
    gap: 12,
  },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  summaryCard: {
    marginTop: 8,
    marginBottom: 2,
    borderRadius: 20,
    padding: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 0,
  },
  summaryEyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "600",
  },
  summaryStats: {
    marginTop: 14,
    flexDirection: "row",
    gap: 8,
  },
  summaryPill: {
    flex: 1,
    minHeight: 58,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  summaryPillValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  summaryPillLabel: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "500",
  },
  valueRow: {
    minHeight: 92,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 0,
  },
  itemImage: {
    width: 54,
    height: 54,
    borderRadius: 20,
  },
  itemImageFallback: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  itemBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  itemTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  itemMeta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  priceBlock: {
    maxWidth: 116,
    alignItems: "flex-end",
    gap: 3,
  },
  dailyValueText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  priceText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  emptyState: {
    marginTop: 28,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    textAlign: "center",
  },
});
