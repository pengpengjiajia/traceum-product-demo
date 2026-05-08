import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import SelectionPill from "@shared/components/ui/SelectionPill";

const SELECTABLE_TYPES = {
  project: new Set(["vision"]),
  action: new Set(["project"]),
};

const isSameSelection = (selectedId, itemId) => (
  selectedId != null && itemId != null && String(selectedId) === String(itemId)
);

const RowContainer = ({ selectable, onPress, children }) => {
  if (!selectable) {
    return children;
  }
  return <Bounceable onPress={onPress}>{children}</Bounceable>;
};

const PlanContextSelectionRow = ({
  title,
  subtitle,
  icon,
  selected,
  styles,
  onPress,
}) => (
  <SelectionPill
    label={title}
    selected={selected}
    onPress={onPress}
    style={[styles.contextPill, selected && styles.contextPillSelected]}
    surfaceStyle={styles.contextPillSurface}
    shadowStyle={styles.contextPillShadow}
    renderContent={({ chrome }) => (
      <View style={styles.contextPillContent}>
        <View style={styles.contextPillIcon}>
          <Ionicons name={icon} size={16} color={chrome.textColor} />
        </View>
        <View style={styles.contextPillTitleWrap}>
          <Text
            style={[
              styles.contextPillTitle,
              {
                color: chrome.textColor,
                fontWeight: chrome.textWeight,
              },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.contextPillMeta, { color: chrome.textColor }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    )}
  />
);

const PlanContextEmptyState = ({ label, styles }) => (
  <View style={styles.contextEmpty}>
    <Text style={styles.contextEmptyText}>{label}</Text>
  </View>
);

const ProjectNode = ({ project, selectedId, styles, colors, targetType, onSelect }) => {
  const isSelectable = SELECTABLE_TYPES[targetType]?.has("project");
  const isSelected = isSameSelection(selectedId, project.id);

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
            <Ionicons name="folder-outline" size={14} color="#FFF" />
          </View>
          <Text style={styles.projectTitle}>{project.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={18} color={colors.accent} />
          ) : null}
        </View>
      </RowContainer>
    </View>
  );
};

