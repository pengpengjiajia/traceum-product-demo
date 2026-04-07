import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'user_wallpaper_id';
const SCHEDULE_WALLPAPER_KEY = 'schedule_wallpaper_uri';
const WAREHOUSE_WALLPAPER_KEY = 'warehouse_wallpaper_uri';
const THOUGHTS_WALLPAPER_KEY = 'thoughts_wallpaper_uri';
const GRAPH_WALLPAPER_KEY = 'graph_wallpaper_uri';
const CUSTOM_COLORS_KEY = 'custom_wallpaper_colors';

/**
 * hex → 感知亮度 (0 = 纯黑, 1 = 纯白)
 * 使用 sRGB 相对亮度公式（WCAG 2.0）
 */
function hexToLuminance(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16) / 255;
    const g = parseInt(h.substring(2, 4), 16) / 255;
    const b = parseInt(h.substring(4, 6), 16) / 255;
    // sRGB 线性化
    const toLinear = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** 根据渐变色数组判断是否为暗色壁纸（平均亮度 < 0.45） */
function isColorsDark(colors) {
    if (!colors || colors.length === 0) return false;
    const avg = colors.reduce((sum, c) => sum + hexToLuminance(c), 0) / colors.length;
    return avg < 0.45;
}

// 预设壁纸列表（背景色）
export const WALLPAPERS = [
    { id: 'default_blue', name: '默认淡蓝', colors: ['#EEF2FF', '#E0E7FF', '#C7D2FE'] },
    { id: 'warm_sunset', name: '暖霞', colors: ['#FFF1EB', '#FCE4EC', '#F8BBD0'] },
    { id: 'mint_fresh', name: '薄荷', colors: ['#E0F7FA', '#E8F5E9', '#C8E6C9'] },
    { id: 'dream_purple', name: '梦幻紫', colors: ['#F3E5F5', '#E8DAEF', '#D1C4E9'] },
    { id: 'deep_ocean', name: '星空', colors: ['#E8EAF6', '#C5CAE9', '#9FA8DA'] },
    { id: 'pure_white', name: '纯白', colors: ['#FFFFFF', '#F4F5F9', '#F4F5F9'] },
    { id: 'dark_charcoal', name: '深邃', colors: ['#1C1C1E', '#1C1C1E', '#3A3A3C'] },
];

export const WallpaperContext = createContext(null);

// 通用壁纸 state 工厂
function usePageWallpaper(storageKey) {
    const [uri, setUriState] = useState(null);

    const load = async () => {
        try {
            const saved = await AsyncStorage.getItem(storageKey);
            if (saved) setUriState(saved);
        } catch (e) { /* ignore */ }
    };

    const set = async (newUri) => {
        setUriState(newUri);
        try { await AsyncStorage.setItem(storageKey, newUri); } catch (e) { /* ignore */ }
    };

    const clear = async () => {
        setUriState(null);
        try { await AsyncStorage.removeItem(storageKey); } catch (e) { /* ignore */ }
    };

    return { uri, load, set, clear };
}

const GLASS_INTENSITY_KEY = 'user_glass_intensity';

export function WallpaperProvider({ children }) {
    const [wallpaperId, setWallpaperId] = useState('default_blue');
    const [glassIntensity, setGlassIntensityState] = useState(75); // 默认 75 毛玻璃强度
    const [customColors, setCustomColorsState] = useState(null); // 自定义渐变色
    const schedule = usePageWallpaper(SCHEDULE_WALLPAPER_KEY);
    const warehouse = usePageWallpaper(WAREHOUSE_WALLPAPER_KEY);
    const thoughts = usePageWallpaper(THOUGHTS_WALLPAPER_KEY);
    const graph = usePageWallpaper(GRAPH_WALLPAPER_KEY);

    useEffect(() => {
        (async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved && (WALLPAPERS.find(w => w.id === saved) || saved === 'custom')) {
                    setWallpaperId(saved);
                }
                const savedIntensity = await AsyncStorage.getItem(GLASS_INTENSITY_KEY);
                if (savedIntensity !== null) {
                    setGlassIntensityState(parseInt(savedIntensity, 10));
                }
                const savedCustom = await AsyncStorage.getItem(CUSTOM_COLORS_KEY);
                if (savedCustom) {
                    setCustomColorsState(JSON.parse(savedCustom));
                }
            } catch (e) { /* ignore */ }
            schedule.load();
            warehouse.load();
            thoughts.load();
            graph.load();
        })();
    }, []);

    const setWallpaper = async (id) => {
        setWallpaperId(id);
        try { await AsyncStorage.setItem(STORAGE_KEY, id); } catch (e) { /* ignore */ }
    };

    const setCustomWallpaperColors = async (colors) => {
        setCustomColorsState(colors);
        setWallpaperId('custom');
        try {
            await AsyncStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(colors));
            await AsyncStorage.setItem(STORAGE_KEY, 'custom');
        } catch (e) { /* ignore */ }
    };

    const setGlassIntensity = async (intensity) => {
        setGlassIntensityState(intensity);
        try { await AsyncStorage.setItem(GLASS_INTENSITY_KEY, intensity.toString()); } catch (e) { /* ignore */ }
    };

    const wallpaper = wallpaperId === 'custom' && customColors
        ? { id: 'custom', name: '自定义', colors: customColors }
        : (WALLPAPERS.find(w => w.id === wallpaperId) || WALLPAPERS[0]);

    // ── 壁纸明暗侦测 ──
    const isWallpaperDark = isColorsDark(wallpaper.colors);

    /**
     * 判断指定页面是否为暗色背景
     * 规则：有独立照片壁纸 → 视为暗色（照片经过模糊平均偏暗），否则跟随主壁纸渐变色亮度
     * page: 'warehouse' | 'schedule' | 'thoughts' | 'graph'
     */
    const isPageDark = (page) => {
        const pageUriMap = {
            warehouse: warehouse.uri,
            schedule: schedule.uri,
            thoughts: thoughts.uri,
            graph: graph.uri,
        };
        // 有独立照片壁纸 → 暗色
        if (pageUriMap[page]) return true;
        // 跟随主渐变壁纸亮度
        return isWallpaperDark;
    };

    return (
        <WallpaperContext.Provider value={{
            wallpaper, setWallpaper, WALLPAPERS,
            customWallpaperColors: customColors, setCustomWallpaperColors,
            glassIntensity, setGlassIntensity,
            isWallpaperDark, isPageDark,
            scheduleWallpaperUri: schedule.uri, setScheduleWallpaper: schedule.set, clearScheduleWallpaper: schedule.clear,
            warehouseWallpaperUri: warehouse.uri, setWarehouseWallpaper: warehouse.set, clearWarehouseWallpaper: warehouse.clear,
            thoughtsWallpaperUri: thoughts.uri, setThoughtsWallpaper: thoughts.set, clearThoughtsWallpaper: thoughts.clear,
            graphWallpaperUri: graph.uri, setGraphWallpaper: graph.set, clearGraphWallpaper: graph.clear,
        }}>
            {children}
        </WallpaperContext.Provider>
    );
}

export function useWallpaper() {
    const ctx = useContext(WallpaperContext);
    if (!ctx) throw new Error('useWallpaper must be used inside WallpaperProvider');
    return ctx;
}
