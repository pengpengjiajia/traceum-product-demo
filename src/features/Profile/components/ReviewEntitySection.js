import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { formatFocusMinutes } from "./ReviewTimeline.utils";

const mergeRangeEntities = (createdItems, touchedItems) => {
  const byId = new Map();

  (createdItems || []).forEach((item) => {
    byId.set(item.id, { ...item, isNew: true });
  });

  (touchedItems || []).forEach((item) => {
    const current = byId.get(item.id) || {};
    byId.set(item.id, {
      ...current,
      ...item,
      isNew: Boolean(current.isNew),
      logCount: Math.max(current.logCount || 0, item.logCount || 0),
      linkCount: Math.max(current.linkCount || 0, item.linkCount || 0),
      sessionCount: Math.max(current.sessionCount || 0, item.sessionCount || 0),
      focusMinutes: Math.max(current.focusMinutes || 0, item.focusMinutes || 0),
    });
  });

  return [...byId.values()].slice(0, 12);
};

const buildEntityMarks = (item, compact = false) => {
  const marks = [];
  if (item.isNew) marks.push("新照面");
  if (item.logCount > 0) marks.push(`${item.logCount} 次照面`);
  if (item.sessionCount > 0) marks.push(`${item.sessionCount} 次行动`);
  if (item.focusMinutes > 0) marks.push(formatFocusMinutes(item.focusMinutes));
  if (item.linkCount > 0) marks.push(`${item.linkCount} 条想法`);
  if (item.status === "告别") marks.push("馆藏");
  return marks.slice(0, compact ? 2 : 3).filter(Boolean);
};

const EntityTile = ({
  item,
  colors,
  lineColor,
  compact = false,
  onPress,
}) => {
  const marks = buildEntityMarks(item, compact);

  return (
    <Bounceable
      scaleTo={onPress ? 0.96 : 1}
      disabled={!onPress}
      onPress={onPress}
      style={[
        styles.entityTile,
        compact && styles.entityTileCompact,
        { backgroundColor: colors.card, borderColor: lineColor, shadowColor: colors.primaryText },
      ]}
    >
      {item.image ? (
        <Image source={item.image} style={styles.entityImage} contentFit="cover" />
      ) : (
        <View style={[styles.entityImage, styles.entityImageFallback, { backgroundColor: colors.background }]}>
          <Ionicons name="cube-outline" size={17} color={colors.secondaryText} />
        </View>
      )}
      <Text style={[styles.entityTitle, { color: colors.primaryText }]} numberOfLines={2}>
        {item.title || "未命名实体"}
      </Text>
      {marks.length ? (
        <View style={styles.markRow}>
          {marks.map((mark) => (
            <View
              key={mark}
              style={[styles.markPill, { backgroundColor: colors.background, borderColor: lineColor }]}
            >
              <Text style={[styles.markText, { color: colors.secondaryText }]} numberOfLines={1}>
                {mark}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Bounceable>
  );
};

const SectionHeader = ({ title, actionLabel, onAction, colors, accentColor }) => (
  <View style={styles.header}>
    <Text style={[styles.title, { color: colors.primaryText }]}>{title}</Text>
    {actionLabel ? (
      <Bounceable scaleTo={0.96} onPress={onAction} style={styles.headerAction}>
        <Text style={[styles.headerActionText, { color: accentColor }]}>
          {actionLabel}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={accentColor} />
      </Bounceable>
    ) : null}
  </View>
);

export default function ReviewEntitySection({
  entityReview,
  colors,
  accentColor,
  lineColor,
  navigation,
}) {
  const createdItems = entityReview?.createdItems || [];
  const touchedItems = entityReview?.touchedItems || [];
  const museumItems = entityReview?.museumItems || [];
  const museumCount = entityReview?.museumCount || 0;
  const protagonistItems = useMemo(
    () => mergeRangeEntities(createdItems, touchedItems),
    [createdItems, touchedItems],
  );

  if (!protagonistItems.length && !museumItems.length && !museumCount) return null;

  return (
    <View style={styles.section}>
      {protagonistItems.length ? (
        <View style={styles.block}>
          <SectionHeader
            title="本段主角"
            colors={colors}
            accentColor={accentColor}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContent}
          >
            {protagonistItems.map((item) => (
              <EntityTile
                key={item.id}
                item={item}
                colors={colors}
                lineColor={lineColor}
                onPress={() =>
                  navigation?.navigate("AddItem", {
                    item,
                    categoryTitle: "实体详情",
                  })
                }
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {museumItems.length || museumCount ? (
        <View style={styles.block}>
          <SectionHeader
            title="旧物博物馆"
            actionLabel="进入"
            onAction={() => navigation?.navigate("Museum")}
            colors={colors}
            accentColor={accentColor}
          />
          {museumItems.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stripContent}
            >
              {museumItems.map((item) => (
                <EntityTile
                  key={item.id}
                  item={{ ...item, status: "告别" }}
                  compact
                  colors={colors}
                  lineColor={lineColor}
                  onPress={() => navigation?.navigate("MuseumDetail", { item })}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 26,
    gap: 22,
  },
  block: {
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
  },
  headerAction: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  headerActionText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  stripContent: {
    gap: 10,
    paddingRight: 16,
  },
  entityTile: {
    width: 142,
    minHeight: 158,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    gap: 8,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  entityTileCompact: {
    width: 118,
    minHeight: 138,
  },
  entityImage: {
    width: "100%",
    height: 74,
    borderRadius: 16,
  },
  entityImageFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  entityTitle: {
    minHeight: 34,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
  },
  markRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  markPill: {
    maxWidth: "100%",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  markText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "500",
  },
});
