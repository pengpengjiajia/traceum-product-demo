import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "user_wallpaper_id";
const STORAGE_SOURCE_KEY = "user_wallpaper_source";
const CUSTOM_COLORS_KEY = "custom_wallpaper_colors";
const DEFAULT_WALLPAPER_ID = "pure_white";
const WALLPAPER_SOURCE_EXPLICIT = "explicit";
const WALLPAPER_SOURCE_BASELINE = "baseline_v2";
const LEGACY_REMOVED_KEYS = [
  "schedule_wallpaper_uri",
  "warehouse_wallpaper_uri",
  "thoughts_wallpaper_uri",
  "graph_wallpaper_uri",
  "user_glass_intensity",
];

/**
 * hex → 感知亮度 (0 = 纯黑, 1 = 纯白)
 * 使用 sRGB 相对亮度公式（WCAG 2.0）
 */
function hexToLuminance(hex) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  // sRGB 线性化
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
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
  { id: "default_blue", name: "默认淡蓝", colors: ["#EEF2FF", "#E0E7FF", "#C7D2FE"] },
  { id: "warm_sunset", name: "暖霞", colors: ["#FFF1EB", "#FCE4EC", "#F8BBD0"] },
  { id: "mint_fresh", name: "薄荷", colors: ["#E0F7FA", "#E8F5E9", "#C8E6C9"] },
  { id: "dream_purple", name: "梦幻紫", colors: ["#F3E5F5", "#E8DAEF", "#D1C4E9"] },
  { id: "deep_ocean", name: "星空", colors: ["#E8EAF6", "#C5CAE9", "#9FA8DA"] },
  { id: "pure_white", name: "纯白", colors: ["#F4F5F9", "#F4F5F9", "#F4F5F9"] },
  { id: "dark_charcoal", name: "深邃", colors: ["#1C1C1E", "#1C1C1E", "#3A3A3C"] },
];

export const WallpaperContext = createContext(null);

export function WallpaperProvider({ children }) {
  const [wallpaperId, setWallpaperId] = useState(DEFAULT_WALLPAPER_ID);
  const [customColors, setCustomColorsState] = useState(null); // 自定义渐变色

  useEffect(() => {
    (async () => {
      try {
        const [saved, savedSource, savedCustom] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(STORAGE_SOURCE_KEY),
          AsyncStorage.getItem(CUSTOM_COLORS_KEY),
        ]);
        if (savedCustom) {
          setCustomColorsState(JSON.parse(savedCustom));
        }

        const hasKnownSavedWallpaper =
          !!saved && (WALLPAPERS.find((w) => w.id === saved) || saved === "custom");
        const inferredExplicitSelection =
          saved === "custom"
            ? !!savedCustom
            : !!saved && saved !== "default_blue" && saved !== DEFAULT_WALLPAPER_ID;

        if (
          hasKnownSavedWallpaper &&
          (savedSource === WALLPAPER_SOURCE_EXPLICIT || inferredExplicitSelection)
        ) {
          setWallpaperId(saved);
        } else {
          setWallpaperId(DEFAULT_WALLPAPER_ID);
          await AsyncStorage.multiSet([
            [STORAGE_KEY, DEFAULT_WALLPAPER_ID],
            [STORAGE_SOURCE_KEY, WALLPAPER_SOURCE_BASELINE],
          ]);
        }

        await AsyncStorage.multiRemove(LEGACY_REMOVED_KEYS);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const setWallpaper = async (id) => {
    setWallpaperId(id);
    try {
      await AsyncStorage.multiSet([
        [STORAGE_KEY, id],
        [STORAGE_SOURCE_KEY, WALLPAPER_SOURCE_EXPLICIT],
      ]);
    } catch {
      /* ignore */
    }
  };

  const setCustomWallpaperColors = async (colors) => {
    setCustomColorsState(colors);
    setWallpaperId("custom");
    try {
      await AsyncStorage.multiSet([
        [CUSTOM_COLORS_KEY, JSON.stringify(colors)],
        [STORAGE_KEY, "custom"],
        [STORAGE_SOURCE_KEY, WALLPAPER_SOURCE_EXPLICIT],
      ]);
    } catch {
      /* ignore */
    }
  };

  const wallpaper =
    wallpaperId === "custom" && customColors
      ? { id: "custom", name: "自定义", colors: customColors }
      : WALLPAPERS.find((w) => w.id === wallpaperId) ||
        WALLPAPERS.find((w) => w.id === DEFAULT_WALLPAPER_ID);

  // ── 壁纸明暗侦测 ──
  const isWallpaperDark = isColorsDark(wallpaper.colors);

  // 兼容旧调用：页面级壁纸已移除，页面明暗统一跟随全局主题壁纸。
  const isPageDark = useCallback(() => isWallpaperDark, [isWallpaperDark]);

  return (
    <WallpaperContext.Provider
      value={{
        wallpaper,
        setWallpaper,
        WALLPAPERS,
        customWallpaperColors: customColors,
        setCustomWallpaperColors,
        isWallpaperDark,
        isPageDark,
      }}
    >
      {children}
    </WallpaperContext.Provider>
  );
}

export function useWallpaper() {
  const ctx = useContext(WallpaperContext);
  if (!ctx) throw new Error("useWallpaper must be used inside WallpaperProvider");
  return ctx;
}
