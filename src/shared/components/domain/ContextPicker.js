import React, { useCallback, useEffect, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { Ionicons } from "@expo/vector-icons";
import { loadContextPickerData } from "./context-picker/contextPickerData";
import ContextPickerContextMode from "./context-picker/ContextPickerContextMode";
import ContextPickerItemMode from "./context-picker/ContextPickerItemMode";

const ContextPicker = ({
  visible,
  onClose,
  onSelect,
  onAddNew = null,
  selectedId = null,
  mode = "context",
  targetType = "action",
}) => {
  const [contextData, setContextData] = useState({
    visionGroups: [],
    orphanProjects: [],
    orphanActions: [],
    inboxItems: [],
    categoryNodes: [],
  });
  const [expandedCategories, setExpandedCategories] = useState({});

  const fetchContexts = useCallback(async () => {
    try {
      const nextData = await loadContextPickerData({ mode, targetType });
      setContextData(nextData);
    } catch (e) {
      console.error("Failed to load contexts", e);
    }
  }, [mode, targetType]);

  useEffect(() => {
    if (visible) {
      setExpandedCategories({});
      fetchContexts();
    }
  }, [visible, fetchContexts]);

  const toggleCategory = useCallback((catId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  }, []);

  const handleSelect = useCallback(
    (item, type) => {
      if (mode === "item") {
        onSelect({
          type: "item",
          id: item.id,
          title: item.title,
          image: item.image,
        });
        onClose();
        return;
      }

      if (targetType === "link_action") {
        if (type !== "action") return;
        onSelect({
          type,
          id: item.id,
          title: item.title,
        });
      } else if (targetType === "action") {
        if (type !== "project") return;
        onSelect({
          type,
          id: item.id,
          title: item.title,
          rootId: item.parent_id || null,
        });
      } else if (targetType === "project") {
        if (type !== "vision" && type !== "stage") return;
        onSelect({
          type,
          id: item.id,
          title: item.title,
          rootId: type === "vision" ? item.id : item.plan_id,
        });
      }

      onClose();
    },
    [mode, onClose, onSelect, targetType],
  );

  const handleSelectNone = useCallback(() => {
    onSelect(null);
    onClose();
  }, [onClose, onSelect]);

  const handleAddNew = useCallback(() => {
    if (typeof onAddNew !== "function") return;
    onClose();
    onAddNew();
  }, [onAddNew, onClose]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {mode === "item" ? "关联实体" : "选择关联目标/项目"}
          </Text>
          <ToolbarIconButton onPress={onClose} icon="close" color="#666" />
        </View>

        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          <Bounceable style={styles.itemRow} onPress={handleSelectNone}>
            <View style={[styles.iconBox, { backgroundColor: "#EEE" }]}>
              <Ionicons name="apps-outline" size={18} color="#666" />
            </View>
            <Text style={styles.itemTitle}>无关联 (Inbox)</Text>
            {selectedId === null ? (
              <Ionicons name="checkmark" size={20} color="#007AFF" />
            ) : null}
          </Bounceable>

          <View style={styles.divider} />

          {mode === "context" ? (
            <ContextPickerContextMode
              visionGroups={contextData.visionGroups}
              orphanProjects={contextData.orphanProjects}
              orphanActions={contextData.orphanActions}
              targetType={targetType}
              selectedId={selectedId}
              styles={styles}
              onSelect={handleSelect}
              onAddNew={handleAddNew}
              allowAddNew={typeof onAddNew === "function"}
            />
          ) : (
            <ContextPickerItemMode
              inboxItems={contextData.inboxItems}
              categoryNodes={contextData.categoryNodes}
              expandedCategories={expandedCategories}
              selectedId={selectedId}
              styles={styles}
              onToggleCategory={toggleCategory}
              onSelectItem={(item) => handleSelect(item)}
            />
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#14131D",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#EAEAEA",
  },
  list: {
    flex: 1,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  visionGroup: {
    marginBottom: 8,
    backgroundColor: "#23222E",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingBottom: 5,
  },
  visionRow: {
    paddingVertical: 14,
  },
  projectRow: {
    paddingLeft: 20,
    paddingVertical: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  itemTitle: {
    fontSize: 17,
    color: "#B0B0B0",
    flex: 1,
  },
  visionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F7",
    flex: 1,
  },
  projectTitle: {
    fontSize: 15,
    color: "#E5E5EA",
    flex: 1,
  },
  connector: {
    position: "absolute",
    left: 6,
    top: -10,
    bottom: 22,
    width: 2,
    backgroundColor: "#E5E5EA",
    zIndex: 0,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginVertical: 10,
  },
  sectionHeader: {
    fontSize: 13,
    color: "#8E8E93",
    marginBottom: 8,
    marginTop: 5,
    fontWeight: "600",
  },
});

export default React.memo(ContextPicker);
