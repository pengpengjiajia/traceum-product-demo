import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";

const SELECTABLE_TYPES = {
  project: new Set(["vision"]),
  action: new Set(["project"]),
  link_action: new Set(["action"]),
};

const RowContainer = ({ selectable, onPress, children }) => {
  if (!selectable) {
    return children;
  }
  return <Bounceable onPress={onPress}>{children}</Bounceable>;
};

const ProjectNode = ({ project, selectedId, styles, colors, targetType, onSelect }) => {
  const isSelectable = SELECTABLE_TYPES[targetType]?.has("project");
  const isSelected = selectedId === project.id;

  return (
    <View key={project.id}>
      <RowContainer
        selectable={isSelectable}
        onPress={() => onSelect(project, "project")}
      >
        <View style={[styles.itemRow, styles.projectRow]}>
          <View style={styles.connector} />
          <View
            style={[
              styles.iconBox,
              styles.projectIconBox,
            ]}
          >
            <Ionicons name="rocket" size={14} color="#FFF" />
          </View>
          <Text style={styles.projectTitle}>{project.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={18} color={colors.accent} />
          ) : null}
        </View>
      </RowContainer>

      {targetType === "link_action"
        ? project.actions.map((action) => {
            const isActionSelected = selectedId === action.id;
            return (
              <Bounceable
                key={action.id}
                style={[
                  styles.itemRow,
                  { paddingLeft: 40, paddingVertical: 10 },
                ]}
                onPress={() => onSelect(action, "action")}
              >
                <View style={[styles.connector, { left: 47 }]} />
                <View
                  style={[
                    styles.iconBox,
                    styles.softIconBox,
                  ]}
                >
                  <Ionicons name="bicycle" size={12} color={colors.accent} />
                </View>
                <Text style={styles.actionTitle}>{action.title}</Text>
                {isActionSelected ? (
                  <Ionicons name="checkmark" size={16} color={colors.accent} />
                ) : null}
              </Bounceable>
            );
          })
        : null}
    </View>
  );
};

const StageNode = ({ stageGroup, selectedId, styles, colors, targetType, onSelect }) => {
  const { stage, projects } = stageGroup;
  const isSelectable = SELECTABLE_TYPES[targetType]?.has("stage");
  const isSelected = selectedId === stage.id;
  const shouldHideEmptyStage = projects.length === 0 && targetType === "action";

  if (shouldHideEmptyStage) {
    return null;
  }

  return (
    <View key={stage.id} style={{ paddingLeft: 10 }}>
      <RowContainer
        selectable={isSelectable}
        onPress={() => onSelect(stage, "stage")}
      >
        <View
          style={[
            styles.itemRow,
            {
              paddingVertical: 6,
              opacity: targetType === "project" ? 1 : 0.7,
            },
          ]}
        >
          <View style={styles.connector} />
          <View
            style={[
              styles.iconBox,
              styles.stageIconBox,
            ]}
          >
            <Ionicons name="flag" size={12} color="#FFF" />
          </View>
          <Text style={styles.stageTitle}>{stage.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={18} color={colors.accent} />
          ) : null}
        </View>
      </RowContainer>

      {targetType === "action" || targetType === "link_action"
        ? projects.map((project) => (
            <ProjectNode
              key={project.id}
              project={project}
              selectedId={selectedId}
              styles={styles}
              colors={colors}
              targetType={targetType}
              onSelect={onSelect}
            />
          ))
        : null}
    </View>
  );
};

const VisionNode = ({ group, selectedId, styles, colors, targetType, onSelect }) => {
  const { vision, stages, directProjects } = group;
  const isSelectable = SELECTABLE_TYPES[targetType]?.has("vision");
  const isSelected = selectedId === vision.id;

  return (
    <View key={vision.id} style={styles.visionGroup}>
      <RowContainer
        selectable={isSelectable}
        onPress={() => onSelect(vision, "vision")}
      >
        <View
          style={[
            styles.itemRow,
            styles.visionRow,
            { opacity: targetType === "project" ? 1 : 0.6 },
          ]}
        >
          <View style={[styles.iconBox, styles.goalIconBox]}>
            <Ionicons name="star" size={16} color={colors.iconMuted} />
          </View>
          <Text style={styles.visionTitle}>{vision.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={20} color={colors.accent} />
          ) : null}
        </View>
      </RowContainer>

      {stages.map((stageGroup) => (
        <StageNode
          key={stageGroup.stage.id}
          stageGroup={stageGroup}
          selectedId={selectedId}
          styles={styles}
          colors={colors}
          targetType={targetType}
          onSelect={onSelect}
        />
      ))}

      {targetType === "action" || targetType === "link_action"
        ? directProjects.map((project) => (
            <ProjectNode
              key={project.id}
              project={project}
              selectedId={selectedId}
              styles={styles}
              colors={colors}
              targetType={targetType}
              onSelect={onSelect}
            />
          ))
        : null}
    </View>
  );
};

