/**
 * ActionMomentHistory — 行动详情页的「行动记录」可展开 section
 *
 * mount 时查 count → 0 则不渲染
 * count > 0 → 显示收起态标题 "行动记录 (N)"
 * 展开 → lazy load 完整列表
 * 点击某条 → push BioDetail 编辑
 */

import React, { useState, useCallback, useEffect, useRef } from "react";
import { View, Text, StyleSheet, LayoutAnimation } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import {
  getActionMomentCountByActionId,
  getActionMomentThoughtsByActionId,
} from "@shared/database";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

const MAX_PREVIEW_LENGTH = 60;

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parseInt(parts[1], 10)}月${parseInt(parts[2], 10)}日`;
};

const getContentPreview = (content) => {
  if (!content) return "";
  const cleaned = content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "[图片]")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_~`]/g, "")
    .replace(/\n+/g, " ")
    .trim();
  if (cleaned.length <= MAX_PREVIEW_LENGTH) return cleaned;
  return cleaned.substring(0, MAX_PREVIEW_LENGTH) + "…";
};

export default function ActionMomentHistory({ actionId, ac }) {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [count, setCount] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // mount 时查 count
  useEffect(() => {
    if (!actionId) return;
    const load = async () => {
      const n = await getActionMomentCountByActionId(actionId);
      if (mountedRef.current) setCount(n);
    };
    load();
  }, [actionId]);

  const handleToggle = useCallback(async () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    if (items.length === 0 && !loading) {
      setLoading(true);
      const list = await getActionMomentThoughtsByActionId(actionId);
      if (mountedRef.current) {
        setItems(list);
        setLoading(false);
      }
    }
  }, [expanded, items.length, loading, actionId]);

  const handlePress = useCallback(
    (item) => {
      navigation.push("BioDetail", {
        bioItem: { id: item.id, type: "thought" },
      });
    },
    [navigation],
  );

  if (count === 0) return null;

  const textColor = ac?.text1 || "#1C1C1E";
  const subColor = ac?.text3 || "#AEAEB2";
  const dividerColor = ac?.divider || "#F2F2F7";

  return (
    <View style={s.container}>
      <View style={[s.divider, { backgroundColor: dividerColor }]} />

      <Bounceable onPress={handleToggle} contentStyle={s.headerRow}>
        <Ionicons
          name="time-outline"
          size={15}
          color={subColor}
        />
        <Text style={[s.headerTitle, { color: textColor }]}>
          {t("planning.detail.actionRecords", "行动记录")}
        </Text>
        <Text style={[s.headerCount, { color: subColor }]}>
          ({count})
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={subColor}
          style={s.chevron}
        />
      </Bounceable>

      {expanded && (
        <View style={s.listContainer}>
          {loading ? (
            <Text style={[s.loadingText, { color: subColor }]}>
              {t("common.loading", "加载中...")}
            </Text>
          ) : (
            items.map((item, index) => {
              const preview = getContentPreview(item.content);
              const hasImages = Array.isArray(item.images) && item.images.length > 0;

              return (
                <Bounceable
                  key={item.id}
                  style={[
                    s.recordItem,
                    index < items.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: dividerColor,
                    },
                  ]}
                  onPress={() => handlePress(item)}
                >
                  <View style={s.recordHeader}>
                    <Text style={[s.dateLabel, { color: textColor }]}>
                      {formatDate(item.date)}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={14}
                      color={subColor}
                    />
                  </View>
                  {preview ? (
                    <Text
                      style={[s.previewText, { color: ac?.text2 || "#636366" }]}
                      numberOfLines={2}
                    >
                      {preview}
                    </Text>
                  ) : hasImages ? (
                    <Text style={[s.previewText, { color: subColor }]}>
                      [图片]
                    </Text>
                  ) : null}
                </Bounceable>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 0,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 6,
  },
  headerCount: {
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 4,
  },
  chevron: {
    marginLeft: "auto",
  },
  listContainer: {
    marginTop: 4,
  },
  loadingText: {
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 16,
  },
  recordItem: {
    paddingVertical: 12,
  },
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
});
