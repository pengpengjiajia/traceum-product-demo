import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";

/**
 * HabitLogsSection
 * 行动记录折叠卡片，按习惯分组展示关联的 habit_log 明细。
 */
export default function HabitLogsSection({
  habitDetails,
  showActionLogs,
  setShowActionLogs,
  expandedHabit,
  setExpandedHabit,
}) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const colors = theme.colors;

  if (!habitDetails || habitDetails.length === 0) return null;

  const panelBackground = theme.dark ? colors.card : "#F8F9FA";
  const rowBackground = colors.card;
  const activeBorder = theme.dark ? "rgba(255,255,255,0.18)" : "rgba(76,175,80,0.25)";
  const subtleBorder = colors.line || "rgba(0,0,0,0.04)";
  const strongDot = theme.dark ? colors.primaryText : "#3C3C43";
  const valueChipBg = theme.dark ? "rgba(255,255,255,0.08)" : "rgba(60,60,67,0.08)";
  const emptyCheckColor = theme.dark ? colors.secondaryText : "#CCC";
  const quietText = colors.secondaryText;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: panelBackground,
          borderColor: subtleBorder,
        },
      ]}
    >
      <Bounceable
        onPress={() => setShowActionLogs(!showActionLogs)}
        style={styles.headerRow}
      >
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.primaryText }]}>
            {t("warehouse.detail.actionLogs", "行动记录")}
          </Text>
          <Text style={[styles.headerMeta, { color: quietText }]}>
            {t("warehouse.detail.linkedActionsCount", "{{count}} 个关联行动", {
              count: habitDetails.length,
            })}
            {habitDetails.reduce((acc, habit) => {
              const suffix = habit.totalValue > 0 ? ` · ${habit.totalValue}${habit.unit}` : "";
              return acc + suffix;
            }, "")}
          </Text>
        </View>

        <Ionicons
          name={showActionLogs ? "chevron-up" : "chevron-down"}
          size={18}
          color={quietText}
        />
      </Bounceable>

      {showActionLogs && (
        <View style={styles.expandedWrap}>
          {habitDetails.map((habit) => {
            const isExpanded = expandedHabit === habit.habitId;

            return (
              <View key={habit.habitId} style={styles.groupWrap}>
                <Bounceable
                  onPress={() => setExpandedHabit(isExpanded ? null : habit.habitId)}
                  style={[
                    styles.summaryCard,
                    {
                      backgroundColor: rowBackground,
                      borderColor: isExpanded ? activeBorder : subtleBorder,
                    },
                  ]}
                >
                  <View style={[styles.summaryDot, { backgroundColor: strongDot }]} />

                  <View style={styles.summaryTextWrap}>
                    <Text style={[styles.summaryTitle, { color: colors.primaryText }]}>
                      {habit.habitTitle}
                    </Text>
                    <Text style={[styles.summaryMeta, { color: quietText }]}>
                      {t("warehouse.detail.totalCount", "共 {{count}} 次", {
                        count: habit.totalCount,
                      })}
                      {habit.totalValue > 0
                        ? ` · ${t("warehouse.detail.totalAccumulated", "累计 {{value}} {{unit}}", {
                            value: habit.totalValue,
                            unit: habit.unit,
                          })}`
                        : ""}
                    </Text>
                  </View>

                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-forward"}
                    size={16}
                    color={quietText}
                  />
                </Bounceable>

                {isExpanded && habit.logs.length > 0 && (
                  <View style={[styles.logsWrap, { borderLeftColor: colors.line }]}>
                    {habit.logs.slice(0, 30).map((log, idx) => (
                      <View
                        key={`${log.date}-${idx}`}
                        style={[
                          styles.logRow,
                          {
                            borderBottomWidth:
                              idx < Math.min(habit.logs.length, 30) - 1
                                ? StyleSheet.hairlineWidth
                                : 0,
                            borderBottomColor: colors.inputBg || colors.line,
                          },
                        ]}
                      >
                        <View
                          style={[styles.logBullet, { backgroundColor: strongDot }]}
                        />
                        <Text style={[styles.logDate, { color: quietText }]}>{log.date}</Text>

                        {log.value ? (
                          <View
                            style={[
                              styles.valueChip,
                              { backgroundColor: valueChipBg },
                            ]}
                          >
                            <Text
                              style={[styles.valueChipText, { color: colors.primaryText }]}
                            >
                              {log.value} {log.unit}
                            </Text>
                          </View>
                        ) : (
                          <Text style={[styles.valueChipText, { color: emptyCheckColor }]}>
                            ✓
                          </Text>
                        )}
                      </View>
                    ))}

                    {habit.logs.length > 30 && (
                      <Text style={[styles.overflowHint, { color: quietText }]}>
                        {t("warehouse.detail.recentLogsOnly", "仅显示最近 30 条记录")}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    marginBottom: 14,
    overflow: "hidden",
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  headerMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  expandedWrap: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  groupWrap: {
    marginBottom: 8,
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  summaryTextWrap: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  summaryMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  logsWrap: {
    marginTop: 4,
    marginLeft: 18,
    borderLeftWidth: 1.5,
    paddingLeft: 12,
  },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  logBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: -15.5,
    marginRight: 10,
  },
  logDate: {
    fontSize: 13,
    width: 80,
  },
  valueChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  valueChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  overflowHint: {
    fontSize: 11,
    paddingVertical: 6,
    textAlign: "center",
  },
});
