import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import BottomSheet from "@shared/components/ui/BottomSheet";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { RADIUS, SHADOW } from "@shared/theme";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "@shared/i18n";
import { loadContextPickerData } from "./context-picker/contextPickerData";
import ContextPickerContextMode from "./context-picker/ContextPickerContextMode";
import ContextPickerItemMode from "./context-picker/ContextPickerItemMode";

const ACCENT_COLOR = "#007AFF";
const SUCCESS_COLOR = "#34C759";
const ICON_SOFT_BLUE = "rgba(0,122,255,0.10)";
const ICON_SOFT_GRAY = "rgba(60,60,67,0.08)";
const PICKER_COLORS = {
  text1: "#1C1C1E",
  text2: "#8E8E93",
  text3: "#C7C7CC",
  icon1: "#3C3C43",
  icon2: "#8E8E93",
  cardBg: "#FFFFFF",
  cardBorder: "rgba(0,0,0,0.04)",
  divider: "rgba(0,0,0,0.06)",
  shadow: "#002B5B",
  shadowOpacity: 0.06,
};
const CONTEXT_PICKER_SHADOW_GUARD = 16;

const NODE_COLORS = {
  accent: ACCENT_COLOR,
  success: SUCCESS_COLOR,
  softBlue: ICON_SOFT_BLUE,
  softGray: ICON_SOFT_GRAY,
  iconMuted: PICKER_COLORS.icon2,
  iconPrimary: PICKER_COLORS.icon1,
};

const getContextPickerTitle = (mode, targetType, t) => {
  if (mode === "item") return t("planning.detail.linkedEntities", "关联实体");
  if (targetType === "action") return t("planning.detail.selectLinkedProject", "关联项目");
  if (targetType === "project") return t("planning.detail.selectLinkedGoal", "关联长期目标");
  if (targetType === "link_action") return t("planning.detail.selectLinkedAction", "选择关联行动");
  return t("planning.detail.selectRelation", "选择关联");
};

const isSameContextSelection = (selectedId, itemId) => (
  selectedId != null && itemId != null && String(selectedId) === String(itemId)
);

const ContextPicker = ({
  visible,
  onClose,
  onSelect,
  selectedId = null,
  mode = "context",
  targetType = "action",
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const { t } = useLanguage();
  const styles = useMemo(() => getStyles(PICKER_COLORS), []);
  const isPlanContextPicker =
    mode === "context" && (targetType === "action" || targetType === "project");
  const isCompactContextPicker =
    mode === "context" &&
    (targetType === "action" ||
      targetType === "project" ||
      targetType === "link_action");
  const sheetHeight = isCompactContextPicker ? 0.62 : 0.78;
  const listMaxHeight = isCompactContextPicker
    ? Math.max(260, Math.min(windowHeight * 0.58, 560))
    : Math.max(280, Math.min(windowHeight * 0.68, 620));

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
        if (isPlanContextPicker && isSameContextSelection(selectedId, item.id)) {
          onSelect(null);
          return;
        }
        onSelect({
          type,
          id: item.id,
          title: item.title,
          rootId: item.parent_id || null,
          stageId: item.stage_id || null,
          color_type: item.color_type || null,
        });
      } else if (targetType === "project") {
        if (type !== "vision") return;
        if (isPlanContextPicker && isSameContextSelection(selectedId, item.id)) {
          onSelect(null);
          return;
        }
        onSelect({
          type,
          id: item.id,
          title: item.title,
          rootId: item.id,
          color_type: item.color_type || null,
        });
      }

      if (!isPlanContextPicker) {
        onClose();
      }
    },
    [isPlanContextPicker, mode, onClose, onSelect, selectedId, targetType],
  );

  const handleSelectNone = useCallback(() => {
    onSelect(null);
    onClose();
  }, [onClose, onSelect]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      height={sheetHeight}
      showGrabber
      surfaceColor={PICKER_COLORS.cardBg}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{getContextPickerTitle(mode, targetType, t)}</Text>
          <ToolbarIconButton onPress={onClose} icon="close" color={PICKER_COLORS.text3} />
        </View>

        <ScrollView
          style={[styles.list, { maxHeight: listMaxHeight }]}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {!isCompactContextPicker ? (
            <>
              <Bounceable
                style={[styles.itemRow, styles.inboxRow]}
                onPress={handleSelectNone}
              >
                <View style={[styles.iconBox, styles.neutralIconBox]}>
                  <Ionicons
                    name="apps-outline"
                    size={18}
                    color={PICKER_COLORS.icon2}
                  />
                </View>
                <Text style={styles.itemTitle}>{t("common.noRelation", "无关联")}</Text>
                {selectedId === null ? (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color={ACCENT_COLOR}
                    style={styles.selectedCheck}
                  />
                ) : null}
              </Bounceable>

              <View style={styles.divider} />
            </>
          ) : null}

          {mode === "context" ? (
            <ContextPickerContextMode
              visionGroups={contextData.visionGroups}
              projects={contextData.projects}
              orphanProjects={contextData.orphanProjects}
              orphanActions={contextData.orphanActions}
              targetType={targetType}
              selectedId={selectedId}
              styles={styles}
              colors={NODE_COLORS}
              t={t}
              onSelect={handleSelect}
            />
          ) : (
            <ContextPickerItemMode
              inboxItems={contextData.inboxItems}
              categoryNodes={contextData.categoryNodes}
              expandedCategories={expandedCategories}
              selectedId={selectedId}
              styles={styles}
              colors={NODE_COLORS}
              onToggleCategory={toggleCategory}
              onSelectItem={(item) => handleSelect(item)}
            />
          )}

          <View style={styles.listEndSpacer} />
        </ScrollView>
      </View>
    </BottomSheet>
  );
};

