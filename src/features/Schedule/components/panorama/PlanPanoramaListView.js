import React from "react";
import { View, ScrollView, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";

const MAX_ACTION_PREVIEW = 2;

const ProjectRow = ({
  project,
  actions,
  isCheckedToday,
  styles,
  color,
  onOpenPlanDetail,
}) => (
  <Bounceable
    onPress={() => onOpenPlanDetail(project, "project")}
    scaleTo={0.98}
    contentStyle={styles.projectRow}
  >
    <View style={[styles.projectBullet, { backgroundColor: color }]} />
    <View style={styles.projectBody}>
      <Text style={styles.projectTitle} numberOfLines={1}>
        {project.title}
      </Text>

      {actions.length > 0 && (
        <View style={styles.actionPreviewList}>
          {actions.slice(0, MAX_ACTION_PREVIEW).map((action) => (
            <View key={action.id} style={styles.actionPreviewRow}>
              <View style={[styles.actionDot, { backgroundColor: color + "55" }]} />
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
        </View>
      )}
    </View>
  </Bounceable>
);

const ActionRow = ({ action, isCheckedToday, styles, color, onOpenPlanDetail }) => (
  <Bounceable
    onPress={() => onOpenPlanDetail(action, "habit")}
    scaleTo={0.98}
    contentStyle={styles.actionRow}
  >
    <View style={[styles.actionDot, { backgroundColor: color + "70" }]} />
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

          return (
            <View key={id} style={styles.goalSection}>
              <View style={[styles.goalAccentRail, { backgroundColor: color }]} />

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

              <View style={styles.goalTree}>
                {stages.map((stage, stageIndex) => {
                  const hasProjects = stage.projects.length > 0;

                  return (
                    <View key={stage.id} style={stageIndex > 0 && styles.stageBlockGap}>
                      <Text style={[styles.stageLabel, { color: hasProjects ? color : ac.text3 }]}>
                        {stage.title || `阶段 ${stageIndex + 1}`}
                      </Text>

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
                  <View style={stages.length > 0 && styles.stageBlockGap}>
                    {stages.length > 0 && (
                      <Text style={[styles.stageLabel, { color: ac.text3 }]}>
                        未分阶段
                      </Text>
                    )}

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
                    style={
                      (stages.length > 0 || looseProjects.length > 0)
                        && styles.stageBlockGap
                    }
                  >
                    {(stages.length > 0 || looseProjects.length > 0) && (
                      <Text style={[styles.stageLabel, { color: ac.text3 }]}>
                        直接行动
                      </Text>
                    )}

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
