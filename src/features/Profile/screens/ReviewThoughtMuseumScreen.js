import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { getIteratedThoughtMuseumItems } from "@shared/database";

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = String(dateStr).split("-");
  if (!month || !day) return String(dateStr);
  return `${Number(month)}.${Number(day)}`;
};

const formatTimestampDate = (timestamp, fallbackDate) => {
  const value = Number(timestamp || 0);
  if (!Number.isFinite(value) || value <= 0) return formatShortDate(fallbackDate);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatShortDate(fallbackDate);
  return `${date.getMonth() + 1}.${date.getDate()}`;
};

const SummaryCard = ({ summary, colors, lineColor, t }) => (
  <View style={[styles.summaryCard, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
    <Text style={[styles.summaryEyebrow, { color: colors.secondaryText }]}>
      {t("profile.thoughtMuseum.summaryEyebrow", "迭代想法")}
    </Text>
    <Text style={[styles.summaryValue, { color: colors.primaryText }]}>
      {t("profile.thoughtMuseum.itemsCount", "{{count}} 条", { count: summary.count })}
    </Text>
    <View style={styles.summaryStats}>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>
          {summary.totalIterations}
        </Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.thoughtMuseum.iterationsLabel", "次迭代")}
        </Text>
      </View>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>
          {summary.latestDate || "-"}
        </Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.thoughtMuseum.latestLabel", "最近")}
        </Text>
      </View>
    </View>
  </View>
);

const EmptyState = ({ colors, t }) => (
  <View style={styles.emptyState}>
    <Ionicons name="bulb-outline" size={26} color={colors.secondaryText} />
    <Text style={[styles.emptyTitle, { color: colors.primaryText }]}>
      {t("profile.thoughtMuseum.emptyTitle", "没有迭代想法")}
    </Text>
  </View>
);

export default function ReviewThoughtMuseumScreen({ navigation }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const colors = theme.colors;
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";
  const [items, setItems] = useState([]);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const loadItems = useCallback(async () => {
    try {
      const nextItems = await getIteratedThoughtMuseumItems();
      setItems(nextItems);
    } catch (error) {
      console.error("Failed to load thought museum", error);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t("profile.alerts.thoughtMuseumLoadFailed", "想法馆暂时无法打开，请稍后再试。"),
      );
    }
  }, [t]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      void loadItems();
    });
    return unsubscribe;
  }, [loadItems, navigation]);

  const summary = useMemo(() => {
    const totalIterations = items.reduce((sum, item) => sum + (item.iterationCount || 0), 0);
    const latest = items[0];
    return {
      count: items.length,
      totalIterations,
      latestDate: formatTimestampDate(latest?.lastIterationAt, latest?.lastIterationDate),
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
            {t("settings.items.thoughtMuseum", "想法馆")}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <SummaryCard summary={summary} colors={colors} lineColor={lineColor} t={t} />
      </View>
    ),
    [colors, lineColor, navigation, summary, t],
  );

  const renderItem = useCallback(
    ({ item }) => {
      const latestDate = formatTimestampDate(item.lastIterationAt, item.lastIterationDate);
      const meta = [
        t("profile.thoughtMuseum.iterationMeta", "{{count}} 次迭代", {
          count: item.iterationCount || 0,
        }),
        latestDate
          ? t("profile.thoughtMuseum.latestMeta", "最近 {{date}}", {
              date: latestDate,
            })
          : null,
      ].filter(Boolean);

      return (
        <Bounceable
          scaleTo={0.98}
          onPress={() =>
            navigation.navigate("BioDetail", {
              bioItem: { ...item, type: "thought" },
              onSave: null,
              onDelete: null,
            })
          }
          style={[
            styles.row,
            { backgroundColor: colors.card, borderColor: lineColor, shadowColor: colors.primaryText },
          ]}
        >
          <View
            style={[
              styles.rowIcon,
              { backgroundColor: colors.background, borderColor: lineColor },
            ]}
          >
            <Ionicons name="bulb-outline" size={19} color={colors.secondaryText} />
          </View>
          <View style={styles.rowBody}>
            <Text style={[styles.rowTitle, { color: colors.primaryText }]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={[styles.rowMeta, { color: colors.secondaryText }]} numberOfLines={1}>
              {meta.join(" · ")}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.secondaryText} />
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
          initialNumToRender={12}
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
    elevation: 2,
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
  row: {
    minHeight: 82,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  rowTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
  },
  rowMeta: {
    fontSize: 12,
    lineHeight: 16,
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
});
