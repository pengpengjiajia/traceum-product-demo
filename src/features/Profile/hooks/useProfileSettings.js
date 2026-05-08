/**
 * useProfileSettings.js
 *
 * 从 ProfileScreen 提取的设置/同步/备份逻辑 hook
 * 使 ProfileScreen 只负责渲染，逻辑集中在此处
 */
import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { exportDataToBackupFile, importDataFromJSON } from "@shared/database";
import {
  requestCalendarPermission,
  requestRemindersPermission,
  importAllAppleEvents,
  exportAllActionsToCalendar,
} from "@shared/services/appleSync";
import { canRenderAppleSyncSettings } from "@shared/platform/platformCapabilities";
import { useLanguage } from "@shared/i18n";

const SEDIMENT_OPTIONS = [
  { labelKey: "settings.sediment.never", value: 0 },
  { labelKey: "settings.sediment.days7", value: 7 },
  { labelKey: "settings.sediment.days15", value: 15 },
  { labelKey: "settings.sediment.days30", value: 30 },
  { labelKey: "settings.sediment.days90", value: 90 },
];

export { SEDIMENT_OPTIONS };

const formatBackupFileSize = (sizeBytes) => {
  if (typeof sizeBytes !== "number" || sizeBytes <= 0) {
    return "0 KB";
  }

  if (sizeBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  }

  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function useProfileSettings() {
  const { t } = useLanguage();
  // ── Apple 同步状态 ──
  const [syncCalendar, setSyncCalendar] = useState(false);
  const [syncReminders, setSyncReminders] = useState(false);
  // ── 未分类实体保留期限设置 ──
  const [sedimentDays, setSedimentDays] = useState(0);

  // 初始化读取偏好
  useEffect(() => {
    (async () => {
      try {
        const [cal, rem, sed] = await Promise.all([
          AsyncStorage.getItem("apple_sync_calendar"),
          AsyncStorage.getItem("apple_sync_reminders"),
          AsyncStorage.getItem("uncategorized_sediment_days"),
        ]);
        setSyncCalendar(cal === "true");
        setSyncReminders(rem === "true");
        setSedimentDays(sed ? parseInt(sed, 10) || 0 : 0);
      } catch (error) {
        console.error("useProfileSettings init failed:", error);
        Alert.alert(
          t("profileAlerts.loadFailedTitle", "加载失败"),
          t("profileAlerts.loadFailedMessage", "设置项暂时无法读取，请稍后再试。"),
        );
      }
    })();
  }, [t]);

  // ── Apple 同步 Handlers ──
  const handleToggleCalendar = useCallback(
    async (val) => {
      if (!canRenderAppleSyncSettings) {
        Alert.alert(
          t("profileAlerts.unsupportedTitle", "当前平台暂不支持"),
          t("profileAlerts.calendarUnsupported", "系统日历同步当前仅在 iOS 提供。"),
        );
        return;
      }
      const previousValue = syncCalendar;
      try {
        if (val) {
          const granted = await requestCalendarPermission();
          if (!granted) {
            Alert.alert(
              t("profileAlerts.permissionDeniedTitle", "权限未授予"),
              t(
                "profileAlerts.calendarPermissionSettings",
                "请在「设置 → Traceum → 日历」中开启日历权限",
              ),
            );
            return;
          }
        }
        setSyncCalendar(val);
        await AsyncStorage.setItem("apple_sync_calendar", val ? "true" : "false");
      } catch (error) {
        console.error("handleToggleCalendar failed:", error);
        setSyncCalendar(previousValue);
        Alert.alert(
          t("profileAlerts.saveFailedTitle", "保存失败"),
          t("profileAlerts.calendarSaveFailed", "日历同步设置暂时没有保存成功，请稍后再试。"),
        );
      }
    },
    [syncCalendar, t],
  );

  const handleToggleReminders = useCallback(
    async (val) => {
      if (!canRenderAppleSyncSettings) {
        Alert.alert(
          t("profileAlerts.unsupportedTitle", "当前平台暂不支持"),
          t("profileAlerts.remindersUnsupported", "系统提醒事项同步当前仅在 iOS 提供。"),
        );
        return;
      }
      const previousValue = syncReminders;
      try {
        if (val) {
          const granted = await requestRemindersPermission();
          if (!granted) {
            Alert.alert(
              t("profileAlerts.permissionDeniedTitle", "权限未授予"),
              t(
                "profileAlerts.reminderPermissionSettings",
                "请在「设置 → Traceum → 提醒事项」中开启提醒权限",
              ),
            );
            return;
          }
        }
        setSyncReminders(val);
        await AsyncStorage.setItem("apple_sync_reminders", val ? "true" : "false");
      } catch (error) {
        console.error("handleToggleReminders failed:", error);
        setSyncReminders(previousValue);
        Alert.alert(
          t("profileAlerts.saveFailedTitle", "保存失败"),
          t("profileAlerts.remindersSaveFailed", "提醒事项同步设置暂时没有保存成功，请稍后再试。"),
        );
      }
    },
    [syncReminders, t],
  );

  const handleImportFromCalendar = useCallback(async () => {
    if (!canRenderAppleSyncSettings) {
      Alert.alert(
        t("profileAlerts.unsupportedTitle", "当前平台暂不支持"),
        t("profileAlerts.calendarImportUnsupported", "系统日历导入当前仅在 iOS 提供。"),
      );
      return;
    }
    const granted = await requestCalendarPermission();
    if (!granted) {
      Alert.alert(
        t("profileAlerts.permissionDeniedTitle", "权限未授予"),
        t("profileAlerts.calendarPermissionRetry", "请开启日历权限后重试"),
      );
      return;
    }
    Alert.alert(
      t("profileAlerts.calendarImportTitle", "导入 Apple 日历"),
      t(
        "profileAlerts.calendarImportMessage",
        "将读取近 30 天 + 未来 60 天的日历事件，导入为行动。已导入的不会重复。",
      ),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("profileAlerts.startImport", "开始导入"),
          onPress: async () => {
            try {
              const r = await importAllAppleEvents();
              Alert.alert(
                t("profileAlerts.importCompleteTitle", "导入完成"),
                t(
                  "profileAlerts.importCompleteMessage",
                  "✅ 导入 {{imported}} 条\n⏭ 跳过 {{skipped}} 条\n❌ 失败 {{errors}} 条",
                  r,
                ),
              );
            } catch (e) {
              Alert.alert(t("profileAlerts.importFailedTitle", "导入失败"), e.message);
            }
          },
        },
      ],
    );
  }, [t]);

  const handleExportToCalendar = useCallback(async () => {
    if (!canRenderAppleSyncSettings) {
      Alert.alert(
        t("profileAlerts.unsupportedTitle", "当前平台暂不支持"),
        t("profileAlerts.calendarExportUnsupported", "系统日历导出当前仅在 iOS 提供。"),
      );
      return;
    }
    const granted = await requestCalendarPermission();
    if (!granted) {
      Alert.alert(
        t("profileAlerts.permissionDeniedTitle", "权限未授予"),
        t("profileAlerts.calendarPermissionRetry", "请开启日历权限后重试"),
      );
      return;
    }
    Alert.alert(
      t("profileAlerts.calendarExportTitle", "导出到 Apple 日历"),
      t(
        "profileAlerts.calendarExportMessage",
        "将所有有时间的行动写入「Traceum · 行动」日历。已导出的不会重复。",
      ),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("profileAlerts.startExport", "开始导出"),
          onPress: async () => {
            try {
              const r = await exportAllActionsToCalendar();
              Alert.alert(
                t("profileAlerts.exportCompleteTitle", "导出完成"),
                t(
                  "profileAlerts.exportCompleteMessage",
                  "✅ 导出 {{exported}} 条\n⏭ 跳过 {{skipped}} 条\n❌ 失败 {{errors}} 条",
                  r,
                ),
              );
            } catch (e) {
              Alert.alert(t("profileAlerts.exportFailedTitle", "导出失败"), e.message);
            }
          },
        },
      ],
    );
  }, [t]);

  // ── 保留期限 ──
  const handleSedimentChange = useCallback(
    async (val) => {
      const previousValue = sedimentDays;
      try {
        setSedimentDays(val);
        await AsyncStorage.setItem("uncategorized_sediment_days", String(val));
      } catch (error) {
        console.error("handleSedimentChange failed:", error);
        setSedimentDays(previousValue);
        Alert.alert(
          t("profileAlerts.saveFailedTitle", "保存失败"),
          t("profileAlerts.sedimentSaveFailed", "未分类实体保留期限暂时没有保存成功，请稍后再试。"),
        );
      }
    },
    [sedimentDays, t],
  );

  // ── 备份 / 恢复 ──
  const handleExport = useCallback(async () => {
    try {
      const backupFile = await exportDataToBackupFile();
      if (!backupFile) {
        Alert.alert(
          t("profileAlerts.backupExportFailedTitle", "导出失败"),
          t("profileAlerts.backupExportFailedMessage", "无法生成完整备份文件"),
        );
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(backupFile.filePath, {
          UTI: "public.json",
          mimeType: "application/json",
        });
      } else {
        Alert.alert(
          t("profileAlerts.backupExportSuccessTitle", "导出成功"),
          t(
            "profileAlerts.backupExportSuccessMessage",
            "备份文件已生成：{{fileName}}\n大小：{{size}}\n路径：{{path}}",
            {
              fileName: backupFile.fileName,
              size: formatBackupFileSize(backupFile.sizeBytes),
              path: backupFile.filePath,
            },
          ),
        );
      }
    } catch (error) {
      Alert.alert(t("profileAlerts.backupExportErrorTitle", "导出错误"), error.message);
    }
  }, [t]);

  const handleImport = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const fileUri = result.assets[0].uri;
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      Alert.alert(
        t("profileAlerts.restoreConfirmTitle", "确认恢复"),
        t(
          "profileAlerts.restoreConfirmMessage",
          "恢复备份将覆盖当前的所有数据，且无法撤销。建议先进行备份。确定要继续吗？",
        ),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("profileAlerts.restoreConfirmAction", "确定恢复"),
            style: "destructive",
            onPress: async () => {
              try {
                const success = await importDataFromJSON(fileContent);
                if (success) {
                  Alert.alert(
                    t("profileAlerts.restoreSuccessTitle", "恢复成功"),
                    t("profileAlerts.restoreSuccessMessage", "数据已成功恢复，请重启应用以刷新显示。"),
                  );
                } else {
                  Alert.alert(
                    t("profileAlerts.restoreFailedTitle", "恢复失败"),
                    t("profileAlerts.restoreInvalidMessage", "数据格式错误或文件损坏"),
                  );
                }
              } catch (error) {
                Alert.alert(
                  t("profileAlerts.restoreFailedTitle", "恢复失败"),
                  error.message ||
                    t("profileAlerts.restoreUnknownError", "导入过程中发生异常"),
                );
              }
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert(t("profileAlerts.importFailedTitle", "导入失败"), error.message);
    }
  }, [t]);

  return {
    // State
    syncCalendar,
    syncReminders,
    sedimentDays,
    showAppleSyncSection: canRenderAppleSyncSettings,
    // Apple Sync
    handleToggleCalendar,
    handleToggleReminders,
    handleImportFromCalendar,
    handleExportToCalendar,
    // Sediment
    handleSedimentChange,
    // Backup
    handleExport,
    handleImport,
  };
}
