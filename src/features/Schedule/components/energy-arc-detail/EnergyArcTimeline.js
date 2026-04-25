import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";

import {
  ENTRY_CONFIG,
  RIVER_COLOR,
  formatDayTitle,
  formatDuration,
} from "./energyArcTimelineData";

export default function EnergyArcTimeline({
  timelineDays,
  loading,
  summaryText,
  onOpenEntry,
  styles,
  ac,
}) {
  return (
    <>
      <View style={styles.timelineTitleRow}>
        <View>
          <Text style={styles.sectionTitle}>过去的时间</Text>
          <Text style={styles.sectionSubtitle}>{summaryText}</Text>
        </View>
        {loading ? <ActivityIndicator size="small" color={RIVER_COLOR} /> : null}
      </View>

      {loading && timelineDays.length === 0 ? (
        <View style={styles.timelineLoadingCard}>
          <ActivityIndicator size="small" color={RIVER_COLOR} />
          <Text style={styles.loadingText}>正在收拢过去的时间</Text>
        </View>
      ) : timelineDays.length > 0 ? (
        timelineDays.map((day) => (
          <DaySection
            key={day.date}
            day={day}
            onOpenEntry={onOpenEntry}
            styles={styles}
            ac={ac}
          />
        ))
      ) : (
        <View style={styles.timelineEmptyCard}>
          <EmptyStateBlock
            icon="trail-sign-outline"
            iconSize={26}
            iconColor={RIVER_COLOR}
            title="还没有可回放的时间"
            hint="当行动、想法、日记或此刻被记录下来，时间河流会按日期把它们收拢在这里。"
            style={styles.emptyBlock}
            titleStyle={styles.emptyTitle}
            hintStyle={styles.emptyHint}
          />
        </View>
      )}
    </>
  );
}

function DaySection({ day, onOpenEntry, styles, ac }) {
  const minutesText = day.totalMinutes > 0 ? formatDuration(day.totalMinutes) : null;

  return (
    <View style={styles.daySection}>
      <View style={styles.dayHeader}>
        <View>
          <Text style={styles.dayTitle}>{formatDayTitle(day.date)}</Text>
          <Text style={styles.dayMeta}>
            {day.entries.length} 条流动{minutesText ? ` · ${minutesText}` : ""}
          </Text>
        </View>
      </View>

      <View style={styles.entryList}>
        {day.entries.map((entry, index) => (
          <TimelineEntry
            key={entry.key}
            entry={entry}
            isLast={index === day.entries.length - 1}
            onOpenEntry={onOpenEntry}
            styles={styles}
            ac={ac}
          />
        ))}
      </View>
    </View>
  );
}

function TimelineEntry({ entry, isLast, onOpenEntry, styles, ac }) {
  const config = ENTRY_CONFIG[entry.type] || ENTRY_CONFIG.thought;
  const isAction = entry.type === "action";
  const accent = entry.color || config.color;
  const content = (
    <View style={styles.entryRow}>
      <View style={styles.entryRail}>
        <View style={[styles.entryDot, { backgroundColor: accent }]} />
        {!isLast ? <View style={styles.entryLine} /> : null}
      </View>

      <View style={styles.entryBody}>
        <View style={styles.entryTopLine}>
          <Text style={styles.entryTime}>{entry.time || "全天"}</Text>
          <View style={styles.entryTypePill}>
            <Ionicons name={config.icon} size={11} color={accent} />
            <Text style={[styles.entryTypeText, { color: accent }]}>
              {config.label}
            </Text>
          </View>
        </View>

        <Text style={styles.entryTitle} numberOfLines={2}>
          {entry.title}
        </Text>

        {entry.subtitle ? (
          <Text style={styles.entrySubtitle} numberOfLines={2}>
            {entry.subtitle}
          </Text>
        ) : null}
      </View>

      {!isAction ? (
        <Ionicons name="chevron-forward" size={16} color={ac.text3} />
      ) : null}
    </View>
  );

  if (isAction) {
    return <View style={styles.entryWrap}>{content}</View>;
  }

  return (
    <Bounceable
      style={styles.entryWrap}
      scaleTo={0.98}
      haptic
      onPress={() => onOpenEntry(entry)}
    >
      {content}
    </Bounceable>
  );
}
