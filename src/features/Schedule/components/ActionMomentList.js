/**
 * ActionMomentList — 日记编辑页底部的「今日行动记录」聚合列表
 *
 * 宿主：DiaryEditorScreen（showDayMoments=true 时渲染）
 * 数据源：getActionMomentThoughtsByDate → 按 action 分组的 action_moment thoughts
 * 交互：点击单条记录 → push BioDetail 编辑
 */

import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { getActionMomentThoughtsByDate } from "@shared/database";
import { getSoulAttribute } from "@shared/theme/constants";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";

const FALLBACK_ACTION_TITLE = "已删除的行动";
const FALLBACK_DOT_COLOR = "#C7C7CC";
const MAX_PREVIEW_LENGTH = 80;

const formatTimeFromTimestamp = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const getContentPreview = (content) => {
  if (!content) return "";
  // 去除 markdown 标记，取前 N 个字符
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

export default function ActionMomentList({ momentDate }) {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [items, setItems] = useState([]);

  useFocusEffect(
    useCallback(() => {
      if (!momentDate) return;

      const load = async () => {
        const map = await getActionMomentThoughtsByDate(momentDate);
        // 扁平化：map 是 { actionId: [thoughts] }
        const flat = [];
        Object.values(map).forEach((thoughts) => {
          thoughts.forEach((thought) => flat.push(thought));
        });
        // 按 created_at 排序
        flat.sort((a, b) => (a.created_at || 0) - (b.created_at || 0));
        setItems(flat);
      };

      load();
    }, [momentDate]),
  );

  if (items.length === 0) return null;

  const handlePress = (item) => {
    navigation.push("BioDetail", {
      bioItem: { id: item.id, type: "thought" },
    });
  };

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <Ionicons name="document-text-outline" size={15} color="#8E8E93" />
        <Text style={s.headerTitle}>
          {t("diary.actionMoments", "今日行动记录")}
        </Text>
        <Text style={s.headerCount}>{items.length}</Text>
      </View>

      {items.map((item) => {
        const dotColor = item.action_color
          ? getSoulAttribute(item.action_color)?.color || FALLBACK_DOT_COLOR
          : FALLBACK_DOT_COLOR;
        const actionTitle = item.action_title || FALLBACK_ACTION_TITLE;
        const timeStr = formatTimeFromTimestamp(item.created_at);
        const preview = getContentPreview(item.content);

        return (
          <Bounceable
            key={item.id}
            style={s.itemCard}
            onPress={() => handlePress(item)}
          >
            <View style={s.itemHeader}>
              <View style={[s.dot, { backgroundColor: dotColor }]} />
              <Text style={s.actionTitle} numberOfLines={1}>
                {actionTitle}
              </Text>
              {timeStr ? (
                <Text style={s.timeLabel}>{timeStr}</Text>
              ) : null}
              <Ionicons
                name="chevron-forward"
                size={14}
                color="#C7C7CC"
                style={s.chevron}
              />
            </View>
            {preview ? (
              <Text style={s.previewText} numberOfLines={2}>
                {preview}
              </Text>
            ) : null}
          </Bounceable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E5EA",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8E8E93",
    marginLeft: 6,
  },
  headerCount: {
    fontSize: 13,
    fontWeight: "500",
    color: "#AEAEB2",
    marginLeft: 6,
  },
  itemCard: {
    backgroundColor: "#F9F9FB",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1C1C1E",
    marginLeft: 8,
    flex: 1,
  },
  timeLabel: {
    fontSize: 13,
    color: "#AEAEB2",
    marginLeft: 8,
  },
  chevron: {
    marginLeft: 4,
  },
  previewText: {
    fontSize: 14,
    color: "#636366",
    lineHeight: 20,
    marginTop: 6,
    marginLeft: 16,
  },
});
