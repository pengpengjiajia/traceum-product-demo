import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { getReviewAlbumMuseumItems } from "@shared/database";

const PHOTO_COLUMNS = 2;
const GRID_GAP = 8;
const PAGE_PADDING = 16;
const TIMELINE_RAIL_WIDTH = 42;
const TIMELINE_CONTENT_GAP = 10;
const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = String(dateStr).split("-");
  if (!month || !day) return String(dateStr);
  return `${Number(month)}.${Number(day)}`;
};

const formatMonthLabel = (dateStr, language) => {
  const [year, month] = String(dateStr || "").split("-");
  const monthIndex = Number(month) - 1;
  if (!year || !Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    return String(dateStr || "");
  }

  if (language === "en") {
    return `${EN_MONTHS[monthIndex]} ${year}`;
  }

  return `${year}年${Number(month)}月`;
};

const buildTimelineSections = (items, language) => {
  const groups = new Map();

  items.forEach((item) => {
    const monthKey = String(item.date || "").slice(0, 7) || "unknown";
    if (!groups.has(monthKey)) {
      groups.set(monthKey, []);
    }
    groups.get(monthKey).push(item);
  });

  const entries = [...groups.entries()];
  return entries.map(([monthKey, photos], index) => ({
    key: `month-${monthKey}`,
    title: formatMonthLabel(monthKey, language),
    count: photos.length,
    photos,
    isLast: index === entries.length - 1,
  }));
};

