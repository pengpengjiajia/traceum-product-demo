/**
 * useAdaptiveColors — 基于 App 主题与当前壁纸明暗的统一色系 Hook
 *
 * isDark = true 的条件：
 *   1. 用户显式切到了深色模式（theme.dark）
 *   2. 当前全局主题壁纸为暗色（isWallpaperDark / isPageDark）
 *   满足任一即为 dark。
 *
 * 当前产品以浅色为默认基线，不再自动跟随系统深色。
 */

import { useMemo } from "react";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { useTheme } from "@shared/context/ThemeContext";

export default function useAdaptiveColors(page) {
  const { isPageDark, isWallpaperDark } = useWallpaper();
  const { theme } = useTheme();

  // ★ 显式深色模式 OR 壁纸暗色 → isDark
  const wallpaperDark = page ? isPageDark(page) : isWallpaperDark;
  const isDark = theme.dark || wallpaperDark;

  return useMemo(
    () => ({
      isDark,

      // ── 文字 ──
      text1: isDark ? "#F4F5F9" : "#1C1C1E", // 主标题
      text2: isDark ? "#8E8E93" : "#8E8E93", // 次级灰
      text3: isDark ? "#8E8E93" : "#C7C7CC", // 三级提示
      text4: isDark ? "#48484A" : "#E5E5EA", // 最弱占位

      // ── 卡片 / 表面 ──
      cardBg: isDark ? "rgba(255,255,255,0.06)" : "#FFFFFF",
      glassBg: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.4)",
      cardBorder: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.04)",
      divider: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",

      // ── 阴影 ──
      shadow: isDark ? "#000000" : "#002B5B",
      shadowOpacity: isDark ? 0.25 : 0.06,

      // ── 模糊 / 状态栏 ──
      tint: isDark ? "dark" : "light",
      bar: isDark ? "light-content" : "dark-content",

      // ── 图标 ──
      icon1: isDark ? "#E5E5EA" : "#3C3C43", // 主图标
      icon2: isDark ? "#8E8E93" : "#8E8E93", // 次级图标

      // ── 页面背景 ──
      pageBg: isDark ? "#1C1C1E" : "#F4F5F9",
      modalBg: isDark ? "#1C1C1E" : "#FFFFFF",
      inputBg: isDark ? "#3A3A3C" : "#F4F5F9",
      sectionBg: isDark ? "#1C1C1E" : "#F4F5F9",
    }),
    [isDark],
  );
}
