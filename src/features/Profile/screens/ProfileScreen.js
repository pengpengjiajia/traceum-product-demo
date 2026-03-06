import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { exportDataAsJSON, importDataFromJSON } from "@shared/database";
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";

export default function ProfileScreen({ navigation }) {
  const { isDarkMode, toggleTheme, theme } = useTheme();
  const {
    wallpaper, setWallpaper, WALLPAPERS,
    scheduleWallpaperUri, setScheduleWallpaper, clearScheduleWallpaper,
    warehouseWallpaperUri, setWarehouseWallpaper, clearWarehouseWallpaper,
    thoughtsWallpaperUri, setThoughtsWallpaper, clearThoughtsWallpaper,
  } = useWallpaper();
  const COLORS = theme.colors;

  const MenuItem = ({
    icon,
    color,
    title,
    value,
    hasSwitch,
    onSwitch,
    hasArrow = true,
    onPress,
  }) => (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: COLORS.line }]}
      onPress={onPress}
      disabled={hasSwitch && !onPress}
    >
      <View style={styles.menuLeft}>
        <View style={[styles.iconContainer, { backgroundColor: color }]}>
          <Ionicons name={icon} size={20} color="#FFF" />
        </View>
        <Text style={[styles.menuTitle, { color: COLORS.primaryText }]}>
          {title}
        </Text>
      </View>
      <View style={styles.menuRight}>
        {value && (
          <Text style={[styles.menuValue, { color: COLORS.secondaryText }]}>
            {value}
          </Text>
        )}
        {hasSwitch && (
          <Switch
            value={value}
            onValueChange={onSwitch}
            trackColor={{ false: COLORS.line, true: COLORS.accent }}
            thumbColor="#FFF"
          />
        )}
        {!hasSwitch && hasArrow && (
          <Ionicons
            name="chevron-forward"
            size={20}
            color={COLORS.secondaryText}
          />
        )}
      </View>
    </TouchableOpacity>
  );

  // --- Backup & Restore Logic ---
  const handleExport = async () => {
    try {
      const jsonString = await exportDataAsJSON();
      if (!jsonString) {
        Alert.alert("导出失败", "无法生成备份数据");
        return;
      }

      const fileName = `backup_item_tracker_${Date.now()}.json`;
      const filePath = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(filePath, jsonString, {
        encoding: "utf8",
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath);
      } else {
        Alert.alert("导出成功", `文件已保存至: ${filePath}`);
      }
    } catch (error) {
      Alert.alert("导出错误", error.message);
    }
  };

  const handleImport = async () => {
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
                Alert.alert(
                  "恢复成功",
                  "数据已成功恢复，请重启应用以刷新显示。",
                );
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
  };

  // --- 壁纸选择通用函数 ---
  const handlePickImage = async (setFn, prefix) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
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
  };

  // 壁纸行渲染
  const WallpaperRow = ({ label, uri, onPick, onClear }) => (
    <View style={styles.wallpaperRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.wallpaperLabel, { color: COLORS.primaryText }]}>{label}</Text>
        <Text style={{ fontSize: 11, color: COLORS.secondaryText, marginTop: 2 }}>
          {uri ? '已设置' : '未设置（使用默认背景色）'}
        </Text>
      </View>
      {uri && (
        <Image
          source={{ uri }}
          style={styles.wallpaperThumb}
        />
      )}
      <View style={{ flexDirection: 'row', gap: 8, marginLeft: 10 }}>
        <TouchableOpacity
          onPress={onPick}
          style={[styles.wallpaperBtn, { backgroundColor: '#007AFF' }]}
          activeOpacity={0.7}
        >
          <Ionicons name="image-outline" size={14} color="#FFF" />
        </TouchableOpacity>
        {uri && (
          <TouchableOpacity
            onPress={onClear}
            style={[styles.wallpaperBtn, { backgroundColor: '#FF3B30' }]}
            activeOpacity={0.7}
          >
            <Ionicons name="close" size={14} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View
      style={[styles.container, { backgroundColor: COLORS.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>

        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <Text
            style={[
              styles.menuTitle,
              {
                marginLeft: 16,
                marginBottom: 8,
                color: COLORS.secondaryText,
                fontSize: 13,
              },
            ]}
          >
            数据安全
          </Text>
          <MenuItem
            icon="cloud-upload-outline"
            color="#007AFF"
            title="导出备份 (Export)"
            onPress={handleExport}
          />
          <MenuItem
            icon="cloud-download-outline"
            color="#34C759"
            title="恢复数据 (Import)"
            onPress={handleImport}
          />
        </View>

        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="cube-outline"
            color="#FF9500"
            title="实体博物馆"
            onPress={() => navigation.navigate("Museum")}
          />
          <MenuItem
            icon="stats-chart"
            color="#5856D6"
            title="数据统计中心"
            onPress={() => navigation.navigate("Statistics")}
          />
          <MenuItem
            icon="server-outline"
            color="#FF2D55"
            title="数据管理中心"
            onPress={() => navigation.navigate("DataManagement")}
          />
        </View>

        {/* 壁纸与背景色 */}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <Text
            style={[
              styles.menuTitle,
              {
                marginLeft: 16,
                marginBottom: 10,
                color: COLORS.secondaryText,
                fontSize: 13,
              },
            ]}
          >
            背景色
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, gap: 12, paddingBottom: 12 }}
          >
            {WALLPAPERS.map((wp) => {
              const isActive = wallpaper.id === wp.id;
              return (
                <TouchableOpacity
                  key={wp.id}
                  onPress={() => setWallpaper(wp.id)}
                  style={{ alignItems: 'center', gap: 4 }}
                  activeOpacity={0.7}
                >
                  <View style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    borderWidth: isActive ? 2.5 : 1,
                    borderColor: isActive ? wp.colors[1] : '#E0E0E0',
                    padding: 2,
                    overflow: 'hidden',
                  }}>
                    <LinearGradient
                      colors={wp.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: 24,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isActive && (
                        <Ionicons name="checkmark" size={18} color="#FFF" />
                      )}
                    </LinearGradient>
                  </View>
                  <Text style={{
                    fontSize: 10,
                    color: isActive ? '#1C1C1E' : '#9CA3AF',
                    fontWeight: isActive ? '600' : '400',
                  }}>
                    {wp.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 页面壁纸 */}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <Text
            style={[
              styles.menuTitle,
              {
                marginLeft: 16,
                marginBottom: 10,
                color: COLORS.secondaryText,
                fontSize: 13,
              },
            ]}
          >
            壁纸
          </Text>
          <WallpaperRow
            label="仓库壁纸"
            uri={warehouseWallpaperUri}
            onPick={() => handlePickImage(setWarehouseWallpaper, 'warehouse_wp')}
            onClear={clearWarehouseWallpaper}
          />
          <WallpaperRow
            label="规划页壁纸"
            uri={scheduleWallpaperUri}
            onPick={() => handlePickImage(setScheduleWallpaper, 'schedule_wp')}
            onClear={clearScheduleWallpaper}
          />
          <WallpaperRow
            label="想法页壁纸"
            uri={thoughtsWallpaperUri}
            onPick={() => handlePickImage(setThoughtsWallpaper, 'thoughts_wp')}
            onClear={clearThoughtsWallpaper}
          />
        </View>

        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="moon-outline"
            color="#8E8E93"
            title="深色模式 (Dark Mode)"
            hasSwitch={true}
            hasArrow={false}
            value={isDarkMode}
            onSwitch={toggleTheme}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7", // Slightly darker for groupings
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 0,
  },
  headerTitle: {
    fontSize: 34,
    color: "#000",
    marginBottom: 4,
    marginLeft: 0,
  },
  section: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    marginBottom: 20,
    paddingVertical: 5,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#C6C6C8",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  shadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  menuTitle: {
    fontSize: 17,
    color: "#000",
  },
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuValue: {
    fontSize: 17,
    color: "#8E8E93",
    marginRight: 10,
  },
  // Custom Toggle
  styleSwitcherRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#C6C6C8",
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#EEEEEF",
    borderRadius: 8,
    padding: 2,
  },
  toggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: "#FFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  toggleText: {
    fontSize: 13,
    color: "#8E8E93",
  },
  toggleTextActive: {
    color: "#000",
  },
  wallpaperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  wallpaperLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  wallpaperThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    marginLeft: 8,
  },
  wallpaperBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
