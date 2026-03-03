import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'user_wallpaper_id';

// 预设壁纸列表
export const WALLPAPERS = [
    {
        id: 'default_blue',
        name: '默认淡蓝',
        colors: ['#EEF2FF', '#E0E7FF', '#C7D2FE'],
    },
    {
        id: 'warm_sunset',
        name: '暖霞',
        colors: ['#FFF1EB', '#FCE4EC', '#F8BBD0'],
    },
    {
        id: 'mint_fresh',
        name: '薄荷',
        colors: ['#E0F7FA', '#E8F5E9', '#C8E6C9'],
    },
    {
        id: 'dream_purple',
        name: '梦幻紫',
        colors: ['#F3E5F5', '#E8DAEF', '#D1C4E9'],
    },
    {
        id: 'deep_ocean',
        name: '星空',
        colors: ['#E8EAF6', '#C5CAE9', '#9FA8DA'],
    },
    {
        id: 'pure_white',
        name: '纯白',
        colors: ['#FFFFFF', '#F9F9F9', '#F2F2F7'],
    },
    {
        id: 'dark_charcoal',
        name: '深邃',
        colors: ['#1C1C1E', '#2C2C2E', '#3A3A3C'],
    },
];

const WallpaperContext = createContext(null);

export function WallpaperProvider({ children }) {
    const [wallpaperId, setWallpaperId] = useState('default_blue');

    useEffect(() => {
        (async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved && WALLPAPERS.find(w => w.id === saved)) {
                    setWallpaperId(saved);
                }
            } catch (e) {
                console.error('加载壁纸偏好失败:', e);
            }
        })();
    }, []);

    const setWallpaper = async (id) => {
        setWallpaperId(id);
        try {
            await AsyncStorage.setItem(STORAGE_KEY, id);
        } catch (e) {
            console.error('保存壁纸偏好失败:', e);
        }
    };

    const wallpaper = WALLPAPERS.find(w => w.id === wallpaperId) || WALLPAPERS[0];

    return (
        <WallpaperContext.Provider value={{ wallpaper, setWallpaper, WALLPAPERS }}>
            {children}
        </WallpaperContext.Provider>
    );
}

export function useWallpaper() {
    const ctx = useContext(WallpaperContext);
    if (!ctx) throw new Error('useWallpaper must be used inside WallpaperProvider');
    return ctx;
}
