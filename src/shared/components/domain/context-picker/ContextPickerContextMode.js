import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";

const SELECTABLE_TYPES = {
  project: new Set(["vision", "stage"]),
  action: new Set(["project"]),
  link_action: new Set(["action"]),
};

const RowContainer = ({ selectable, onPress, children }) => {
  if (!selectable) {
    return children;
  }
  return <Bounceable onPress={onPress}>{children}</Bounceable>;
};

const ProjectNode = ({ project, selectedId, styles, targetType, onSelect }) => {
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
              { backgroundColor: "#007AFF", width: 24, height: 24 },
            ]}
          >
            <Ionicons name="rocket" size={14} color="#FFF" />
          </View>
          <Text style={styles.projectTitle}>{project.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={18} color="#007AFF" />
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
                    { backgroundColor: "#F4F5F9", width: 20, height: 20 },
                  ]}
                >
                  <Ionicons name="bicycle" size={12} color="#007AFF" />
                </View>
                <Text style={{ fontSize: 15, color: "#B0B0B0" }}>
                  {action.title}
                </Text>
                {isActionSelected ? (
                  <Ionicons name="checkmark" size={16} color="#007AFF" />
                ) : null}
              </Bounceable>
            );
          })
        : null}
    </View>
  );
};

const StageNode = ({ stageGroup, selectedId, styles, targetType, onSelect }) => {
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
              {
                backgroundColor: "#4CD964",
                width: 20,
                height: 20,
                borderRadius: 6,
              },
            ]}
          >
            <Ionicons name="flag" size={12} color="#FFF" />
          </View>
          <Text style={{ fontSize: 13, color: "#B0B0B0", fontWeight: "600" }}>
            {stage.title}
          </Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={18} color="#007AFF" />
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
              targetType={targetType}
              onSelect={onSelect}
            />
          ))
        : null}
    </View>
  );
};

const VisionNode = ({ group, selectedId, styles, targetType, onSelect }) => {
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
          <View style={[styles.iconBox, { backgroundColor: "#EAEAEA" }]}>
            <Ionicons name="star" size={16} color="#FFF" />
          </View>
          <Text style={styles.visionTitle}>{vision.title}</Text>
          {isSelected && isSelectable ? (
            <Ionicons name="checkmark" size={20} color="#007AFF" />
          ) : null}
        </View>
      </RowContainer>

      {stages.map((stageGroup) => (
        <StageNode
          key={stageGroup.stage.id}
          stageGroup={stageGroup}
          selectedId={selectedId}
          styles={styles}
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
              targetType={targetType}
              onSelect={onSelect}
            />
          ))
        : null}
    </View>
  );
};

export default function ContextPickerContextMode({
  visionGroups,
  orphanProjects,
  orphanActions,
  targetType,
  selectedId,
  styles,
  onSelect,
  onAddNew,
  allowAddNew = false,
}) {
  return (
    <>
      {visionGroups.map((group) => (
        <VisionNode
          key={group.vision.id}
          group={group}
          selectedId={selectedId}
          styles={styles}
          targetType={targetType}
          onSelect={onSelect}
        />
      ))}

      {(targetType === "action" || targetType === "link_action") &&
      orphanProjects.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, { backgroundColor: "#8E8E93" }]}>
              <Ionicons name="folder-open" size={16} color="#FFF" />
            </View>
            <Text style={styles.visionTitle}>独立项目</Text>
          </View>
          {orphanProjects.map((project) => (
            <ProjectNode
              key={project.id}
              project={project}
              selectedId={selectedId}
              styles={styles}
              targetType={targetType}
              onSelect={onSelect}
            />
          ))}
        </View>
      ) : null}

      {targetType === "link_action" && orphanActions.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
            <View style={[styles.iconBox, { backgroundColor: "#8E8E93" }]}>
              <Ionicons name="albums-outline" size={16} color="#FFF" />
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
                    { backgroundColor: "#F4F5F9", width: 20, height: 20 },
                  ]}
                >
                  <Ionicons name="bicycle" size={12} color="#007AFF" />
                </View>
                <Text style={{ fontSize: 15, color: "#B0B0B0" }}>
                  {action.title}
                </Text>
                {isSelected ? (
                  <Ionicons name="checkmark" size={16} color="#007AFF" />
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
            <View style={[styles.iconBox, { backgroundColor: "#8E8E93" }]}>
              <Ionicons name="flash-outline" size={16} color="#FFF" />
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
                { backgroundColor: "#F4F5F9", width: 20, height: 20 },
              ]}
            >
              <Ionicons name="add" size={12} color="#007AFF" />
            </View>
            <Text style={{ fontSize: 15, color: "#E5E5EA", flex: 1 }}>
              新建行动
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#8E8E93" />
          </Bounceable>
        </View>
      ) : null}
    </>
  );
}
