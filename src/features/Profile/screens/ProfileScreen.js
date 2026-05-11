import React, { useMemo } from "react";
import { View, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import useProfileSettings, { SEDIMENT_OPTIONS } from "../hooks/useProfileSettings";
import ProfileMenuItem from "../components/ProfileMenuItem";

export default function ProfileScreen({ navigation, onScroll, onScrollEndDrag, scrollEnabled = true, onPullDownClose }) {
  const { theme } = useTheme();
  const { languageMode, languageOptions, setLanguageMode, t } = useLanguage();
  const insets = useSafeAreaInsets();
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

  const languageValue =
    languageOptions.find((option) => option.value === languageMode)?.labelKey ||
    "settings.language.options.system";
  const sedimentValue =
    SEDIMENT_OPTIONS.find((option) => option.value === sedimentDays)?.labelKey ||
    "settings.sediment.never";

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      <ScrollView
        scrollEnabled={scrollEnabled}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 36 },
        ]}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        scrollEventThrottle={16}
        refreshControl={
          onPullDownClose ? (
            <RefreshControl
              refreshing={false}
              onRefresh={onPullDownClose}
              colors={["transparent"]}
              progressBackgroundColor="transparent"
              progressViewOffset={-100}
            />
          ) : undefined
        }
      >
        {renderSectionHeader(t("settings.sections.preferences", "偏好"))}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="language-outline"
            title={t("settings.language.title", "语言")}
            value={t(languageValue, "跟随系统")}
            onPress={() => {
              showActionSheetWithOptions(
                {
                  options: [
                    ...languageOptions.map((option) =>
                      t(option.labelKey, String(option.value)),
                    ),
                    t("common.cancel", "取消"),
                  ],
                  cancelButtonIndex: languageOptions.length,
                  title: t("settings.language.sheetTitle", "语言"),
                  message: t(
                    "settings.language.sheetMessage",
                    "切换后会立即更新已接入语言系统的界面。",
                  ),
                },
                async (idx) => {
                  if (idx < languageOptions.length) {
                    await setLanguageMode(languageOptions[idx].value);
                  }
                },
              );
            }}
            isLast={true}
          />
        </View>

        {renderSectionHeader(t("settings.sections.dataSafety", "数据安全"))}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="cloud-upload-outline"
            title={t("settings.items.exportBackup", "导出备份 (Export)")}
            onPress={handleExport}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="cloud-download-outline"
            title={t("settings.items.importBackup", "恢复数据 (Import)")}
            onPress={handleImport}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="trash-outline"
            title={t("settings.items.recycleBin", "回收站")}
            onPress={() => navigation.navigate("RecycleBin")}
            isLast={true}
          />
        </View>

        {renderSectionHeader(t("settings.sections.reviewMuseums", "回望"))}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="timer-outline"
            title={t("settings.items.focusMuseum", "专注馆")}
            onPress={() => navigation.navigate("DataCenter", { focusMuseumOnly: true })}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="images-outline"
            title={t("settings.items.albumMuseum", "相册馆")}
            onPress={() => navigation.navigate("ReviewAlbumMuseum")}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="bulb-outline"
            title={t("settings.items.thoughtMuseum", "想法馆")}
            onPress={() => navigation.navigate("ReviewThoughtMuseum")}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="flag-outline"
            title={t("settings.items.planningMuseum", "规划馆")}
            onPress={() => navigation.navigate("ReviewPlanningMuseum")}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="pricetag-outline"
            title={t("settings.items.entityValueMuseum", "实体价值馆")}
            onPress={() => navigation.navigate("EntityValueMuseum")}
          />
          <ProfileMenuItem
            colors={COLORS}
            icon="archive-outline"
            title={t("settings.items.farewellMuseum", "旧物博物馆")}
            onPress={() => navigation.navigate("Museum")}
            isLast
          />
        </View>

        {/* 仓库 · 未分类移出规则 */}
        {renderSectionHeader(
          t("settings.sections.warehouseLifecycle", "仓库 · 未分类移出规则"),
        )}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <ProfileMenuItem
            colors={COLORS}
            icon="hourglass-outline"
            title={t("settings.items.sedimentCycle", "保留期限")}
            value={t(sedimentValue, "永不移出")}
            hasArrow={true}
            onPress={() => {
              showActionSheetWithOptions(
                {
                  options: [
                    ...SEDIMENT_OPTIONS.map((option) =>
                      t(option.labelKey, String(option.value)),
                    ),
                    t("common.cancel", "取消"),
                  ],
                  cancelButtonIndex: SEDIMENT_OPTIONS.length,
                  title: t("settings.sediment.sheetTitle", "未分类实体保留期限"),
                  message: t(
                    "settings.sediment.sheetMessage",
                    "实体进入「未分类」后，超过保留期限仍未归类，会自动移出未分类，并进入回收站",
                  ),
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
            title={t("settings.items.itemRecycleBin", "自动移出的实体")}
            onPress={() => navigation.navigate("RecycleBin", { initialFilter: "item" })}
            isLast={true}
          />
        </View>
        {showAppleSyncSection && (
          <>
            {renderSectionHeader(t("settings.sections.appleSync", "Apple 同步"))}
            <View style={[styles.section, { backgroundColor: COLORS.card }]}>
              <ProfileMenuItem
                colors={COLORS}
                icon="calendar-outline"
                title={t("settings.items.syncCalendar", "同步到日历")}
                hasSwitch={true}
                hasArrow={false}
                value={syncCalendar}
                onSwitch={handleToggleCalendar}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="checkmark-circle-outline"
                title={t("settings.items.syncReminders", "同步到提醒事项")}
                hasSwitch={true}
                hasArrow={false}
                value={syncReminders}
                onSwitch={handleToggleReminders}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="download-outline"
                title={t("settings.items.importCalendar", "从日历导入到 App")}
                onPress={handleImportFromCalendar}
              />
              <ProfileMenuItem
                colors={COLORS}
                icon="push-outline"
                title={t("settings.items.exportCalendar", "导出行动到日历")}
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
