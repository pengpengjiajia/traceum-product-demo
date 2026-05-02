import React from "react";
import { View, ScrollView, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";

const MAX_ACTION_PREVIEW = 2;
const SCOPE_ALL = "all";

const withAlpha = (color, alpha) => {
  if (/^#[0-9A-Fa-f]{6}$/.test(color)) return `${color}${alpha}`;
  if (/^#[0-9A-Fa-f]{8}$/.test(color)) return `${color.slice(0, 7)}${alpha}`;
  return color;
};

const ProjectRow = ({
  project,
  actions,
  isCheckedToday,
  styles,
  color,
  onOpenPlanDetail,
  extraStyle,
}) => {
  const visibleActions = actions.slice(0, MAX_ACTION_PREVIEW);
  const hiddenActionCount = Math.max(actions.length - visibleActions.length, 0);

  return (
    <Bounceable
      onPress={() => onOpenPlanDetail(project, "project")}
      scaleTo={0.98}
      contentStyle={[
        styles.projectRow,
        extraStyle,
        {
          backgroundColor: withAlpha(color, "06"),
          borderColor: withAlpha(color, "12"),
        },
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
              {actions.length} 个行动
            </Text>
          ) : null}
        </View>

        {actions.length > 0 && (
          <View style={styles.actionPreviewList}>
            {visibleActions.map((action) => (
              <View key={action.id} style={styles.actionPreviewRow}>
                <View style={[styles.actionDot, { backgroundColor: withAlpha(color, "55") }]} />
                <Text
                  style={[
                    styles.actionText,
                    isCheckedToday(action.id) && styles.actionDone,
                  ]}
                  numberOfLines={1}
                >
                  {action.title}
                </Text>
              </View>
            ))}

            {hiddenActionCount > 0 ? (
              <Text style={styles.actionMoreText} numberOfLines={1}>
                还有 {hiddenActionCount} 个行动
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </Bounceable>
  );
};

const ActionRow = ({ action, isCheckedToday, styles, color, onOpenPlanDetail }) => (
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
      style={[
        styles.actionText,
        isCheckedToday(action.id) && styles.actionDone,
      ]}
      numberOfLines={1}
    >
      {action.title}
    </Text>
  </Bounceable>
);

const StandaloneActionProject = ({
  group,
  isCheckedToday,
  styles,
  onOpenPlanDetail,
  leadingGap = false,
}) => (
  <View
    style={[
      styles.projectRow,
      styles.standaloneProjectCard,
      leadingGap && styles.standaloneProjectGap,
      {
        backgroundColor: withAlpha(group.color, "06"),
        borderColor: withAlpha(group.color, "12"),
      },
      group.isCurrent === false && styles.nonCurrentItem,
    ]}
  >
    <View style={[styles.projectBullet, { backgroundColor: group.color }]} />
    <View style={styles.projectBody}>
      <View style={styles.projectTitleRow}>
        <Text style={styles.projectTitle} numberOfLines={1}>
          独立行动
        </Text>

        <Text style={[styles.projectMeta, { color: group.color }]} numberOfLines={1}>
          {group.actions.length} 个行动
        </Text>
      </View>

      <View style={styles.actionPreviewList}>
        {group.actions.map((action) => (
          <ActionRow
            key={action.id}
            action={action}
            isCheckedToday={isCheckedToday}
            styles={styles}
            color={group.color}
            onOpenPlanDetail={onOpenPlanDetail}
          />
        ))}
      </View>
    </View>
  </View>
);

export default function PlanPanoramaListView({
  styles,
  ac,
  scope,
  goalGroups,
  standaloneGroup,
  hasAnyPlans,
  onOpenPlanDetail,
  isCheckedToday,
}) {
  const isAllScope = scope === SCOPE_ALL;
  const emptyTitle = hasAnyPlans && !isAllScope ? "当前没有展开的方向" : "方向会自然浮现";
  const emptyHint = hasAnyPlans && !isAllScope
    ? "点右上角范围按钮查看全部"
    : "点击右下角 + 创建你的第一个目标";
  const hasVisibleContent = goalGroups.length > 0 || !!standaloneGroup;
  const standaloneMeta = standaloneGroup
    ? [
      standaloneGroup.projects.length > 0
        ? `${standaloneGroup.projects.length} 个项目`
        : null,
      standaloneGroup.actions.length > 0
        ? `${standaloneGroup.actions.length} 个行动`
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
          const looseActions = looseChildren.filter((child) => child.type === "action");
          const hasTreeContent = stages.length > 0 || looseChildren.length > 0;
          const goalHeaderStyle = [
            styles.goalHeader,
            goal.isCurrent === false && styles.nonCurrentItem,
          ];
          const goalHeaderContent = (
            <>
              <View style={[styles.goalDot, { backgroundColor: color }]} />
              <Text style={styles.goalTitle} numberOfLines={2}>
                {goal.title}
              </Text>
            </>
          );

          return (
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
                    const stageTitle = stage.title || `阶段 ${stageIndex + 1}`;

                    if (!hasProjects) {
                      return (
                        <View
                          key={stage.id}
                          style={[
                            styles.stageLabelOnly,
                            stageIndex > 0 && styles.stageBlockGap,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stageLabel,
                              { color: ac.text3 },
                              stage.isCurrent === false && styles.nonCurrentItem,
                            ]}
                            numberOfLines={1}
                          >
                            {stageTitle}
                          </Text>
                        </View>
                      );
                    }

                    return (
                      <View
                        key={stage.id}
                        style={[
                          styles.stageFrame,
                          stageIndex > 0 && styles.stageBlockGap,
                          {
                            backgroundColor: withAlpha(color, "05"),
                            borderColor: withAlpha(color, "20"),
                          },
                        ]}
                      >
                        <View style={styles.stageHeader}>
                          <Text
                            style={[
                              styles.stageLabel,
                              { color },
                              stage.isCurrent === false && styles.nonCurrentItem,
                            ]}
                            numberOfLines={1}
                          >
                            {stageTitle}
                          </Text>

                          <Text style={styles.stageMeta} numberOfLines={1}>
                            {stage.projects.length} 个项目
                          </Text>
                        </View>

                        {stage.projects.map((project) => (
                          <ProjectRow
                            key={project.id}
                            project={project}
                            actions={project.actions || []}
                            isCheckedToday={isCheckedToday}
                            styles={styles}
                            color={color}
                            onOpenPlanDetail={onOpenPlanDetail}
                          />
                        ))}
                      </View>
                    );
                  })}

                  {looseProjects.length > 0 && (
                    <View
                      style={[
                        styles.stageFrame,
                        stages.length > 0 && styles.stageBlockGap,
                        {
                          backgroundColor: withAlpha(color, "04"),
                          borderColor: withAlpha(color, "16"),
                        },
                      ]}
                    >
                      <View style={styles.stageHeader}>
                        <Text style={[styles.stageLabel, { color: ac.text3 }]}>
                          未分阶段
                        </Text>

                        <Text style={styles.stageMeta} numberOfLines={1}>
                          {looseProjects.length} 个项目
                        </Text>
                      </View>

                      {looseProjects.map((child) => (
                        <ProjectRow
                          key={child.item.id}
                          project={child.item}
                          actions={child.item.actions || []}
                          isCheckedToday={isCheckedToday}
                          styles={styles}
                          color={color}
                          onOpenPlanDetail={onOpenPlanDetail}
                        />
                      ))}
                    </View>
                  )}

                  {looseActions.length > 0 && (
                    <View
                      style={[
                        styles.stageFrame,
                        (stages.length > 0 || looseProjects.length > 0)
                          && styles.stageBlockGap,
                        {
                          backgroundColor: withAlpha(color, "04"),
                          borderColor: withAlpha(color, "16"),
                        },
                      ]}
                    >
                      <View style={styles.stageHeader}>
                        <Text style={[styles.stageLabel, { color: ac.text3 }]}>
                          直接行动
                        </Text>

                        <Text style={styles.stageMeta} numberOfLines={1}>
                          {looseActions.length} 个行动
                        </Text>
                      </View>

                      {looseActions.map((child) => (
                        <ActionRow
                          key={child.item.id}
                          action={child.item}
                          isCheckedToday={isCheckedToday}
                          styles={styles}
                          color={color}
                          onOpenPlanDetail={onOpenPlanDetail}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          );
          })}

          {standaloneGroup ? (
            <View style={styles.standaloneSection}>
              <View style={styles.standaloneHeader}>
                <Text style={[styles.stageLabel, { color: ac.text3 }]} numberOfLines={1}>
                  独立项目与行动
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
                  isCheckedToday={isCheckedToday}
                  styles={styles}
                  color={standaloneGroup.color}
                  onOpenPlanDetail={onOpenPlanDetail}
                  extraStyle={[
                    styles.standaloneProjectCard,
                    index > 0 && styles.standaloneProjectGap,
                  ]}
                />
              ))}

              {standaloneGroup.actions.length > 0 ? (
                <StandaloneActionProject
                  group={standaloneGroup}
                  isCheckedToday={isCheckedToday}
                  styles={styles}
                  onOpenPlanDetail={onOpenPlanDetail}
                  leadingGap={standaloneGroup.projects.length > 0}
                />
              ) : null}
            </View>
          ) : null}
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