const SummaryCard = ({ summary, colors, lineColor, t }) => (
  <View style={[styles.summaryCard, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
    <Text style={[styles.summaryEyebrow, { color: colors.secondaryText }]}>
      {t("profile.albumMuseum.summaryEyebrow", "照片时间轴")}
    </Text>
    <Text style={[styles.summaryValue, { color: colors.primaryText }]}>
      {t("profile.albumMuseum.photoCount", "{{count}} 张", { count: summary.photoCount })}
    </Text>
    <View style={styles.summaryStats}>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>
          {summary.thoughtCount}
        </Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.albumMuseum.thoughtsLabel", "条想法")}
        </Text>
      </View>
      <View style={[styles.summaryPill, { backgroundColor: colors.background, borderColor: lineColor }]}>
        <Text style={[styles.summaryPillValue, { color: colors.primaryText }]}>
          {summary.latestDate || "-"}
        </Text>
        <Text style={[styles.summaryPillLabel, { color: colors.secondaryText }]}>
          {t("profile.albumMuseum.latestLabel", "最近")}
        </Text>
      </View>
    </View>
  </View>
);

const EmptyState = ({ colors, t }) => (
  <View style={styles.emptyState}>
    <Ionicons name="images-outline" size={26} color={colors.secondaryText} />
    <Text style={[styles.emptyTitle, { color: colors.primaryText }]}>
      {t("profile.albumMuseum.emptyTitle", "没有照片")}
    </Text>
  </View>
);

export default function ReviewAlbumMuseumScreen({ navigation }) {
  const { theme } = useTheme();
  const { language, t } = useLanguage();
  const colors = theme.colors;
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";
  const { width } = useWindowDimensions();
  const timelineContentWidth = Math.max(
    220,
    width - PAGE_PADDING * 2 - TIMELINE_RAIL_WIDTH - TIMELINE_CONTENT_GAP,
  );
  const tileWidth = Math.floor((timelineContentWidth - GRID_GAP * (PHOTO_COLUMNS - 1)) / PHOTO_COLUMNS);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const nextItems = await getReviewAlbumMuseumItems();
      setItems(nextItems);
    } catch (error) {
      console.error("Failed to load album museum", error);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t("profile.alerts.albumMuseumLoadFailed", "相册馆暂时无法打开，请稍后再试。"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      void loadItems();
    });
    return unsubscribe;
  }, [loadItems, navigation]);

  const summary = useMemo(() => {
    const thoughtIds = new Set(items.map((item) => item.thoughtId));
    return {
      photoCount: items.length,
      thoughtCount: thoughtIds.size,
      latestDate: formatShortDate(items[0]?.date),
    };
  }, [items]);

  const sections = useMemo(() => buildTimelineSections(items, language), [items, language]);

  const openThought = useCallback(
    (photo) => {
      navigation.navigate("BioDetail", {
        bioItem: photo.thought,
        onSave: null,
        onDelete: null,
      });
    },
    [navigation],
  );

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
            {t("settings.items.albumMuseum", "相册馆")}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <SummaryCard summary={summary} colors={colors} lineColor={lineColor} t={t} />
      </View>
    ),
    [colors, lineColor, navigation, summary, t],
  );

  const renderPhoto = useCallback(
    (photo) => (
      <Bounceable
        key={photo.id}
        scaleTo={0.98}
        onPress={() => openThought(photo)}
        style={[styles.photoTile, { width: tileWidth }]}
      >
        <Image
          source={photo.uri}
          style={[
            styles.photoImage,
            {
              width: tileWidth,
              height: tileWidth,
              backgroundColor: colors.backgroundSecondary || colors.background,
            },
          ]}
          contentFit="cover"
        />
        <Text style={[styles.photoDate, { color: colors.secondaryText }]} numberOfLines={1}>
          {formatShortDate(photo.date)}
        </Text>
        <Text style={[styles.photoTitle, { color: colors.primaryText }]} numberOfLines={1}>
          {photo.thoughtTitle || t("profile.albumMuseum.untitledThought", "未命名想法")}
        </Text>
      </Bounceable>
    ),
    [colors, openThought, t, tileWidth],
  );

  const renderSection = useCallback(
    ({ item }) => {
      return (
        <View style={styles.timelineSection}>
          <View style={styles.timelineRail}>
            <View
              style={[
                styles.timelineLine,
                {
                  backgroundColor: lineColor,
                  bottom: item.isLast ? 22 : -18,
                },
              ]}
            />
            <View
              style={[
                styles.timelineNode,
                {
                  backgroundColor: colors.card,
                  borderColor: lineColor,
                },
              ]}
            >
              <View style={[styles.timelineNodeCore, { backgroundColor: colors.secondaryText }]} />
            </View>
          </View>
          <View style={styles.timelineContent}>
            <View style={styles.timelineMonthHeader}>
              <Text style={[styles.monthTitle, { color: colors.primaryText }]}>{item.title}</Text>
              <View
                style={[
                  styles.monthCountPill,
                  { backgroundColor: colors.backgroundSecondary || colors.background, borderColor: lineColor },
                ]}
              >
                <Text style={[styles.monthCountText, { color: colors.secondaryText }]}>
                  {t("profile.albumMuseum.monthPhotoCount", "{{count}} 张", { count: item.count })}
                </Text>
              </View>
            </View>
            <View style={styles.photoGrid}>{item.photos.map(renderPhoto)}</View>
          </View>
        </View>
      );
    },
    [colors, lineColor, renderPhoto, t],
  );

  const renderEmpty = useCallback(() => {
    if (loading) {
      return (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.secondaryText} />
        </View>
      );
    }

    return <EmptyState colors={colors} t={t} />;
  }, [colors, loading, t]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <FlatList
          data={sections}
          keyExtractor={(item) => item.key}
          renderItem={renderSection}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={14}
          maxToRenderPerBatch={10}
          windowSize={7}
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
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: 80,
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
    marginBottom: 18,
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
  timelineSection: {
    flexDirection: "row",
    gap: TIMELINE_CONTENT_GAP,
    marginBottom: 22,
  },
  timelineRail: {
    width: TIMELINE_RAIL_WIDTH,
    alignItems: "center",
    position: "relative",
  },
  timelineLine: {
    position: "absolute",
    top: 14,
    width: StyleSheet.hairlineWidth,
    opacity: 0.82,
  },
  timelineNode: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineNodeCore: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    opacity: 0.7,
  },
  timelineContent: {
    flex: 1,
    minWidth: 0,
  },
  timelineMonthHeader: {
    minHeight: 22,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  monthTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
  },
  monthCountPill: {
    minHeight: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 9,
    justifyContent: "center",
  },
  monthCountText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "600",
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
  },
  photoTile: {
    gap: 4,
  },
  photoImage: {
    borderRadius: 20,
  },
  photoDate: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  photoTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  loadingState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    minHeight: 180,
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
