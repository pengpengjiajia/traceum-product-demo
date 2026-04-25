import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";

import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { useTheme } from "@shared/context/ThemeContext";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import useProfileSettings, { SEDIMENT_OPTIONS } from "../hooks/useProfileSettings";
import ProfileMenuItem from "../components/ProfileMenuItem";

export default function ProfileScreen({ navigation, onScroll, onScrollEndDrag }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const renderSectionHeader = (title) => (
    <SectionHeaderRow
      title={title}
      style={styles.sectionHeaderContainer}
      titleStyle={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}
    />
  );

  // ── Settings Hook ──
  const {
    syncCalendar,
    syncReminders,
    sedimentDays,
    showAppleSyncSection,
    handleToggleCalendar,
    handleToggleReminders,
    handleImportFromCalendar,
    handleExportToCalendar,
    handleSedimentChange,
    handleExport,
    handleImport,
  } = useProfileSettings();

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        scrollEventThrottle={16}
      >
        {renderSectionHeader("数据安全")}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="cloud-upload-outline"
            title="导出备份 (Export)"
            onPress={handleExport}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="cloud-download-outline"
            title="恢复数据 (Import)"
            onPress={handleImport}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="trash-outline"
            title="回收站"
            onPress={() => navigation.navigate("RecycleBin")}
            isLast={true}
          />
        </View>

        {renderSectionHeader("核心功能")}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="eye-outline"
            title="回望"
            onPress={() => navigation.navigate("DataCenter")}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="flash-outline"
            title="能量权重设置"
            onPress={() => navigation.navigate("TagWeights")}
            isLast={true}
          />
        </View>

        {/* 仓库 · 未分类生命周期 */}
        {renderSectionHeader("仓库 · 未分类生命周期")}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="hourglass-outline"
            title="回收周期"
            value={
              SEDIMENT_OPTIONS.find((o) => o.value === sedimentDays)?.label || "永不"
            }
            hasArrow={true}
            onPress={() => {
              showActionSheetWithOptions(
                {
                  options: [...SEDIMENT_OPTIONS.map((o) => o.label), "取消"],
                  cancelButtonIndex: SEDIMENT_OPTIONS.length,
                  title: "未分类实体回收周期",
                  message: "超过设定天数仍未归类的未分类实体，会自动进入回收站",
                },
                async (idx) => {
                  if (idx < SEDIMENT_OPTIONS.length) {
                    handleSedimentChange(SEDIMENT_OPTIONS[idx].value);
                  }
                },
              );
            }}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="leaf-outline"
            title="查看实体回收站"
            onPress={() => navigation.navigate("RecycleBin", { initialFilter: "item" })}
            isLast={true}
          />
        </View>
        {showAppleSyncSection && (
          <>
            {renderSectionHeader("Apple 同步")}
            <View style={[styles.section, { backgroundColor: COLORS.card }]}>
              <ProfileMenuItem
                colors={COLORS}
                icon="calendar-outline"
                title="同步到日历"
                hasSwitch={true}
                hasArrow={false}
                value={syncCalendar}
                onSwitch={handleToggleCalendar}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="checkmark-circle-outline"
                title="同步到提醒事项"
                hasSwitch={true}
                hasArrow={false}
                value={syncReminders}
                onSwitch={handleToggleReminders}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="download-outline"
                title="从日历导入到 App"
                onPress={handleImportFromCalendar}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="push-outline"
                title="导出行动到日历"
                onPress={handleExportToCalendar}
                isLast={true}
              />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 0,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: "600",
    letterSpacing: 0,
    marginBottom: 4,
    marginLeft: 0,
  },
  section: {
    borderRadius: 20, // 方圆之境：提升外轮廓圆润度
    marginBottom: 24,
    overflow: "hidden",
  },
  sectionHeaderContainer: {
    marginLeft: 16,
    marginBottom: 8,
    marginTop: 12,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  menuItemWrapper: {
    width: "100%",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuIcon: {
    marginRight: 12,
    width: 22,
    textAlign: "center",
  },
  menuTitle: {
    fontSize: 17,
  },
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuValue: {
    fontSize: 17,
    marginRight: 10,
  },
});
