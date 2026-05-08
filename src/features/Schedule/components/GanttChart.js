/**
 * GanttChart — 规划全景甘特视角
 *
 * 设计目标：
 *   1. Goal / Project 两层都能一眼看懂，不再只剩“空盒子”
 *   2. Stage 不独立成行，但必须在项目层可见
 *   3. 甘特保持一套稳定默认密度，不再把布局复杂度暴露给用户
 */

import React, { useMemo, useRef } from "react";
import { View, Text, ScrollView, StyleSheet, Dimensions } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { LANGUAGE_MODES } from "@shared/i18n/translations";
import { formatActionCount, formatProjectCount } from "@shared/i18n/domainLabels";
import {
  MONTHS,
  GANTT_LAYOUT,
  buildBlocks,
  diffDays,
  getBarMetrics,
} from "./panorama/ganttChart.helpers";
import { makeGanttStyles } from "./panorama/GanttChart.styles";

const SCREEN_W = Dimensions.get("window").width;

const GanttChart = ({
  goalGroups,
  onOpenPlanDetail,
  getActiveActions,
}) => {
  const ac = useAdaptiveColors("schedule");
  const { language, t } = useLanguage();
  const config = GANTT_LAYOUT;
  const g = useMemo(() => makeGanttStyles(ac), [ac]);
  const timelineRef = useRef(null);

  const today = useMemo(() => {
    const current = new Date();
    return new Date(current.getFullYear(), current.getMonth(), current.getDate());
  }, []);

  const blocks = useMemo(
    () => buildBlocks(goalGroups, getActiveActions, config, t),
    [config, getActiveActions, goalGroups, t],
  );

  const rangeStart = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() - config.beforeMonths, 1),
    [config.beforeMonths, today],
  );
  const rangeEnd = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + config.afterMonths + 1, 0),
    [config.afterMonths, today],
  );

  const totalDays = diffDays(rangeStart, rangeEnd) + 1;
  const timelineWidth = totalDays * config.dayWidth;
  const todayX = diffDays(rangeStart, today) * config.dayWidth;
  const totalHeight = blocks.reduce((sum, block) => sum + block.height, 0);

  const months = useMemo(() => {
    const result = [];
    let current = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);

    while (current <= rangeEnd) {
      const monthStartX = diffDays(rangeStart, current) * config.dayWidth;
      const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0);
      const monthWidth = (diffDays(current, monthEnd) + 1) * config.dayWidth;
      const monthLabel =
        language === LANGUAGE_MODES.EN
          ? new Intl.DateTimeFormat("en-US", { month: "short" }).format(current)
          : MONTHS[current.getMonth()];

      result.push({
        key: `${current.getFullYear()}-${current.getMonth()}`,
        x: monthStartX,
        width: monthWidth,
        label:
          language === LANGUAGE_MODES.EN
            ? `${String(current.getFullYear()).slice(2)} ${monthLabel}`
            : `${String(current.getFullYear()).slice(2)}.${monthLabel}`,
        isCurrent:
          current.getMonth() === today.getMonth() &&
          current.getFullYear() === today.getFullYear(),
      });

      current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    }

    return result;
  }, [config.dayWidth, language, rangeEnd, rangeStart, today]);

  const handleLayout = () => {
    const offsetX = Math.max(0, todayX - (SCREEN_W - config.labelWidth) / 2);
    timelineRef.current?.scrollTo({ x: offsetX, animated: false });
  };

  if (blocks.length === 0) {
    return (
      <EmptyStateBlock
        title={t("planning.detail.noGoalData", "暂无目标数据")}
        style={g.empty}
        titleStyle={[g.emptyText, { marginTop: 0, fontWeight: "400" }]}
      />
    );
  }

  return (
    <ScrollView style={g.outer} showsVerticalScrollIndicator={false}>
      <View style={g.body}>
        <View style={[g.labelCol, { width: config.labelWidth }]}>
          <View style={[g.labelMonthSpacer, { height: config.headerHeight }]} />

          {blocks.map((block) => (
            <Bounceable
              key={block.key}
              onPress={() => onOpenPlanDetail?.(block.plan, block.planType)}
              scaleTo={0.985}
              contentStyle={[
                g.labelRow,
                { height: block.height },
                block.type === "goal" ? g.labelGoalRow : g.labelProjectRow,
              ]}
            >
              {block.type === "goal" ? (
                <>
                  <View style={[g.goalDot, { backgroundColor: block.color }]} />
                  <View style={g.labelCopy}>
                    <Text style={g.goalLabelTitle} numberOfLines={2}>
                      {block.label}
                    </Text>
                    <Text style={g.goalLabelMeta} numberOfLines={1}>
                      {formatProjectCount(t, block.projectCount)} · {formatActionCount(t, block.actionCount)}
                    </Text>
                  </View>
                </>
              ) : (
                <View style={g.projectLabelCopy}>
                  <Text style={g.projectStageLabel} numberOfLines={1}>
                    {block.stageTitle}
                  </Text>
                  <Text style={g.projectLabelTitle} numberOfLines={2}>
                    {block.label}
                  </Text>
                  <Text style={g.projectLabelMeta} numberOfLines={1}>
                    {block.actionCount > 0
                      ? formatActionCount(t, block.actionCount)
                      : t("planning.noActionsYet", "还没有拆成行动")}
                  </Text>
                </View>
              )}
            </Bounceable>
          ))}
        </View>

        <ScrollView
          ref={timelineRef}
          horizontal
          bounces={false}
          showsHorizontalScrollIndicator={false}
          style={g.timeline}
          onLayout={handleLayout}
        >
          <View style={{ width: timelineWidth }}>
            <View style={[g.monthRow, { height: config.headerHeight }]}>
              {months.map((month) => (
                <View
                  key={month.key}
                  style={[g.monthCell, { left: month.x, width: month.width }]}
                >
                  <View style={[g.monthDivider, month.isCurrent && g.monthDividerCurrent]} />
                  <Text style={[g.monthText, month.isCurrent && g.monthTextCurrent]}>
                    {month.label}
                  </Text>
                </View>
              ))}
            </View>

            {months.map((month) => (
              <View
                key={`${month.key}-grid`}
                style={[
                  g.monthGrid,
                  {
                    left: month.x,
                    top: config.headerHeight,
                    height: totalHeight,
                  },
                ]}
              />
            ))}

            {blocks.map((block) => {
              const { x, width } = getBarMetrics(block, rangeStart, today, config);
              const goalAccentWidth = Math.min(
                Math.max(config.dayWidth * 6, 24),
                width,
              );

              if (block.type === "goal") {
                return (
                  <View key={block.key} style={[g.goalRow, { height: config.goalHeight }]}>
                    <View
                      style={[
                        g.goalTrack,
                        {
                          left: x,
                          width,
                          height: config.goalLineHeight,
                          top: (config.goalHeight - config.goalLineHeight) / 2,
                        },
                      ]}
                    />
                    <View
                      style={[
                        g.goalAccentGlow,
                        {
                          left: x,
                          width: goalAccentWidth,
                          backgroundColor: block.color,
                          height: config.goalLineHeight + 6,
                          top: (config.goalHeight - (config.goalLineHeight + 6)) / 2,
                        },
                      ]}
                    />
                    <View
                      style={[
                        g.goalAccent,
                        {
                          left: x,
                          width: goalAccentWidth,
                          backgroundColor: block.color,
                          height: config.goalLineHeight,
                          top: (config.goalHeight - config.goalLineHeight) / 2,
                        },
                      ]}
                    />
                  </View>
                );
              }

              const contentHeight = block.height - config.projectPadV * 2;

              return (
                <View key={block.key} style={[g.projectRow, { height: block.height }]}>
                  <Bounceable
                    onPress={() => onOpenPlanDetail?.(block.plan, block.planType)}
                    scaleTo={0.99}
                    contentStyle={[
                      g.projectBox,
                      {
                        left: x,
                        width,
                        height: contentHeight,
                        top: config.projectPadV,
                      },
                    ]}
                  >
                    <View
                      style={[
                        g.projectTitleBar,
                        {
                          height: config.projectTitleHeight,
                        },
                      ]}
                    >
                      <View style={[g.projectAccent, { backgroundColor: block.color }]} />
                      <View style={g.projectTitleCopy}>
                        <Text style={g.projectStageText} numberOfLines={1}>
                          {block.stageTitle}
                        </Text>
                        <Text style={g.projectTitleText} numberOfLines={1}>
                          {block.label}
                        </Text>
                      </View>
                      <Text style={g.projectCountText}>
                        {block.actionCount > 0 ? block.actionCount : "·"}
                      </Text>
                    </View>

                    {block.previewRows.map((row, index) => (
                      <View
                        key={row.key}
                        style={[
                          g.previewRow,
                          {
                            height: config.actionRowHeight,
                            borderTopWidth: index === 0 ? StyleSheet.hairlineWidth : 0,
                            borderTopColor: ac.cardBorder,
                          },
                        ]}
                      >
                        {row.kind === "action" ? (
                          <>
                            <View
                              style={[g.previewDot, { backgroundColor: `${block.color}7A` }]}
                            />
                            <Text style={g.previewText} numberOfLines={1}>
                              {row.title}
                            </Text>
                          </>
                        ) : row.kind === "more" ? (
                          <Text style={g.previewMoreText} numberOfLines={1}>
                            {row.title}
                          </Text>
                        ) : (
                          <Text style={g.previewEmptyText} numberOfLines={1}>
                            {row.title}
                          </Text>
                        )}
                      </View>
                    ))}
                  </Bounceable>
                </View>
              );
            })}

            <View
              style={[
                g.todayLine,
                {
                  left: todayX,
                  height: config.headerHeight + totalHeight,
                },
              ]}
            />
            <View
              style={[
                g.todayMarker,
                {
                  left: todayX - 3,
                  top: config.headerHeight - 10,
                },
              ]}
            />
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
};

export default React.memo(GanttChart);