const buildActionProjectSections = ({ visionGroups, orphanProjects }) => {
  const sections = [];

  if (orphanProjects.length > 0) {
    sections.push({
      id: "orphan-projects",
      title: "独立项目",
      projects: orphanProjects,
    });
  }

  visionGroups.forEach((group) => {
    const { vision, stages, directProjects } = group;

    if (directProjects.length > 0) {
      sections.push({
        id: `vision-${vision.id}`,
        title: vision.title,
        projects: directProjects,
      });
    }

    stages.forEach(({ stage, projects }) => {
      if (projects.length === 0) return;
      sections.push({
        id: `stage-${stage.id}`,
        title: `${vision.title} / ${stage.title}`,
        projects,
      });
    });
  });

  return sections;
};

const ActionProjectOnlyMode = ({
  visionGroups,
  orphanProjects,
  selectedId,
  styles,
  colors,
  onSelect,
}) => {
  const sections = buildActionProjectSections({ visionGroups, orphanProjects });

  return (
    <>
      {sections.map((section) => (
        <View key={section.id} style={styles.visionGroup}>
          <Text style={styles.sectionHeader}>{section.title}</Text>
          {section.projects.map((project) => (
            <ProjectNode
              key={project.id}
              project={project}
              selectedId={selectedId}
              styles={styles}
              colors={colors}
              targetType="action"
              onSelect={onSelect}
            />
          ))}
        </View>
      ))}
    </>
  );
};

const ProjectGoalOnlyMode = ({
  visionGroups,
  selectedId,
  styles,
  colors,
  onSelect,
}) => (
  <>
    {visionGroups.map(({ vision }) => {
      const isSelected = selectedId === vision.id;
      return (
        <View key={vision.id} style={styles.visionGroup}>
          <Bounceable onPress={() => onSelect(vision, "vision")}>
            <View style={[styles.itemRow, styles.visionRow]}>
              <View style={[styles.iconBox, styles.goalIconBox]}>
                <Ionicons name="star" size={16} color={colors.iconMuted} />
              </View>
              <Text style={styles.visionTitle}>{vision.title}</Text>
              {isSelected ? (
                <Ionicons name="checkmark" size={20} color={colors.accent} />
              ) : null}
            </View>
          </Bounceable>
        </View>
      );
    })}
  </>
);

export default function ContextPickerContextMode({
  visionGroups,
  orphanProjects,
  orphanActions,
  targetType,
  selectedId,
  styles,
  colors,
  onSelect,
  onAddNew,
  allowAddNew = false,
}) {
  if (targetType === "action") {
    return (
      <ActionProjectOnlyMode
        visionGroups={visionGroups}
        orphanProjects={orphanProjects}
        selectedId={selectedId}
        styles={styles}
        colors={colors}
        onSelect={onSelect}
      />
    );
  }

  if (targetType === "project") {
    return (
      <ProjectGoalOnlyMode
        visionGroups={visionGroups}
        selectedId={selectedId}
        styles={styles}
        colors={colors}
        onSelect={onSelect}
      />
    );
  }

  return (
    <>
      {visionGroups.map((group) => (
        <VisionNode
          key={group.vision.id}
          group={group}
          selectedId={selectedId}
          styles={styles}
          colors={colors}
          targetType={targetType}
          onSelect={onSelect}
        />
      ))}

      {(targetType === "action" || targetType === "link_action") &&
      orphanProjects.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, styles.neutralIconBox]}>
              <Ionicons name="folder-open" size={16} color={colors.iconMuted} />
            </View>
            <Text style={styles.visionTitle}>独立项目</Text>
          </View>
          {orphanProjects.map((project) => (
            <ProjectNode
              key={project.id}
              project={project}
              selectedId={selectedId}
              styles={styles}
              colors={colors}
              targetType={targetType}
              onSelect={onSelect}
            />
          ))}
        </View>
      ) : null}

      {targetType === "link_action" && orphanActions.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, styles.neutralIconBox]}>
              <Ionicons name="albums-outline" size={16} color={colors.iconMuted} />
            </View>
            <Text style={styles.visionTitle}>独立行动</Text>
          </View>
          {orphanActions.map((action) => {
            const isSelected = selectedId === action.id;
            return (
              <Bounceable
                key={action.id}
                style={[styles.itemRow, styles.projectRow]}
                onPress={() => onSelect(action, "action")}
              >
                <View style={styles.connector} />
                <View
                  style={[
                    styles.iconBox,
                    styles.softIconBox,
                  ]}
                >
                  <Ionicons name="bicycle" size={12} color={colors.accent} />
                </View>
                <Text style={styles.actionTitle}>{action.title}</Text>
                {isSelected ? (
                  <Ionicons name="checkmark" size={16} color={colors.accent} />
                ) : null}
              </Bounceable>
            );
          })}
        </View>
      ) : null}

      {targetType === "link_action" &&
      allowAddNew &&
      typeof onAddNew === "function" ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, styles.neutralIconBox]}>
              <Ionicons name="flash-outline" size={16} color={colors.iconMuted} />
            </View>
            <Text style={styles.visionTitle}>快捷操作</Text>
          </View>
          <Bounceable
            style={[styles.itemRow, styles.projectRow]}
            onPress={onAddNew}
          >
            <View style={styles.connector} />
            <View
              style={[
                styles.iconBox,
                styles.softIconBox,
              ]}
            >
              <Ionicons name="add" size={12} color={colors.accent} />
            </View>
            <Text style={styles.projectTitle}>新建行动</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.iconMuted} />
          </Bounceable>
        </View>
      ) : null}
    </>
  );
}
