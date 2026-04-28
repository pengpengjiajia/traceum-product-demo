import React from "react";
import { View, ScrollView, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";

const MAX_ACTION_PREVIEW = 2;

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
}) => {
  const visibleActions = actions.slice(0, MAX_ACTION_PREVIEW);
  const hiddenActionCount = Math.max(actions.length - visibleActions.length, 0);

  return (
    <Bounceable
      onPress={() => onOpenPlanDetail(project, "project")}
      scaleTo={0.98}
      contentStyle={styles.projectRow}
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
    contentStyle={styles.actionRow}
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

export default function PlanPanoramaListView({
  styles,
  ac,
  goalGroups,
  onOpenPlanDetail,
  getActiveActions,
  isCheckedToday,
}) {
  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {goalGroups.length > 0 ? (
        goalGroups.map(({ goal, color, stages, looseChildren, id }) => {
          const looseProjects = looseChildren.filter((child) => child.type === "project");
          const looseActions = looseChildren.filter((child) => child.type === "action");
          const hasTreeContent = stages.length > 0 || looseChildren.length > 0;

          return (
            <View key={id} style={styles.goalSection}>
              <Bounceable
                onPress={() => onOpenPlanDetail(goal, "goal")}
                scaleTo={0.98}
                contentStyle={styles.goalHeader}
              >
                <View style={[styles.goalDot, { backgroundColor: color }]} />
                <Text style={styles.goalTitle} numberOfLines={2}>
                  {goal.title}
                </Text>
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
                            style={[styles.stageLabel, { color: ac.text3 }]}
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
                          { borderColor: withAlpha(color, "26") },
                        ]}
                      >
                        <View style={styles.stageHeader}>
                          <Text
                            style={[styles.stageLabel, { color }]}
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
                            actions={getActiveActions(project.id)}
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
                          actions={getActiveActions(child.item.id)}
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
        })
      ) : (
        <EmptyStateBlock
          icon="telescope-outline"
          iconSize={48}
          iconColor={ac.text3}
          title="方向会自然浮现"
          hint="点击右上角 + 创建你的第一个目标"
          style={styles.emptyState}
          titleStyle={styles.emptyText}
          hintStyle={styles.emptyHint}
        />
      )}

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}
