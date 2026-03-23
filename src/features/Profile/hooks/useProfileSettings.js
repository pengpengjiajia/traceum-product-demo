/**
 * useProfileSettings.js
 *
 * 从 ProfileScreen 提取的设置/同步/备份逻辑 hook
 * 使 ProfileScreen 只负责渲染，逻辑集中在此处
 */
import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { exportDataAsJSON, importDataFromJSON } from '@shared/database';
import {
    requestCalendarPermission,
    requestRemindersPermission,
    importAllAppleEvents,
    exportAllActionsToCalendar,
} from '@shared/services/appleSync';

const SEDIMENT_OPTIONS = [
    { label: '永不', value: 0 },
    { label: '7天', value: 7 },
    { label: '30天', value: 30 },
    { label: '90天', value: 90 },
];

export { SEDIMENT_OPTIONS };

export default function useProfileSettings({ applyWallpaperToPage }) {
    // ── Apple 同步状态 ──
    const [syncCalendar, setSyncCalendar] = useState(false);
    const [syncReminders, setSyncReminders] = useState(false);
    // ── 未分类沉淀设置 ──
    const [sedimentDays, setSedimentDays] = useState(0);

    // 初始化读取偏好
    useEffect(() => {
        (async () => {
            const [cal, rem, sed] = await Promise.all([
                AsyncStorage.getItem('apple_sync_calendar'),
                AsyncStorage.getItem('apple_sync_reminders'),
                AsyncStorage.getItem('uncategorized_sediment_days'),
            ]);
            setSyncCalendar(cal === 'true');
            setSyncReminders(rem === 'true');
            setSedimentDays(sed ? parseInt(sed, 10) || 0 : 0);
        })();
    }, []);

    // ── Apple 同步 Handlers ──
    const handleToggleCalendar = useCallback(async (val) => {
        if (val) {
            const granted = await requestCalendarPermission();
            if (!granted) {
                Alert.alert('权限未授予', '请在「设置 → 减熵 → 日历」中开启日历权限');
                return;
            }
        }
        setSyncCalendar(val);
        await AsyncStorage.setItem('apple_sync_calendar', val ? 'true' : 'false');
    }, []);

    const handleToggleReminders = useCallback(async (val) => {
        if (val) {
            const granted = await requestRemindersPermission();
            if (!granted) {
                Alert.alert('权限未授予', '请在「设置 → 减熵 → 提醒事项」中开启提醒权限');
                return;
            }
        }
        setSyncReminders(val);
        await AsyncStorage.setItem('apple_sync_reminders', val ? 'true' : 'false');
    }, []);

    const handleImportFromCalendar = useCallback(async () => {
        const granted = await requestCalendarPermission();
        if (!granted) { Alert.alert('权限未授予', '请开启日历权限后重试'); return; }
        Alert.alert(
            '导入 Apple 日历',
            '将读取近 30 天 + 未来 60 天的日历事件，导入为行动。已导入的不会重复。',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '开始导入', onPress: async () => {
                        try {
                            const r = await importAllAppleEvents();
                            Alert.alert('导入完成', `✅ 导入 ${r.imported} 条\n⏭ 跳过 ${r.skipped} 条\n❌ 失败 ${r.errors} 条`);
                        } catch (e) { Alert.alert('导入失败', e.message); }
                    }
                },
            ]
        );
    }, []);

    const handleExportToCalendar = useCallback(async () => {
        const granted = await requestCalendarPermission();
        if (!granted) { Alert.alert('权限未授予', '请开启日历权限后重试'); return; }
        Alert.alert(
            '导出到 Apple 日历',
            '将所有有时间的行动写入「减熵 · 行动」日历。已导出的不会重复。',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '开始导出', onPress: async () => {
                        try {
                            const r = await exportAllActionsToCalendar();
                            Alert.alert('导出完成', `✅ 导出 ${r.exported} 条\n⏭ 跳过 ${r.skipped} 条\n❌ 失败 ${r.errors} 条`);
                        } catch (e) { Alert.alert('导出失败', e.message); }
                    }
                },
            ]
        );
    }, []);

    // ── 沉淀周期 ──
    const handleSedimentChange = useCallback(async (val) => {
        setSedimentDays(val);
        await AsyncStorage.setItem('uncategorized_sediment_days', String(val));
    }, []);

    // ── 备份 / 恢复 ──
    const handleExport = useCallback(async () => {
        try {
            const jsonString = await exportDataAsJSON();
            if (!jsonString) {
                Alert.alert("导出失败", "无法生成备份数据");
                return;
            }
            const fileName = `backup_item_tracker_${Date.now()}.json`;
            const filePath = FileSystem.documentDirectory + fileName;
            await FileSystem.writeAsStringAsync(filePath, jsonString, { encoding: "utf8" });
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(filePath);
            } else {
                Alert.alert("导出成功", `文件已保存至: ${filePath}`);
            }
        } catch (error) {
            Alert.alert("导出错误", error.message);
        }
    }, []);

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
                "确认恢复",
                "恢复备份将覆盖当前的所有数据，且无法撤销。建议先进行备份。确定要继续吗？",
                [
                    { text: "取消", style: "cancel" },
                    {
                        text: "确定恢复",
                        style: "destructive",
                        onPress: async () => {
                            const success = await importDataFromJSON(fileContent);
                            if (success) {
                                Alert.alert("恢复成功", "数据已成功恢复，请重启应用以刷新显示。");
                            } else {
                                Alert.alert("恢复失败", "数据格式错误或文件损坏");
                            }
                        },
                    },
                ],
            );
        } catch (error) {
            Alert.alert("导入错误", error.message);
        }
    }, []);

    // ── 壁纸选择 ──
    const handlePickImage = useCallback(async (setFn, prefix) => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
        });
        if (!result.canceled && result.assets?.[0]) {
            const src = result.assets[0].uri;
            const filename = `${prefix}_${Date.now()}.jpg`;
            const dest = FileSystem.documentDirectory + filename;
            try {
                await FileSystem.copyAsync({ from: src, to: dest });
                setFn(dest);
            } catch (e) {
                setFn(src);
            }
        }
    }, []);

    const handlePickCustomWallpaper = useCallback(async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') { Alert.alert('提示', '需要相册权限才能选择壁纸'); return; }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.9,
        });
        if (!result.canceled && result.assets?.length > 0) {
            applyWallpaperToPage(result.assets[0].uri);
        }
    }, [applyWallpaperToPage]);

    return {
        // State
        syncCalendar, syncReminders, sedimentDays,
        // Apple Sync
        handleToggleCalendar, handleToggleReminders,
        handleImportFromCalendar, handleExportToCalendar,
        // Sediment
        handleSedimentChange,
        // Backup
        handleExport, handleImport,
        // Wallpaper
        handlePickImage, handlePickCustomWallpaper,
    };
}