const getStyles = (ac) => StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 42,
    paddingBottom: 8,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600",
    color: ac.text1,
  },
  list: {
    width: "100%",
    marginHorizontal: -CONTEXT_PICKER_SHADOW_GUARD,
  },
  listContent: {
    paddingTop: CONTEXT_PICKER_SHADOW_GUARD,
    paddingHorizontal: CONTEXT_PICKER_SHADOW_GUARD,
    paddingBottom: 14 + CONTEXT_PICKER_SHADOW_GUARD,
  },
  contextSection: {
    marginTop: 4,
    overflow: "visible",
  },
  contextSectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: ac.text3,
    marginTop: 10,
    marginBottom: 4,
  },
  contextPill: {
    width: "100%",
    marginVertical: 6,
    position: "relative",
  },
  contextPillSelected: {
    zIndex: 2,
  },
  contextPillShadow: {
    borderRadius: RADIUS.standard,
  },
  contextPillSurface: {
    width: "100%",
    height: 48,
    minHeight: 48,
    paddingHorizontal: 14,
    alignItems: "stretch",
    borderRadius: RADIUS.standard,
  },
  contextPillContent: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  contextPillIcon: {
    width: 22,
    alignItems: "center",
    marginRight: 10,
  },
  contextPillTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  contextPillTitle: {
    fontSize: 15,
    lineHeight: 21,
    color: ac.text1,
  },
  contextPillMeta: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    color: ac.text3,
    marginTop: 2,
  },
  contextEmpty: {
    minHeight: 72,
    justifyContent: "center",
    alignItems: "center",
  },
  contextEmptyText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
    color: ac.text3,
  },
  selectedCheck: {
    marginLeft: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 12,
  },
  inboxRow: {
    paddingHorizontal: 4,
  },
  visionGroup: {
    marginBottom: 10,
    backgroundColor: ac.cardBg,
    borderRadius: RADIUS.standard,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ac.cardBorder,
    ...SHADOW.light,
    shadowColor: ac.shadow,
    shadowOpacity: ac.shadowOpacity ?? 0.06,
  },
  visionRow: {
    minHeight: 54,
    paddingVertical: 12,
  },
  projectRow: {
    paddingLeft: 18,
    paddingVertical: 8,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  neutralIconBox: {
    backgroundColor: ICON_SOFT_GRAY,
  },
  goalIconBox: {
    backgroundColor: ICON_SOFT_GRAY,
  },
  projectIconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: ACCENT_COLOR,
  },
  stageIconBox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: SUCCESS_COLOR,
  },
  softIconBox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: ICON_SOFT_BLUE,
  },
  itemTitle: {
    fontSize: 17,
    lineHeight: 24,
    color: ac.text2,
    flex: 1,
  },
  visionTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    color: ac.text1,
    flex: 1,
  },
  projectTitle: {
    fontSize: 15,
    lineHeight: 21,
    color: ac.text1,
    flex: 1,
  },
  stageTitle: {
    fontSize: 13,
    lineHeight: 18,
    color: ac.text2,
    fontWeight: "600",
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    lineHeight: 21,
    color: ac.text2,
    flex: 1,
  },
  connector: {
    position: "absolute",
    left: 6,
    top: -10,
    bottom: 22,
    width: StyleSheet.hairlineWidth,
    backgroundColor: ac.divider,
    zIndex: 0,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: ac.divider,
    marginVertical: 10,
  },
  sectionHeader: {
    fontSize: 13,
    lineHeight: 18,
    color: ac.text2,
    marginBottom: 8,
    marginTop: 5,
    fontWeight: "600",
  },
  listEndSpacer: {
    height: 14,
  },
});

export default React.memo(ContextPicker);
