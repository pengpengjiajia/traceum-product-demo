import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActionSheetIOS,
  Image as RNImage,
} from "react-native";
import { Image } from 'expo-image';

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import GlassSlider from '@shared/components/ui/GlassSlider';
import ColorSpectrumPicker from '@shared/components/ui/ColorSpectrumPicker';
import useProfileSettings, { SEDIMENT_OPTIONS } from '../hooks/useProfileSettings';



export default function ProfileScreen({ navigation, onScroll, onScrollEndDrag }) {
  const { isDarkMode, toggleTheme, theme } = useTheme();
  const {
    wallpaper, setWallpaper, WALLPAPERS,
    setCustomWallpaperColors,
    scheduleWallpaperUri, setScheduleWallpaper, clearScheduleWallpaper,
    warehouseWallpaperUri, setWarehouseWallpaper, clearWarehouseWallpaper,
    thoughtsWallpaperUri, setThoughtsWallpaper, clearThoughtsWallpaper,
    graphWallpaperUri, setGraphWallpaper, clearGraphWallpaper,
    glassIntensity, setGlassIntensity,
  } = useWallpaper();

  const [showSpectrumPicker, setShowSpectrumPicker] = useState(false);
  const [scrollLocked, setScrollLocked] = useState(false);

  // 壁纸应用到指定页面的 ActionSheet
  const applyWallpaperToPage = (uri) => {
    const options = ['仓库页', '规划页', '想法页', '关系图谱', '应用到全部', '取消'];
    const cancelButtonIndex = 5;
    ActionSheetIOS.showActionSheetWithOptions(
      { options, cancelButtonIndex, title: '选择应用到哪个页面' },
      (idx) => {
        if (idx === 0) setWarehouseWallpaper(uri);
        else if (idx === 1) setScheduleWallpaper(uri);
        else if (idx === 2) setThoughtsWallpaper(uri);
        else if (idx === 3) setGraphWallpaper(uri);
        else if (idx === 4) {
          setWarehouseWallpaper(uri);
          setScheduleWallpaper(uri);
          setThoughtsWallpaper(uri);
          setGraphWallpaper(uri);
        }
      }
    );
  };
  const COLORS = theme.colors;

  // ── Settings Hook ──
  const {
    syncCalendar, syncReminders, sedimentDays,
    handleToggleCalendar, handleToggleReminders,
    handleImportFromCalendar, handleExportToCalendar,
    handleSedimentChange,
    handleExport, handleImport,
    handlePickImage, handlePickCustomWallpaper,
  } = useProfileSettings({ applyWallpaperToPage });


  // 官方壁纸配置 (诗意命名)
  const OFFICIAL_WALLPAPERS = [
    { id: 'bg_flora', name: '绿野幽兰', src: require('../../../assets/wallpapers/bg_flora.png') },
    { id: 'bg_ocean_breeze', name: '晴空海盐', src: require('../../../assets/wallpapers/bg_ocean_breeze.png') },
    { id: 'bg_mood_love', name: '花样年华', src: require('../../../assets/wallpapers/bg_mood_love.png') },
    { id: 'bg_obsidian', name: '暗曜如墨', src: require('../../../assets/wallpapers/bg_obsidian.png') },
  ];

  // 壁纸行渲染 (带官方图库横向滚动)
  const WallpaperRow = ({ label, uri, onPick, onClear, setFn }) => {
    // 检查当前 uri 是否是官方壁纸
    const isOfficialActive = (wpId) => uri && uri.includes(wpId);

    const handleSelectOfficial = async (wpSrc, filename) => {
      // 在生产环境中通常直接存 require ID，但为了和现有从相册选择的逻辑 (存本地绝对路径) 兼容，
      // 我们这里使用 Image.resolveAssetSource 获取本地 URI 或把资源存到 document。
      // Expo 的 require 资源可以直接作为 URI 保存并使用。
      const resolvedUri = RNImage.resolveAssetSource(wpSrc).uri;
      setFn(resolvedUri);
    };

    return (
      <View style={[styles.wallpaperRow, { flexDirection: 'column', alignItems: 'flex-start', paddingVertical: 14, gap: 12 }]}>
        <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[styles.wallpaperLabel, { color: COLORS.primaryText, fontSize: 15, fontWeight: '500' }]}>{label}</Text>
          {uri ? (
            <TouchableOpacity onPress={onClear} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={{ fontSize: 13, color: '#FF3B30' }}>恢复默认</Text>
            </TouchableOpacity>
          ) : (
            <Text style={{ fontSize: 12, color: COLORS.secondaryText }}>使用默认</Text>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 16 }}
        >
          {OFFICIAL_WALLPAPERS.map((wp) => {
            const isActive = isOfficialActive(wp.id);
            return (
              <TouchableOpacity
                key={wp.id}
                onPress={() => handleSelectOfficial(wp.src, wp.id)}
                activeOpacity={0.8}
                style={{ alignItems: 'center', gap: 6 }}
              >
                <View style={{
                  width: 56, height: 84, // 9:16 比例的缩略图
                  borderRadius: 12,
                  borderWidth: isActive ? 2.5 : 1,
                  borderColor: isActive ? COLORS.accent : 'rgba(0,0,0,0.08)',
                  padding: 2,
                }}>
                  <Image
                    source={wp.src}
                    style={{ width: '100%', height: '100%', borderRadius: 9 }}
                    contentFit="cover"
                  />
                  {isActive && (
                    <View style={{
                      position: 'absolute', top: 4, right: 4,
                      backgroundColor: COLORS.accent, borderRadius: 10, padding: 2
                    }}>
                      <Ionicons name="checkmark" size={12} color="#FFF" />
                    </View>
                  )}
                </View>
                <Text style={{
                  fontSize: 10,
                  color: isActive ? COLORS.primaryText : COLORS.secondaryText,
                  fontWeight: isActive ? '600' : '400',
                }}>
                  {wp.name}
                </Text>
              </TouchableOpacity>
            )
          })}

          {/* 相册自定义按钮 */}
          <TouchableOpacity
            onPress={onPick}
            activeOpacity={0.8}
            style={{ alignItems: 'center', gap: 6 }}
          >
            <View style={{
              width: 56, height: 84,
              borderRadius: 12,
              borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)',
              backgroundColor: COLORS.background,
              justifyContent: 'center', alignItems: 'center',
            }}>
              <Ionicons name="image-outline" size={24} color={COLORS.secondaryText} />
            </View>
            <Text style={{ fontSize: 10, color: COLORS.secondaryText }}>从相册</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  };

  const MenuItem = ({ icon, title, value, onPress, hasArrow = true, hasSwitch = false, onSwitch, isLast = false }) => {
    return (
      <View style={[styles.menuItemWrapper, { borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth, borderBottomColor: COLORS.line }]}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={onPress}
          activeOpacity={0.7}
          disabled={!onPress}
        >
          <View style={styles.menuLeft}>
            <Ionicons name={icon} size={22} color={COLORS.primaryText} style={styles.menuIcon} />
            <Text style={[styles.menuTitle, { color: COLORS.primaryText }]}>{title}</Text>
          </View>
          <View style={styles.menuRight}>
            {value !== undefined && !hasSwitch && (
              <Text style={styles.menuValue}>{value}</Text>
            )}
            {hasSwitch && (
              <Switch
                value={value}
                onValueChange={onSwitch}
                trackColor={{ false: "#D1D1D6", true: COLORS.accent }}
              />
            )}
            {hasArrow && !hasSwitch && (
              <Ionicons name="chevron-forward" size={20} color={COLORS.secondaryText} />
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: COLORS.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        scrollEventThrottle={16}
        scrollEnabled={!scrollLocked}
      >

        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>数据安全</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="cloud-upload-outline"
            title="导出备份 (Export)"
            onPress={handleExport}
          />
          <MenuItem
            icon="cloud-download-outline"
            title="恢复数据 (Import)"
            onPress={handleImport}
          />
          <MenuItem
            icon="trash-outline"
            title="回收站"
            onPress={() => navigation.navigate('RecycleBin')}
            isLast={true}
          />
        </View>

        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>核心功能</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="cube-outline"
            title="实体博物馆"
            onPress={() => navigation.navigate("Museum")}
          />
          <MenuItem
            icon="stats-chart-outline"
            title="数据统计中心"
            onPress={() => navigation.navigate("Statistics")}
          />
          <MenuItem
            icon="server-outline"
            title="数据管理中心"
            onPress={() => navigation.navigate("DataManagement")}
          />
          <MenuItem
            icon="flash-outline"
            title="能量权重设置"
            onPress={() => navigation.navigate("TagWeights")}
            isLast={true}
          />
        </View>

        {/* 仓库 · 未分类沉淀 */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>仓库 · 未分类沉淀</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="hourglass-outline"
            title="沉淀周期"
            value={SEDIMENT_OPTIONS.find(o => o.value === sedimentDays)?.label || '永不'}
            hasArrow={true}
            onPress={() => {
              ActionSheetIOS.showActionSheetWithOptions(
                {
                  options: [...SEDIMENT_OPTIONS.map(o => o.label), '取消'],
                  cancelButtonIndex: SEDIMENT_OPTIONS.length,
                  title: '未分类实体沉淀周期',
                  message: '超过设定天数的未分类实体将自动沉淀（隐藏），不会被删除',
                },
                async (idx) => {
                  if (idx < SEDIMENT_OPTIONS.length) {
                    handleSedimentChange(SEDIMENT_OPTIONS[idx].value);
                  }
                }
              );
            }}
          />
          <MenuItem
            icon="leaf-outline"
            title="查看已沉淀实体"
            onPress={() => navigation.navigate('SedimentedItems')}
            isLast={true}
          />
        </View>
        {/* 外观（背景色 + 壁纸） */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>外观</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card, paddingVertical: 16 }]}>

          {/* ====== 全局毛玻璃强度调节 ====== */}
          <GlassSlider
            value={glassIntensity}
            onValueChange={setGlassIntensity}
            leftIcon="contrast-outline"
            rightIcon="contrast"
            label="全局毛玻璃透视度"
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 16, paddingBottom: 16, marginTop: 12 }}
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
                    width: 56,
                    height: 56,
                    borderRadius: 18, // Squircle (方圆之境)
                    borderWidth: isActive ? 2.5 : 1,
                    borderColor: isActive ? wp.colors[1] : '#E0E0E0',
                    padding: 3,
                    overflow: 'hidden',
                  }}>
                    <LinearGradient
                      colors={wp.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: 14,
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

              {/* 🎨 自定义色谱入口 */}
              <TouchableOpacity
                onPress={() => setShowSpectrumPicker(!showSpectrumPicker)}
                style={{ alignItems: 'center', gap: 4 }}
                activeOpacity={0.7}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 18,
                  borderWidth: wallpaper.id === 'custom' ? 2.5 : 1,
                  borderColor: wallpaper.id === 'custom' ? (wallpaper.colors?.[1] || '#007AFF') : '#E0E0E0',
                  padding: 3,
                  overflow: 'hidden',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                  {wallpaper.id === 'custom' ? (
                    <LinearGradient
                      colors={wallpaper.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ width: '100%', height: '100%', borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Ionicons name="color-palette-outline" size={18} color="#FFF" />
                    </LinearGradient>
                  ) : (
                    <Ionicons name="color-palette-outline" size={22} color="#3C3C43" />
                  )}
                </View>
                <Text style={{
                  fontSize: 10,
                  color: wallpaper.id === 'custom' ? '#1C1C1E' : '#9CA3AF',
                  fontWeight: wallpaper.id === 'custom' ? '600' : '400',
                }}>
                  自定义
                </Text>
              </TouchableOpacity>
          </ScrollView>

          {/* 色谱选择器（展开态） */}
          {showSpectrumPicker && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
              <ColorSpectrumPicker
                selectedColor={wallpaper.colors?.[1]}
                onGradientChange={(colors) => setCustomWallpaperColors(colors)}
                onScrollLock={setScrollLocked}
              />
            </View>
          )}
          {/* ====== 统一壁纸选择（点击后选择应用到哪个页面） ====== */}
          <View style={{ flexDirection: 'column', alignItems: 'flex-start', paddingBottom: 20, gap: 16 }}>
            {/* 标题栏单独控制水平 padding对齐外部 */}
            <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 }}>
              <Text style={{ color: COLORS.primaryText, fontSize: 13, fontWeight: '500' }}>页面壁纸</Text>
              {(warehouseWallpaperUri || scheduleWallpaperUri || thoughtsWallpaperUri || graphWallpaperUri) ? (
                <TouchableOpacity
                  onPress={() => {
                    const options = ['仓库页', '规划页', '想法页', '关系图谱', '全部恢复', '取消'];
                    const destructiveButtonIndex = 4;
                    const cancelButtonIndex = 5;
                    ActionSheetIOS.showActionSheetWithOptions(
                      { options, cancelButtonIndex, destructiveButtonIndex, title: '选择恢复哪个页面的壁纸' },
                      (idx) => {
                        if (idx === 0) clearWarehouseWallpaper();
                        else if (idx === 1) clearScheduleWallpaper();
                        else if (idx === 2) clearThoughtsWallpaper();
                        else if (idx === 3) clearGraphWallpaper();
                        else if (idx === 4) { clearWarehouseWallpaper(); clearScheduleWallpaper(); clearThoughtsWallpaper(); clearGraphWallpaper(); }
                      }
                    );
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={{ fontSize: 13, color: '#FF3B30' }}>恢复默认</Text>
                </TouchableOpacity>
              ) : (
                <Text style={{ fontSize: 12, color: COLORS.secondaryText }}>使用默认</Text>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 14, paddingHorizontal: 16 }}
            >
              {OFFICIAL_WALLPAPERS.map((wp) => {
                const resolvedUri = RNImage.resolveAssetSource(wp.src).uri;
                // 判断是否为任一页面所使用的壁纸
                const usedIn = [
                  warehouseWallpaperUri?.includes(wp.id) && '仓',
                  scheduleWallpaperUri?.includes(wp.id) && '规',
                  thoughtsWallpaperUri?.includes(wp.id) && '想',
                  graphWallpaperUri?.includes(wp.id) && '图',
                ].filter(Boolean);
                const isActive = usedIn.length > 0;
                return (
                  <TouchableOpacity
                    key={wp.id}
                    onPress={() => applyWallpaperToPage(resolvedUri)}
                    activeOpacity={0.8}
                    style={{ alignItems: 'center', gap: 6 }}
                  >
                    <View style={{
                      width: 56, height: 84,
                      borderRadius: 12,
                      borderWidth: isActive ? 2.5 : 1,
                      borderColor: isActive ? COLORS.accent : 'rgba(0,0,0,0.08)',
                      padding: 2,
                    }}>
                      <Image
                        source={wp.src}
                        style={{ width: '100%', height: '100%', borderRadius: 9 }}
                        contentFit="cover"
                      />
                      {isActive && (
                        <View style={{
                          position: 'absolute', top: 4, right: 4,
                          backgroundColor: COLORS.accent, borderRadius: 10, padding: 2
                        }}>
                          <Ionicons name="checkmark" size={12} color="#FFF" />
                        </View>
                      )}
                    </View>
                    <Text style={{
                      fontSize: 10,
                      color: isActive ? COLORS.primaryText : COLORS.secondaryText,
                      fontWeight: isActive ? '600' : '400',
                    }}>
                      {wp.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* 相册自定义按钮 */}
              <TouchableOpacity
                onPress={handlePickCustomWallpaper}
                activeOpacity={0.8}
                style={{ alignItems: 'center', gap: 6 }}
              >
                <View style={{
                  width: 56, height: 84,
                  borderRadius: 12,
                  borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)',
                  backgroundColor: COLORS.background,
                  justifyContent: 'center', alignItems: 'center',
                }}>
                  <Ionicons name="image-outline" size={24} color={COLORS.secondaryText} />
                </View>
                <Text style={{ fontSize: 10, color: COLORS.secondaryText }}>从相册</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>

        {/* Apple 同步 */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>Apple 同步</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="calendar-outline"
            title="同步到日历"
            hasSwitch={true}
            hasArrow={false}
            value={syncCalendar}
            onSwitch={handleToggleCalendar}
          />
          <MenuItem
            icon="checkmark-circle-outline"
            title="同步到提醒事项"
            hasSwitch={true}
            hasArrow={false}
            value={syncReminders}
            onSwitch={handleToggleReminders}
          />
          <MenuItem
            icon="download-outline"
            title="从日历导入到 App"
            onPress={handleImportFromCalendar}
          />
          <MenuItem
            icon="push-outline"
            title="导出行动到日历"
            onPress={handleExportToCalendar}
            isLast={true}
          />
        </View>

        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeaderText, { color: COLORS.secondaryText }]}>显示模式</Text>
        </View>
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <MenuItem
            icon="moon-outline"
            title="深色模式 (Dark Mode)"
            hasSwitch={true}
            hasArrow={false}
            value={isDarkMode}
            onSwitch={toggleTheme}
            isLast={true}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F5F9",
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
    borderRadius: 20, // 方圆之境：提升外轮廓圆润度
    marginBottom: 24,
    overflow: 'hidden',
  },
  sectionHeaderContainer: {
    marginLeft: 16,
    marginBottom: 8,
    marginTop: 12,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  menuItemWrapper: {
    width: '100%',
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
    textAlign: 'center',
  },
  shadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  menuTitle: {
    fontSize: 16,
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
