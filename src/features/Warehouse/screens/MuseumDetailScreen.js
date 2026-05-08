import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  SafeAreaView,
  Animated,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  updateItem,
  deleteItem,
  getMentionsByItemId,
  getItemLogs,
  getItemManualNotes,
} from "@shared/database";
import { calculateItemMetrics } from "@shared/utils/itemHelper";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import {
  getWarehouseDetailLabel,
  getWarehouseStatusLabel,
} from "../utils/displayLabels";

const { width } = Dimensions.get("window");

// A specialized "Archive" view for items in the museum
// Visuals: Old paper, Typewriter font style, Sepia tones
export default function MuseumDetailScreen({ route, navigation }) {
  const { item } = route.params;
  const { t } = useLanguage();

  // Animation for fade in
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Dynamic archive relations (manual notes, linked diaries, item logs)
  const [linkedDiaries, setLinkedDiaries] = React.useState([]);
  const [manualNotes, setManualNotes] = React.useState([]);
  const [usageLogs, setUsageLogs] = React.useState([]);

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const loadMentions = React.useCallback(async () => {
    try {
      const [data, notes, logs] = await Promise.all([
        getMentionsByItemId(item.id),
        getItemManualNotes(item.id),
        getItemLogs(item.id),
      ]);
      setLinkedDiaries(data || []);
      setManualNotes(notes || []);
      setUsageLogs(logs || []);
    } catch (error) {
      console.error("MuseumDetailScreen loadMentions failed:", error);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t(
          "profile.farewellMuseum.archiveLoadFailed",
          "档案记录暂时无法读取完整内容，请稍后再试。",
        ),
      );
    }
  }, [item.id, t]);

  useFocusEffect(
    React.useCallback(() => {
      loadMentions();
    }, [loadMentions]),
  );

  // Combine legacy bio, manual entity notes, mentions, and item logs.
  const timelineEvents = React.useMemo(() => {
    const legacyBio = (item.biography || []).map((b) => ({
      ...b,
      source: "bio",
      images: normalizeImages(b.images),
    }));
    const manuals = manualNotes.map((note) => ({
      id: note.id,
      title: note.title || t("warehouse.detail.entityNotes", "实体小记"),
      content: note.content,
      date: note.date,
      images: normalizeImages(note.images),
      source: "manual",
    }));
    const linked = linkedDiaries.map((d) => ({
      id: d.id,
      title: d.title || null,
      content: d.content,
      date: d.date,
      images: normalizeImages(d.images),
      source: "diary",
    }));
    const usages = usageLogs.map((log) => ({
      id: log.id,
      title: log.title || null,
      content: log.content,
      date: log.date,
      images: normalizeImages(log.images),
      source: "usage",
    }));

    const allEvents = [...legacyBio, ...manuals, ...linked, ...usages];
    const uniqueEvents = [];
    const seenKeys = new Set();

    for (const entry of allEvents) {
      const key = getTimelineEventKey(entry);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      uniqueEvents.push(entry);
    }

    // Merge and sort descending (newest first).
    return uniqueEvents
      .filter((entry) => hasReadableText(entry.content) || hasReadableText(entry.title))
      .map((entry) => ({
        ...entry,
        image: entry.images && entry.images.length > 0 ? entry.images[0] : null,
      }))
      .sort((a, b) => getDateTime(b.date) - getDateTime(a.date));
  }, [item.biography, linkedDiaries, manualNotes, usageLogs, t]);

  const archiveProperties = React.useMemo(() => {
    const coreLabels = new Set(["日期", "价格", "开始日期", "开始使用"]);
    const props = Array.isArray(item.basicProperties) ? item.basicProperties : [];
    return props
      .filter((prop) => prop?.label && hasReadableText(prop.value))
      .filter((prop) => !coreLabels.has(prop.label))
      .map((prop) => ({
        id: prop.id || prop.label,
        label: prop.label,
        value: formatPropertyValue(prop),
      }));
  }, [item.basicProperties]);

  const archiveCustomFields = React.useMemo(() => {
    const fields = Array.isArray(item.customFields) ? item.customFields : [];
    return fields.filter(
      (field) =>
        hasReadableText(field?.content) ||
        (Array.isArray(field?.tags) && field.tags.length > 0),
    );
  }, [item.customFields]);

  const hasEntityDetails =
    hasReadableText(item.subtitle) ||
    archiveProperties.length > 0 ||
    archiveCustomFields.length > 0;

  // Format dates nicely
  const formatDate = (dateString) => {
    if (!dateString) return "???";
    const d = new Date(dateString);
    return isNaN(d) ? dateString : d.toLocaleDateString();
  };

  const handleDeleteArchive = () => {
    Alert.alert(
      t("profile.farewellMuseum.deleteArchive", "删除档案"),
      t(
        "profile.farewellMuseum.deleteArchiveConfirm",
        "此实体会进入回收站，可在回收站恢复。是否删除？",
      ),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.delete", "删除"),
          style: "destructive",
          onPress: async () => {
            try {
              const ok = await deleteItem(item.id);
              if (!ok) throw new Error("deleteItem returned false");
              Alert.alert(
                t("profile.farewellMuseum.deletedTitle", "已删除"),
                t("profile.farewellMuseum.deletedMessage", "档案已移入回收站。"),
                [
                  {
                    text: t("common.confirm", "确定"),
                    onPress: () => navigation.goBack(),
                  },
                ],
              );
            } catch (error) {
              console.error("MuseumDetailScreen delete failed:", error);
              Alert.alert(
                t("profile.farewellMuseum.deleteFailedTitle", "删除失败"),
                t("profile.farewellMuseum.deleteFailedMessage", "档案暂时无法删除，请稍后再试。"),
              );
            }
          },
        },
      ],
    );
  };

  const restoreArchiveStatus = async (nextStatus) => {
    try {
      await updateItem({ ...item, status: nextStatus });
      Alert.alert(
        t("profile.farewellMuseum.restoredTitle", "已取出"),
        t("profile.farewellMuseum.restoredMessage", "实体已回到仓库，状态：{{status}}", {
          status: getWarehouseStatusLabel(nextStatus, t),
        }),
        [{ text: t("common.confirm", "确定"), onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      console.error("MuseumDetailScreen restore failed:", error);
      Alert.alert(
        t("profile.farewellMuseum.restoreFailedTitle", "取出失败"),
        t("profile.farewellMuseum.restoreFailedMessage", "档案暂时无法恢复，请稍后再试。"),
      );
    }
  };

  const handleArchiveActions = () => {
    showActionSheetWithOptions(
      {
        title: t("profile.farewellMuseum.archiveActions", "档案操作"),
        message: t(
          "profile.farewellMuseum.archiveActionsMessage",
          "取出档案，或将此实体移入回收站。",
        ),
        options: [
          t("profile.farewellMuseum.restoreInUse", "恢复为使用中"),
          t("profile.farewellMuseum.restoreDusty", "恢复为冷落期"),
          t("common.delete", "删除"),
          t("common.cancel", "取消"),
        ],
        destructiveButtonIndex: 2,
        cancelButtonIndex: 3,
      },
      async (selectedIndex) => {
        if (selectedIndex === 0) {
          await restoreArchiveStatus("正在使用");
        } else if (selectedIndex === 1) {
          await restoreArchiveStatus("冷落期");
        } else if (selectedIndex === 2) {
          handleDeleteArchive();
        }
      },
    );
  };

  return (
    <View style={styles.container}>
      {/* Background Texture Color (Old Lace / Antique) */}
      <View style={styles.paperBg} />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <ToolbarIconButton
            onPress={() => navigation.goBack()}
            icon="close"
            color="#5D4037"
            style={styles.backButton}
          />
          <Text style={styles.headerTitle}>
            {t("profile.farewellMuseum.archiveRecord", "档案记录")}
          </Text>
          <ToolbarIconButton
            onPress={handleArchiveActions}
            icon="ellipsis-horizontal"
            color="#5D4037"
            style={styles.menuButton}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. The Image (Polaroid Style) */}
          <Animated.View style={[styles.polaroidFrame, { opacity: fadeAnim }]}>
            <View style={styles.imageInner}>
              {item.image ? (
                <Image
                  source={item.image}
                  style={styles.vintageImage}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.vintageImage, styles.placeholderImage]}>
                  <Text style={styles.placeholderText}>
                    {t("profile.farewellMuseum.noImage", "无影像记录")}
                  </Text>
                </View>
              )}
              {/* Sepia Overlay */}
              <View style={styles.sepiaOverlay} />
            </View>
            <Text style={styles.polaroidCaption}>{item.title}</Text>
          </Animated.View>

          {/* 2. The Document (Typewriter Details) */}
          <View style={styles.docSection}>
            <View style={styles.stampMark}>
              <Text style={styles.stampText}>
                {t("profile.farewellMuseum.archivedStatus", "已告别")}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>{t("profile.farewellMuseum.archiveNo", "收录编号:")}</Text>
              <Text style={styles.value}>ARCHIVE-{item.id.slice(-6)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>{t("profile.farewellMuseum.firstMet", "初次相遇:")}</Text>
              <Text style={styles.value}>{formatDate(item.date)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>{t("profile.farewellMuseum.originalPrice", "当时身价:")}</Text>
              <Text style={styles.value}>¥{item.price || "0"}</Text>
            </View>

            {/* New Fields: Held Days & Daily Cost */}
            {(() => {
              const { heldDays, dailyCost } = calculateItemMetrics(
                item.price,
                item.date,
                item.statusHistory,
                "告别",
              );

              if (heldDays !== null) {
                return (
                  <>
                    <View style={styles.infoRow}>
                      <Text style={styles.label}>{t("profile.farewellMuseum.heldDaysLabel", "持有天数:")}</Text>
                      <Text style={styles.value}>
                        {t("profile.farewellMuseum.heldDaysValue", "{{count}} 天", {
                          count: heldDays,
                        })}
                      </Text>
                    </View>
                    {dailyCost !== null && (
                      <View style={styles.infoRow}>
                        <Text style={styles.label}>
                          {t("profile.farewellMuseum.dailyCostLabel", "日均消耗:")}
                        </Text>
                        <Text style={styles.value}>
                          ¥{dailyCost} {t("profile.farewellMuseum.perDay", "/天")}
                        </Text>
                      </View>
                    )}
                  </>
                );
              }
              return null;
            })()}
          </View>

          {/* Original entity details */}
          {hasEntityDetails && (
            <View style={styles.entityDetailSection}>
              <Text style={styles.archiveSectionHeader}>
                {t("profile.farewellMuseum.originalArchive", "—— 原始档案 ——")}
              </Text>

              {hasReadableText(item.subtitle) && (
                <View style={styles.subtitleArchive}>
                  <Text style={styles.subtitleLabel}>
                    {t("profile.farewellMuseum.shortDescription", "短描述")}
                  </Text>
                  <Text style={styles.subtitleValue}>{item.subtitle}</Text>
                </View>
              )}

              {archiveProperties.length > 0 && (
                <View style={styles.archiveGrid}>
                  {archiveProperties.map((prop) => (
                    <View key={prop.id} style={styles.archiveProperty}>
                      <Text style={styles.archivePropertyLabel}>
                        {getWarehouseDetailLabel(prop.label, t)}
                      </Text>
                      <Text style={styles.archivePropertyValue}>{prop.value}</Text>
                    </View>
                  ))}
                </View>
              )}

              {archiveCustomFields.map((field) => (
                <View key={field.id || field.title} style={styles.archiveField}>
                  <Text style={styles.archiveFieldTitle}>
                    {field.title
                      ? getWarehouseDetailLabel(field.title, t)
                      : t("warehouse.detail.customBlock", "自定义区块")}
                  </Text>
                  {Array.isArray(field.tags) && field.tags.length > 0 && (
                    <View style={styles.archiveTagRow}>
                      {field.tags.map((tag) => (
                        <Text key={tag} style={styles.archiveTag}>
                          {tag}
                        </Text>
                      ))}
                    </View>
                  )}
                  {hasReadableText(field.content) && (
                    <Text style={styles.archiveFieldContent}>{field.content}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* 使用统计 (Usage Stats) */}
          {usageLogs.length > 0 && (
            <View style={styles.usageSection}>
              <Text style={styles.usageHeader}>
                {t("profile.farewellMuseum.usageHistory", "—— 使用履历 ——")}
              </Text>
              <View style={styles.usageStatsRow}>
                <View style={styles.usageStatItem}>
                  <Text style={styles.usageStatNumber}>{usageLogs.length}</Text>
                  <Text style={styles.usageStatLabel}>
                    {t("profile.farewellMuseum.usageCount", "使用次数")}
                  </Text>
                </View>
                <View style={styles.usageStatDivider} />
                <View style={styles.usageStatItem}>
                  <Text style={styles.usageStatNumber}>
                    {(() => {
                      // 计算本月使用次数
                      const now = new Date();
                      const year = now.getFullYear();
                      const month = now.getMonth();
                      return usageLogs.filter((log) => {
                        const logDate = new Date(log.date);
                        return (
                          logDate.getFullYear() === year && logDate.getMonth() === month
                        );
                      }).length;
                    })()}
                  </Text>
                  <Text style={styles.usageStatLabel}>
                    {t("profile.farewellMuseum.usageThisMonth", "本月使用")}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* 3. The Story (Diary / Bio) */}
          <View style={styles.diarySection}>
            <Text style={styles.diaryHeader}>
              {t("profile.farewellMuseum.memoryFragments", "—— 记忆碎片 ——")}
            </Text>
            {timelineEvents.length === 0 ? (
              <Text style={styles.diaryText}>
                {t(
                  "profile.farewellMuseum.noMemoryText",
                  "这段记忆随风而去了，没有留下文字...",
                )}
              </Text>
            ) : (
              timelineEvents.map((bio, index) => (
                <View key={index} style={styles.diaryEntry}>
                  <View style={styles.diaryDateRow}>
                    <View
                      style={[
                        styles.diaryDot,
                        bio.source === "diary" && {
                          backgroundColor: "#5D4037",
                          borderColor: "#FFF",
                        },
                        bio.source === "manual" && {
                          backgroundColor: "#C48B9F",
                          borderColor: "#FFF",
                        },
                        bio.source === "usage" && {
                          backgroundColor: "#4CD964",
                          borderColor: "#FFF",
                        },
                      ]}
                    />
                    <Text style={styles.diaryDate}>{formatDate(bio.date)}</Text>
                    {bio.source === "diary" && (
                      <Ionicons
                        name="link-outline"
                        size={12}
                        color="#8D6E63"
                        style={{ marginLeft: 6 }}
                      />
                    )}
                    {bio.source === "usage" && (
                      <Ionicons
                        name="checkmark-done-outline"
                        size={12}
                        color="#4CD964"
                        style={{ marginLeft: 6 }}
                      />
                    )}
                    {bio.source === "manual" && (
                      <Ionicons
                        name="document-text-outline"
                        size={12}
                        color="#C48B9F"
                        style={{ marginLeft: 6 }}
                      />
                    )}
                  </View>
                  {bio.title && <Text style={styles.diaryTitle}>{bio.title}</Text>}
                  <Text style={styles.diaryContent}>{bio.content}</Text>
                  {bio.image && (
                    <Image
                      source={bio.image}
                      style={styles.diaryImage}
                      contentFit="cover"
                    />
                  )}
                </View>
              ))
            )}
            <Text style={styles.endMark}>THE END</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const hasReadableText = (value) => {
  if (value === null || value === undefined) return false;
  return String(value).trim().length > 0;
};

const getDateTime = (dateString) => {
  if (!dateString) return 0;
  const time = new Date(dateString).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const normalizeImages = (images) => {
  if (Array.isArray(images)) return images.filter(Boolean);
  if (!images || typeof images !== "string") return [];
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch (_error) {
    return images ? [images] : [];
  }
};

const formatPropertyValue = (prop) => {
  if (!prop) return "";
  const value = String(prop.value ?? "");
  if (prop.type === "date") return value.replace(/-/g, ".");
  if (prop.type === "price") return `¥${value}`;
  return value;
};

const getTimelineEventKey = (entry) => {
  if (entry?.id) {
    const namespace = entry.source === "usage" ? "item_log" : "thought";
    return `${namespace}:${entry.id}`;
  }
  return `${entry?.source || "unknown"}:${entry?.date || ""}:${entry?.title || ""}:${
    entry?.content || ""
  }`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1C1C1E", // Outer darkness
  },
  paperBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#F3E5AB", // Cornsilk/Old Paper
    opacity: 0.9,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  backButton: {
    width: 36,
    height: 36,
  },
  menuButton: {
    width: 36,
    height: 36,
  },
  headerTitle: {
    fontSize: 18,
    color: "#5D4037", // Dark Brown
    fontWeight: "600",
    fontFamily: "Courier", // Typewriter feel
    letterSpacing: 2,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 50,
  },
  polaroidFrame: {
    backgroundColor: "#FFF",
    padding: 12,
    paddingBottom: 40, // Polaroid bottom space
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 30,
    transform: [{ rotate: "-2deg" }],
    alignSelf: "center",
    width: width * 0.85,
  },
  imageInner: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#EEE",
    position: "relative",
  },
  vintageImage: {
    width: "100%",
    height: "100%",
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#AAA",
    fontFamily: "Courier",
  },
  sepiaOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(112, 66, 20, 0.15)", // Sepia tint
    zIndex: 10,
  },
  polaroidCaption: {
    position: "absolute",
    bottom: 10,
    width: "100%",
    textAlign: "center",
    fontFamily: "Courier",
    fontSize: 20,
    color: "#333",
    fontWeight: "600",
  },
  docSection: {
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: "#5D4037",
    borderStyle: "dashed",
    paddingVertical: 20,
    marginBottom: 30,
    position: "relative",
  },
  stampMark: {
    position: "absolute",
    right: 10,
    top: 20,
    borderWidth: 3,
    borderColor: "#D32F2F", // Red ink
    borderRadius: 8,
    padding: 5,
    transform: [{ rotate: "15deg" }],
    opacity: 0.7,
  },
  stampText: {
    color: "#D32F2F",
    fontWeight: "600",
    fontSize: 15,
    letterSpacing: 1,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "center",
  },
  label: {
    width: 100,
    fontSize: 15,
    color: "#8D6E63",
    fontFamily: "Courier",
    fontWeight: "600",
  },
  value: {
    fontSize: 17,
    color: "#3E2723",
    fontFamily: "Courier",
  },
  diarySection: {
    paddingHorizontal: 10,
  },
  diaryHeader: {
    textAlign: "center",
    fontSize: 17,
    color: "#5D4037",
    marginBottom: 20,
    fontStyle: "italic",
    fontWeight: "600",
  },
  diaryText: {
    textAlign: "center",
    fontStyle: "italic",
    color: "#8D6E63",
  },
  diaryEntry: {
    marginBottom: 20,
    borderLeftWidth: 2,
    borderLeftColor: "#D7CCC8",
    paddingLeft: 15,
  },
  diaryDateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
    marginLeft: -22, // Align dot with line
  },
  diaryDot: {
    width: 12,
    height: 12,
    borderRadius: 8,
    backgroundColor: "#8D6E63",
    borderWidth: 2,
    borderColor: "#F3E5AB",
    marginRight: 10,
  },
  diaryDate: {
    fontSize: 15,
    color: "#5D4037",
    fontWeight: "600",
    fontFamily: "Courier",
  },
  diaryTitle: {
    fontSize: 15,
    color: "#3E2723",
    fontWeight: "600",
    fontFamily: "Courier",
    marginBottom: 4,
  },
  diaryContent: {
    fontSize: 15,
    color: "#4E342E",
    lineHeight: 24,
    fontFamily: "Courier",
  },
  diaryImage: {
    width: "100%",
    height: 150,
    marginTop: 10,
    borderRadius: 4,
    opacity: 0.9,
  },
  endMark: {
    textAlign: "center",
    marginTop: 30,
    fontSize: 13,
    color: "#8D6E63",
    letterSpacing: 4,
  },

  // Usage Stats (使用统计)
  usageSection: {
    backgroundColor: "#FFF8E1",
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#FFE082",
  },
  usageHeader: {
    fontSize: 15,
    color: "#8D6E63",
    textAlign: "center",
    letterSpacing: 2,
    marginBottom: 16,
    fontWeight: "600",
  },
  usageStatsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  usageStatItem: {
    flex: 1,
    alignItems: "center",
  },
  usageStatNumber: {
    fontSize: 32,
    fontWeight: "600",
    color: "#5D4037",
  },
  usageStatLabel: {
    fontSize: 13,
    color: "#8D6E63",
    marginTop: 4,
  },
  usageStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#D7CCC8",
  },
  entityDetailSection: {
    backgroundColor: "rgba(255, 248, 225, 0.72)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#C7A56B",
  },
  archiveSectionHeader: {
    fontSize: 15,
    color: "#5D4037",
    textAlign: "center",
    letterSpacing: 2,
    marginBottom: 16,
    fontWeight: "600",
    fontFamily: "Courier",
  },
  subtitleArchive: {
    marginBottom: 16,
  },
  subtitleLabel: {
    fontSize: 13,
    color: "#8D6E63",
    marginBottom: 5,
    fontFamily: "Courier",
    fontWeight: "600",
  },
  subtitleValue: {
    fontSize: 16,
    lineHeight: 23,
    color: "#3E2723",
    fontFamily: "Courier",
  },
  archiveGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  archiveProperty: {
    width: "48%",
    marginBottom: 16,
  },
  archivePropertyLabel: {
    fontSize: 13,
    color: "#8D6E63",
    marginBottom: 5,
    fontFamily: "Courier",
    fontWeight: "600",
  },
  archivePropertyValue: {
    fontSize: 16,
    color: "#3E2723",
    fontFamily: "Courier",
  },
  archiveField: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#D7CCC8",
    paddingTop: 14,
    marginTop: 8,
  },
  archiveFieldTitle: {
    fontSize: 14,
    color: "#8D6E63",
    marginBottom: 8,
    fontFamily: "Courier",
    fontWeight: "600",
  },
  archiveTagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  archiveTag: {
    fontSize: 12,
    color: "#5D4037",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#BCAAA4",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontFamily: "Courier",
  },
  archiveFieldContent: {
    fontSize: 15,
    lineHeight: 23,
    color: "#4E342E",
    fontFamily: "Courier",
  },
});
