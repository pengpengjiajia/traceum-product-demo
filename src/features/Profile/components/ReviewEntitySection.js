import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";

const EntityTile = ({ item, colors, lineColor, compact = false, onPress }) => (
  <Bounceable
    scaleTo={onPress ? 0.96 : 1}
    disabled={!onPress}
    onPress={onPress}
    style={[
      styles.entityTile,
      compact && styles.entityTileCompact,
      { backgroundColor: colors.background, borderColor: lineColor },
    ]}
  >
    {item.image ? (
      <Image source={item.image} style={styles.entityImage} contentFit="cover" />
    ) : (
      <View style={[styles.entityImage, styles.entityImageFallback]}>
        <Ionicons name="cube-outline" size={16} color={colors.secondaryText} />
      </View>
    )}
    <Text style={[styles.entityTitle, { color: colors.primaryText }]} numberOfLines={1}>
      {item.title || "未命名实体"}
    </Text>
  </Bounceable>
);

const Metric = ({ label, value, colors, accentColor }) => {
  if (!value) return null;
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricValue, { color: accentColor }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.secondaryText }]}>{label}</Text>
    </View>
  );
};

const EntityStrip = ({ title, items, colors, lineColor }) => {
  if (!items?.length) return null;
  return (
    <View style={styles.stripBlock}>
      <Text style={[styles.stripTitle, { color: colors.primaryText }]}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.stripContent}
      >
        {items.map((item) => (
          <EntityTile key={item.id} item={item} colors={colors} lineColor={lineColor} />
        ))}
      </ScrollView>
    </View>
  );
};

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

  return (
    <View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>实体</Text>
        <Bounceable
          scaleTo={0.96}
          onPress={() => navigation?.navigate("Museum")}
          style={styles.museumButton}
        >
          <Text style={[styles.museumButtonText, { color: accentColor }]}>
            旧物博物馆
          </Text>
          <Ionicons name="chevron-forward" size={14} color={accentColor} />
        </Bounceable>
      </View>

      <View style={styles.metricsRow}>
        <Metric
          label="新照面"
          value={createdItems.length ? `${createdItems.length}` : null}
          colors={colors}
          accentColor={accentColor}
        />
        <Metric
          label="被触达"
          value={touchedItems.length ? `${touchedItems.length}` : null}
          colors={colors}
          accentColor={accentColor}
        />
        <Metric
          label="博物馆"
          value={museumCount ? `${museumCount}` : null}
          colors={colors}
          accentColor={accentColor}
        />
      </View>

      <EntityStrip
        title="相关实体"
        items={touchedItems}
        colors={colors}
        lineColor={lineColor}
      />
      <EntityStrip title="新进入的实体" items={createdItems} colors={colors} lineColor={lineColor} />

      <View style={styles.stripBlock}>
        <Text style={[styles.stripTitle, { color: colors.primaryText }]}>旧物博物馆</Text>
        {museumItems.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContent}
          >
            {museumItems.map((item) => (
              <EntityTile
                key={item.id}
                item={item}
                compact
                colors={colors}
                lineColor={lineColor}
                onPress={() => navigation?.navigate("MuseumDetail", { item })}
              />
            ))}
          </ScrollView>
        ) : (
          <Text style={[styles.quietText, { color: colors.secondaryText }]}>
            一切仍在身边
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
  },
  museumButton: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  museumButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  metric: {
    flex: 1,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: "600",
  },
  metricLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  stripBlock: {
    marginTop: 12,
    gap: 8,
  },
  stripTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  stripContent: {
    gap: 8,
    paddingRight: 2,
  },
  entityTile: {
    width: 110,
    minHeight: 96,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 8,
    gap: 7,
  },
  entityTileCompact: {
    width: 94,
  },
  entityImage: {
    width: "100%",
    height: 48,
    borderRadius: 14,
  },
  entityImageFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  entityTitle: {
    fontSize: 12,
    fontWeight: "500",
  },
  quietText: {
    fontSize: 13,
    paddingVertical: 8,
  },
});