const StageNode = ({ stageGroup, selectedId, styles, colors, targetType, onSelect }) => {
  const { stage, projects } = stageGroup;
  const isSelectable = SELECTABLE_TYPES[targetType]?.has("stage");
  const isSelected = isSameSelection(selectedId, stage.id);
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

      {targetType === "action"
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
  const isSelected = isSameSelection(selectedId, vision.id);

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
            <Ionicons name="flag-outline" size={16} color={colors.iconMuted} />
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

      {targetType === "action"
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

const appendProjectSection = (sections, seenProjectIds, id, title, projects) => {
  const uniqueProjects = projects.filter((project) => {
    if (!project?.id || seenProjectIds.has(project.id)) {
      return false;
    }
    seenProjectIds.add(project.id);
    return true;
  });

  if (uniqueProjects.length === 0) {
    return;
  }

  sections.push({
    id,
    title,
    projects: uniqueProjects,
  });
};

const buildActionProjectSections = ({
  visionGroups,
  orphanProjects,
  projects = [],
  t,
}) => {
  const sections = [];
  const seenProjectIds = new Set();

  if (orphanProjects.length > 0) {
    appendProjectSection(
      sections,
      seenProjectIds,
      "orphan-projects",
      t("planning.detail.standaloneProjects", "独立项目"),
      orphanProjects,
    );
  }

  visionGroups.forEach((group) => {
    const { vision, stages, directProjects } = group;

    if (directProjects.length > 0) {
      appendProjectSection(
        sections,
        seenProjectIds,
        `vision-${vision.id}`,
        vision.title,
        directProjects,
      );
    }

    stages.forEach(({ stage, projects }) => {
      if (projects.length === 0) return;
      appendProjectSection(
        sections,
        seenProjectIds,
        `stage-${stage.id}`,
        `${vision.title} / ${stage.title}`,
        projects,
      );
    });
  });

  const ungroupedProjects = projects.filter(
    (project) => !seenProjectIds.has(project.id),
  );
  appendProjectSection(
    sections,
    seenProjectIds,
    "ungrouped-projects",
    sections.length > 0
      ? t("planning.detail.otherProjects", "其他项目")
      : t("domain.planTypes.project", "项目"),
    ungroupedProjects,
  );

  return sections;
};

const ActionProjectOnlyMode = ({
  visionGroups,
  projects,
  orphanProjects,
  selectedId,
  styles,
  t,
  onSelect,
}) => {
  const sections = buildActionProjectSections({
    visionGroups,
    orphanProjects,
    projects,
    t,
  });

  if (sections.length === 0) {
    return (
      <PlanContextEmptyState
        label={t("planning.detail.noProjects", "暂无项目")}
        styles={styles}
      />
    );
  }

  return (
    <>
      {sections.map((section) => (
        <View key={section.id} style={styles.contextSection}>
          <Text style={styles.contextSectionTitle}>{section.title}</Text>
          {section.projects.map((project) => (
            <PlanContextSelectionRow
              key={project.id}
              title={project.title}
              icon="folder-outline"
              selected={isSameSelection(selectedId, project.id)}
              styles={styles}
              onPress={() => onSelect(project, "project")}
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
  t,
  onSelect,
}) => {
  if (visionGroups.length === 0) {
    return (
      <PlanContextEmptyState
        label={t("planning.detail.noGoals", "暂无长期目标")}
        styles={styles}
      />
    );
  }

  return (
    <>
      {visionGroups.map(({ vision }) => {
        const isSelected = isSameSelection(selectedId, vision.id);
        return (
          <PlanContextSelectionRow
            key={vision.id}
            title={vision.title}
            icon="flag-outline"
            selected={isSelected}
            styles={styles}
            onPress={() => onSelect(vision, "vision")}
          />
        );
      })}
    </>
  );
};

const LinkActionOnlyMode = ({
  orphanActions = [],
  styles,
  t,
  onSelect,
}) => {
  if (orphanActions.length === 0) {
    return (
      <PlanContextEmptyState
        label={t("planning.detail.noLinkableActions", "暂无可关联行动")}
        styles={styles}
      />
    );
  }

  return (
    <View style={styles.contextSection}>
      <Text style={styles.contextSectionTitle}>
        {t("planning.detail.availableActions", "可关联行动")}
      </Text>
      {orphanActions.map((action) => (
        <PlanContextSelectionRow
          key={action.id}
          title={action.title}
          icon="ellipse-outline"
          selected={false}
          styles={styles}
          onPress={() => onSelect(action, "action")}
        />
      ))}
    </View>
  );
};

export default function ContextPickerContextMode({
  visionGroups = [],
  projects = [],
  orphanProjects = [],
  orphanActions = [],
  targetType,
  selectedId,
  styles,
  colors,
  t = (key, fallback) => fallback || key,
  onSelect,
}) {
  if (targetType === "action") {
    return (
      <ActionProjectOnlyMode
        visionGroups={visionGroups}
        projects={projects}
        orphanProjects={orphanProjects}
        selectedId={selectedId}
        styles={styles}
        t={t}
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
        t={t}
        onSelect={onSelect}
      />
    );
  }

  if (targetType === "link_action") {
    return (
      <LinkActionOnlyMode
        orphanActions={orphanActions}
        styles={styles}
        t={t}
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

      {targetType === "action" &&
      orphanProjects.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, styles.neutralIconBox]}>
              <Ionicons name="folder-open" size={16} color={colors.iconMuted} />
            </View>
            <Text style={styles.visionTitle}>
              {t("planning.detail.standaloneProjects", "独立项目")}
            </Text>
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

    </>
  );
}
