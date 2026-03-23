/**
 * useAdaptiveColors — 壁纸 + 系统深色模式统一自适应色系 Hook
 *
 * isDark = true 的条件：
 *   1. 系统深色模式开启（theme.dark）
 *   2. 当前页有暗色壁纸（isPageDark）
 *   满足任一即为 dark。
 *
 * 用法：
 *   const ac = useAdaptiveColors('schedule');
 *   <Text style={{ color: ac.text1 }}>标题</Text>
 *   <BlurView tint={ac.tint} />
 *
 * page 参数会检查该页是否有独立照片壁纸，
 * 省略 page 则退回全局壁纸明暗判断。
 */

import { useMemo } from 'react';
import { useWallpaper } from '@shared/context/WallpaperContext';
import { useTheme } from '@shared/context/ThemeContext';

export default function useAdaptiveColors(page) {
    const { isPageDark, isWallpaperDark } = useWallpaper();
    const { theme } = useTheme();

    // ★ 系统深色模式 OR 壁纸暗色 → isDark
    const wallpaperDark = page ? isPageDark(page) : isWallpaperDark;
    const isDark = theme.dark || wallpaperDark;

    return useMemo(() => ({
        isDark,

        // ── 文字 ──
        text1: isDark ? '#F5F5F7' : '#1C1C1E',     // 主标题
        text2: isDark ? '#AEAEB2' : '#8E8E93',     // 次级灰
        text3: isDark ? '#636366' : '#C7C7CC',     // 三级提示
        text4: isDark ? '#48484A' : '#D1D1D6',     // 最弱占位

        // ── 卡片 / 表面 ──
        cardBg: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
        glassBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.4)',
        cardBorder: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.04)',
        divider: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',

        // ── 阴影 ──
        shadow: isDark ? '#000000' : '#002B5B',
        shadowOpacity: isDark ? 0.25 : 0.08,

        // ── 模糊 / 状态栏 ──
        tint: isDark ? 'dark' : 'light',
        bar: isDark ? 'light-content' : 'dark-content',

        // ── 图标 ──
        icon1: isDark ? '#E5E5EA' : '#3C3C43',     // 主图标
        icon2: isDark ? '#8E8E93' : '#AEAEB2',     // 次级图标

        // ── 页面背景 ──
        pageBg: isDark ? '#1C1C1E' : '#F4F5F9',
        modalBg: isDark ? '#2C2C2E' : '#FFFFFF',
        inputBg: isDark ? '#3A3A3C' : '#F2F2F7',
        sectionBg: isDark ? '#1C1C1E' : '#F9F9F9',
    }), [isDark]);
}
