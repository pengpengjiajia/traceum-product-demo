import React from "react";
import { Animated, View, ScrollView, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import {
  formatActionCount,
  formatProjectCount,
  getSoulDisplayLabel,
} from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { getSoulAttribute } from "@shared/theme/constants";

const SCOPE_ALL = "all";
const SCOPE_OVERDUE = "overdue";

const withAlpha = (color, alpha) => {
  if (/^#[0-9A-Fa-f]{6}$/.test(color)) return `${color}${alpha}`;
  if (/^#[0-9A-Fa-f]{8}$/.test(color)) return `${color.slice(0, 7)}${alpha}`;
  return color;
};

const revealScopedNode = (shouldReveal, scopeRevealStyle, node, key) => {
  if (!shouldReveal || !scopeRevealStyle) {
    return node;
  }

  return (
    <Animated.View key={key} style={scopeRevealStyle}>
      {node}
    </Animated.View>
  );
};

const ProjectRow = ({
  project,
  actions,
  styles,
  color,
  onOpenPlanDetail,
  extraStyle,
  scopeRevealStyle,
  t,
}) => {
  const row = (
    <Bounceable
      onPress={() => onOpenPlanDetail(project, "project")}
      scaleTo={0.98}
      contentStyle={[
        styles.projectRow,
        extraStyle,
        project.isCurrent === false && styles.nonCurrentItem,
      ]}
    >
      <View style={[styles.projectBullet, { backgroundColor: color }]} />
      <View style={styles.projectBody}>
        <View style={styles.projectTitleRow}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {project.title}
          </Text>

          {actions.length > 0 ? (
            <Text style={[styles.projectMeta, { color }]} numberOfLines={1}>
              {formatActionCount(t, actions.length)}
            </Text>
          ) : null}
        </View>

        {actions.length > 0 && (
          <View style={styles.actionPreviewList}>
            {actions.map((action) => {
              const actionRow = (
                <View key={action.id} style={styles.actionPreviewRow}>
                  <View style={[styles.actionDot, { backgroundColor: withAlpha(color, "55") }]} />
                  <Text
                    style={styles.actionText}
                    numberOfLines={1}
                  >
                    {action.title}
                  </Text>
                </View>
              );

              return revealScopedNode(
                project.isCurrent !== false && action.isCurrent === false,
                scopeRevealStyle,
                actionRow,
                action.id,
              );
            })}
          </View>
        )}
      </View>
    </Bounceable>
  );

  return revealScopedNode(project.isCurrent === false, scopeRevealStyle, row);
};

const ActionRow = ({
  action,
  styles,
  color,
  onOpenPlanDetail,
  scopeRevealStyle,
}) => {
  const row = (
    <Bounceable
      onPress={() => onOpenPlanDetail(action, "habit")}
      scaleTo={0.98}
      contentStyle={[
        styles.actionRow,
        action.isCurrent === false && styles.nonCurrentItem,
      ]}
    >
      <View style={[styles.actionDot, { backgroundColor: withAlpha(color, "70") }]} />
      <Text
        style={styles.actionText}
        numberOfLines={1}
      >
        {action.title}
      </Text>
    </Bounceable>
  );

  return revealScopedNode(action.isCurrent === false, scopeRevealStyle, row);
};

const StandaloneActionProject = ({
  group,
  styles,
  onOpenPlanDetail,
  leadingGap = false,
  scopeRevealStyle,
  t,
}) => {
  const row = (
    <View
      style={[
        styles.projectRow,
        styles.standaloneProjectCard,
        leadingGap && styles.standaloneProjectGap,
        group.isCurrent === false && styles.nonCurrentItem,
      ]}
    >
      <View style={[styles.projectBullet, { backgroundColor: group.color }]} />
      <View style={styles.projectBody}>
        <View style={styles.projectTitleRow}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {t("planning.standaloneActions", "独立行动")}
          </Text>

          <Text style={[styles.projectMeta, { color: group.color }]} numberOfLines={1}>
            {formatActionCount(t, group.actions.length)}
          </Text>
        </View>

        <View style={styles.actionPreviewList}>
          {group.actions.map((action) => (
            <ActionRow
              key={action.id}
              action={action}
              styles={styles}
              color={group.color}
              onOpenPlanDetail={onOpenPlanDetail}
              scopeRevealStyle={group.isCurrent === false ? null : scopeRevealStyle}
            />
          ))}
        </View>
      </View>
    </View>
  );

  return revealScopedNode(group.isCurrent === false, scopeRevealStyle, row);
};

export default function PlanPanoramaListView({
  styles,
  ac,
  scope,
  goalGroups,
  standaloneGroup,
  hasAnyPlans,
  onOpenPlanDetail,
  scopeRevealTransition,
}) {
  const { t } = useLanguage();
  const isAllScope = scope === SCOPE_ALL;
  const isOverdueScope = scope === SCOPE_OVERDUE;
  const scopeRevealStyle = React.useMemo(() => {
    if (!scopeRevealTransition) {
      return null;
    }

    return {
      opacity: scopeRevealTransition,
      transform: [
        {
          translateY: scopeRevealTransition.interpolate({
            inputRange: [0, 1],
            outputRange: [-14, 0],
          }),
        },
      ],
    };
  }, [scopeRevealTransition]);
  const emptyTitle = isOverdueScope
    ? t("planning.empty.noOverdueTitle", "没有逾期规划")
    : hasAnyPlans && !isAllScope
      ? t("planning.empty.noExpandedTitle", "当前没有展开的方向")
      : t("planning.empty.noPlansTitle", "方向会自然浮现");
  const emptyHint = isOverdueScope
    ? t("planning.empty.noOverdueHint", "没有超过结束日期的规划")
    : hasAnyPlans && !isAllScope
      ? t("planning.empty.noExpandedHint", "点右上角范围按钮查看全部")
      : t("planning.empty.noPlansHint", "点击右下角 + 创建你的第一个目标");
  const hasVisibleContent = goalGroups.length > 0 || !!standaloneGroup;
  const standaloneMeta = standaloneGroup
    ? [
      standaloneGroup.projects.length > 0
        ? formatProjectCount(t, standaloneGroup.projects.length)
        : null,
      standaloneGroup.actions.length > 0
        ? formatActionCount(t, standaloneGroup.actions.length)
        : null,
    ].filter(Boolean).join(" · ")
    : "";

  return (
    <ScrollView
      style={styles.panoramaScroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {hasVisibleContent ? (
        <>
          {goalGroups.map(({ goal, color, stages, looseChildren, id }) => {
          const looseProjects = looseChildren.filter((child) => child.type === "project");
          const hasTreeContent = stages.length > 0 || looseChildren.length > 0;
          const goalHeaderStyle = [
            styles.goalHeader,
            goal.isCurrent === false && styles.nonCurrentItem,
          ];
          const soul = getSoulAttribute(goal.color_type);
          const soulLabel = getSoulDisplayLabel(goal.color_type, soul.label || "标签", t);
          const goalHeaderContent = (
            <>
              <Text style={styles.goalTitle} numberOfLines={2}>
                {goal.title}
              </Text>
              <View
                style={[
                  styles.goalSoulBadge,
                  {
                    backgroundColor: withAlpha(color, "14"),
                    borderColor: withAlpha(color, "32"),
                  },
                ]}
              >
                <Text style={[styles.goalSoulText, { color }]} numberOfLines={1}>
                  {soulLabel}
                </Text>
              </View>
            </>
          );

          const goalSection = (
            <View key={id} style={styles.goalSection}>
              <Bounceable
                onPress={() => onOpenPlanDetail(goal, "goal")}
                scaleTo={0.98}
                contentStyle={goalHeaderStyle}
              >
                {goalHeaderContent}
              </Bounceable>

              {hasTreeContent ? (
                <View style={styles.goalTree}>
                  {stages.map((stage, stageIndex) => {
                    const hasProjects = stage.projects.length > 0;
                    const stageTitle =
                      stage.title ||
                      t("planning.stageFallback", "阶段 {{index}}", {
                        index: stageIndex + 1,
                      });

                    const stageFrameNode = (
                      <View
                        key={stage.id}
                        style={[
                          styles.stageFrame,
                          !hasProjects && styles.stageFrameEmpty,
                          stageIndex > 0 && styles.stageBlockGap,
                        ]}
                      >
                        <View style={styles.stageHeader}>
                          <Text
                            style={[
                              styles.stageLabel,
                              { color: hasProjects ? ac.text2 : ac.text3 },
                              stage.isCurrent === false && styles.nonCurrentItem,
                            ]}
                            numberOfLines={1}
                          >
                            {stageTitle}
                          </Text>

                          {hasProjects ? (
                            <Text style={styles.stageMeta} numberOfLines={1}>
                              {formatProjectCount(t, stage.projects.length)}
                            </Text>
                          ) : null}
                        </View>

                        {stage.projects.map((project) => (
                          <ProjectRow
                            key={project.id}
                            project={project}
                            actions={project.actions || []}
                            styles={styles}
                            color={color}
                            onOpenPlanDetail={onOpenPlanDetail}
                            t={t}
                            scopeRevealStyle={
                              goal.isCurrent === false || stage.isCurrent === false
                                ? null
                                : scopeRevealStyle
                            }
                          />
                        ))}
                      </View>
                    );

                    return revealScopedNode(
                      stage.isCurrent === false,
                      goal.isCurrent === false ? null : scopeRevealStyle,
                      stageFrameNode,
                      stage.id,
                    );
                  })}

                  {looseProjects.length > 0 && (
                    <View
                      style={[
                        styles.stageFrame,
                        stages.length > 0 && styles.stageBlockGap,
                      ]}
                    >
                      <View style={styles.stageHeader}>
                        <Text style={[styles.stageLabel, { color: ac.text3 }]}>
                          {t("planning.ungroupedStage", "未分阶段")}
                        </Text>

                        <Text style={styles.stageMeta} numberOfLines={1}>
                          {formatProjectCount(t, looseProjects.length)}
                        </Text>
                      </View>

                      {looseProjects.map((child) => (
                        <ProjectRow
                          key={child.item.id}
                          project={child.item}
                          actions={child.item.actions || []}
                          styles={styles}
                          color={color}
                          onOpenPlanDetail={onOpenPlanDetail}
                          t={t}
                          scopeRevealStyle={goal.isCurrent === false ? null : scopeRevealStyle}
                        />
                      ))}
                    </View>
                  )}

                </View>
              ) : null}
            </View>
          );

          return revealScopedNode(
            goal.isCurrent === false,
            scopeRevealStyle,
            goalSection,
            id,
          );
          })}

          {standaloneGroup
            ? revealScopedNode(
              standaloneGroup.isCurrent === false,
              scopeRevealStyle,
              <View style={styles.standaloneSection}>
                <View style={styles.standaloneHeader}>
                  <Text style={[styles.stageLabel, { color: ac.text3 }]} numberOfLines={1}>
                    {t("planning.standaloneProjectsAndActions", "独立项目与行动")}
                  </Text>

                  {standaloneMeta ? (
                    <Text style={styles.stageMeta} numberOfLines={1}>
                      {standaloneMeta}
                    </Text>
                  ) : null}
                </View>

                {standaloneGroup.projects.map((project, index) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    actions={project.actions || []}
                    styles={styles}
                    color={standaloneGroup.color}
                    onOpenPlanDetail={onOpenPlanDetail}
                    t={t}
                    scopeRevealStyle={
                      standaloneGroup.isCurrent === false ? null : scopeRevealStyle
                    }
                    extraStyle={[
                      styles.standaloneProjectCard,
                      index > 0 && styles.standaloneProjectGap,
                    ]}
                  />
                ))}

                {standaloneGroup.actions.length > 0 ? (
                  <StandaloneActionProject
                    group={standaloneGroup}
                    styles={styles}
                    onOpenPlanDetail={onOpenPlanDetail}
                    t={t}
                    leadingGap={standaloneGroup.projects.length > 0}
                    scopeRevealStyle={
                      standaloneGroup.isCurrent === false ? null : scopeRevealStyle
                    }
                  />
                ) : null}
              </View>,
              standaloneGroup.id,
            )
            : null}
        </>
      ) : (
        <EmptyStateBlock
          icon="telescope-outline"
          iconSize={48}
          iconColor={ac.text3}
          title={emptyTitle}
          hint={emptyHint}
          style={styles.emptyState}
          titleStyle={styles.emptyText}
          hintStyle={styles.emptyHint}
        />
      )}

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}
