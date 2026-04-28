import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { getSoulAttribute } from "@shared/theme/constants";
import {
  CONNECTION_TYPE_LABELS,
  formatFocusMinutes,
  getEntryText,
} from "./ReviewTimeline.utils";

export const DaySummary = ({ day, colors, accentColor }) => {
  const metrics = [
    { label: "专注", value: formatFocusMinutes(day.minutes) },
    { label: "记录", value: day.recordCount > 0 ? `${day.recordCount}` : null },
    { label: "照面", value: day.itemTouches?.length > 0 ? `${day.itemTouches.length}` : null },
  ].filter((metric) => metric.value);

  if (!metrics.length) {
    return (
      <View style={styles.quietBox}>
        <Text style={[styles.quietText, { color: colors.secondaryText }]}>
          这一天很安静
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.summaryRow}>
      {metrics.map((metric) => (
        <View key={metric.label} style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: accentColor }]}>
            {metric.value}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>
            {metric.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

export const SectionBlock = ({ title, children, colors }) => {
  if (!children || React.Children.count(children) === 0) return null;
  return (
    <View style={styles.sectionBlock}>
      <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
};

export const ConnectionChips = ({ connections, colors, lineColor }) => {
  if (!connections?.length) return null;

  return (
    <View style={styles.connectionRow}>
      {connections.slice(0, 4).map((connection) => (
        <View
          key={`${connection.type}-${connection.id}`}
          style={[
            styles.connectionChip,
            { backgroundColor: colors.background, borderColor: lineColor },
          ]}
        >
          <Text style={[styles.connectionType, { color: colors.secondaryText }]}>
            {CONNECTION_TYPE_LABELS[connection.type] || "连接"}
          </Text>
          <Text
            style={[styles.connectionText, { color: colors.secondaryText }]}
            numberOfLines={1}
          >
            {connection.title}
          </Text>
        </View>
      ))}
    </View>
  );
};

export const FocusSessionRow = ({ session, colors, accentColor, lineColor }) => {
  const durationText = formatFocusMinutes(session.minutes);
  const planPath = [session.goal?.title, session.project?.title].filter(Boolean).join(" / ");
  const soulColor = getSoulAttribute(session.colorType).color || accentColor;

  return (
    <View style={styles.sessionRow}>
      <View style={styles.sessionHeader}>
        <View style={[styles.soulDot, { backgroundColor: soulColor }]} />
        <Text style={[styles.entryTitle, { color: colors.primaryText }]} numberOfLines={1}>
          {session.actionTitle || "未命名行动"}
        </Text>
        {durationText ? (
          <Text style={[styles.durationText, { color: accentColor }]}>
            {durationText}
          </Text>
        ) : null}
      </View>

      {planPath ? (
        <Text style={[styles.entryMeta, { color: colors.secondaryText }]} numberOfLines={1}>
          {planPath}
        </Text>
      ) : null}

      {session.note ? (
        <Text
          style={[styles.entryExcerpt, { color: colors.secondaryText }]}
          numberOfLines={2}
        >
          {session.note}
        </Text>
      ) : null}

      <ConnectionChips
        connections={[
          ...(session.items || []).map((item) => ({
            id: item.id,
            title: item.title,
            type: "item",
          })),
          ...(session.thoughts || []).map((thought) => ({
            id: thought.id,
            title: thought.title || thought.content,
            type: "thought",
          })),
        ]}
        colors={colors}
        lineColor={lineColor}
      />
    </View>
  );
};

export const TextRecordRow = ({
  entry,
  fallbackTitle,
  icon,
  colors,
  lineColor,
  navigation,
  meta,
}) => (
  <Bounceable
    scaleTo={0.98}
    onPress={() => navigation?.navigate("BioDetail", { bioItem: { id: entry.id } })}
    style={styles.textRecordRow}
  >
    <Ionicons name={icon} size={18} color={colors.secondaryText} />
    <View style={styles.textRecordContent}>
      <View style={styles.textRecordHeader}>
        <Text style={[styles.entryTitle, { color: colors.primaryText }]} numberOfLines={1}>
          {entry.title || fallbackTitle}
        </Text>
        {meta ? (
          <Text style={[styles.entryMeta, { color: colors.secondaryText }]}>{meta}</Text>
        ) : null}
      </View>
      {getEntryText(entry, null) ? (
        <Text
          style={[styles.entryExcerpt, { color: colors.secondaryText }]}
          numberOfLines={2}
        >
          {getEntryText(entry, "")}
        </Text>
      ) : null}
      <ConnectionChips connections={entry.connections} colors={colors} lineColor={lineColor} />
    </View>
  </Bounceable>
);

export const ItemTouchRow = ({ touch, colors, lineColor }) => {
  const detail = [
    touch.value && touch.unit ? `${touch.value}${touch.unit}` : null,
    touch.actionTitle,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.textRecordRow}>
      <Ionicons name="cube-outline" size={18} color={colors.secondaryText} />
      <View style={styles.textRecordContent}>
        <View style={styles.textRecordHeader}>
          <Text style={[styles.entryTitle, { color: colors.primaryText }]} numberOfLines={1}>
            {touch.itemTitle}
          </Text>
          {detail ? (
            <Text style={[styles.entryMeta, { color: colors.secondaryText }]} numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
        {getEntryText(touch, null) ? (
          <Text
            style={[styles.entryExcerpt, { color: colors.secondaryText }]}
            numberOfLines={2}
          >
            {getEntryText(touch, "")}
          </Text>
        ) : null}
        {touch.actionTitle ? (
          <ConnectionChips
            connections={[{ id: touch.actionId, title: touch.actionTitle, type: "habit" }]}
            colors={colors}
            lineColor={lineColor}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
  },
  summaryItem: {
    flex: 1,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "600",
  },
  summaryLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  quietBox: {
    paddingVertical: 18,
  },
  quietText: {
    fontSize: 13,
  },
  sectionBlock: {
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
  },
  sectionBody: {
    gap: 12,
  },
  sessionRow: {
    gap: 7,
  },
  sessionHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  soulDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  textRecordRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  textRecordContent: {
    flex: 1,
    gap: 5,
  },
  textRecordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  entryTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  entryMeta: {
    fontSize: 11,
  },
  entryExcerpt: {
    fontSize: 12,
    lineHeight: 18,
  },
  durationText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 8,
  },
  connectionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  connectionChip: {
    maxWidth: 150,
    minHeight: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  connectionType: {
    fontSize: 10,
    fontWeight: "600",
  },
  connectionText: {
    flexShrink: 1,
    fontSize: 11,
  },
});
