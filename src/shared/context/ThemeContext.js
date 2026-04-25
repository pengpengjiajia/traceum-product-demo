import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- Color Palettes ---

// Original "Morandi/Light" Palette
export const LightTheme = {
    dark: false,
    colors: {
        background: '#F4F5F9',
        card: '#FFFFFF',
        primaryText: '#1C1C1E',
        secondaryText: '#8E8E93',
        accent: '#8E8E93',
        accentBg: '#E1F0FF',
        line: '#E5E5EA',
        inputBg: '#F4F5F9',
        delete: '#FF3B30',
        edit: '#1C1C1E',
        success: '#3C3C43',
        // Navigation
        tabBarActive: '#8E8E93',
        tabBarInactive: '#8E8E93',
        headerBackground: '#FFFFFF',
        headerText: '#1C1C1E',
    }
};

// "Deep Night" Palette
export const DarkTheme = {
    dark: true,
    colors: {
        background: '#1C1C1E', // iOS System Dark Background
        card: '#1C1C1E',       // iOS System Dark Secondary Background
        primaryText: '#E5E5EA', // Light Text
        secondaryText: '#8E8E93', // Grey Text
        accent: '#64D2FF',      // Brighter Blue for Dark Mode
        accentBg: '#3A3A3C',    // Darker Accumulator
        line: '#38383A',        // Dark Separator
        inputBg: '#3A3A3C',     // Dark Input
        delete: '#FF453A',      // Dark Mode Red
        edit: '#E5E5EA',        // Dark Mode: use primary text
        success: '#EBEBF5',     // Dark Mode: use icon color
        // Navigation
        tabBarActive: '#64D2FF',
        tabBarInactive: '#8E8E93',
        headerBackground: '#1C1C1E',
        headerText: '#E5E5EA',
    }
};

const ThemeContext = createContext({
    isDarkMode: false,
    theme: LightTheme,
    toggleTheme: () => { },
});

const THEME_PREFERENCE_KEY = 'user_theme_preference';
const THEME_PREFERENCE_SOURCE_KEY = 'user_theme_preference_source';
const THEME_PREFERENCE_SOURCE_EXPLICIT = 'explicit';
const THEME_PREFERENCE_SOURCE_BASELINE = 'baseline_v2';

export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(false);

    // 当前产品以浅色为基线；旧版本“跟随系统”遗留值在首次启动时统一迁回浅色。
    const loadTheme = useCallback(async () => {
        try {
            const [savedTheme, savedSource] = await Promise.all([
                AsyncStorage.getItem(THEME_PREFERENCE_KEY),
                AsyncStorage.getItem(THEME_PREFERENCE_SOURCE_KEY),
            ]);

            if (
                savedSource === THEME_PREFERENCE_SOURCE_EXPLICIT &&
                (savedTheme === 'dark' || savedTheme === 'light')
            ) {
                setIsDarkMode(savedTheme === 'dark');
                return;
            }

            setIsDarkMode(false);

            if (
                savedTheme !== 'light' ||
                savedSource !== THEME_PREFERENCE_SOURCE_BASELINE
            ) {
                await AsyncStorage.multiSet([
                    [THEME_PREFERENCE_KEY, 'light'],
                    [THEME_PREFERENCE_SOURCE_KEY, THEME_PREFERENCE_SOURCE_BASELINE],
                ]);
            }
        } catch (e) {
            console.warn('Failed to load theme', e);
            setIsDarkMode(false);
        }
    }, []);

    useEffect(() => {
        loadTheme();
    }, [loadTheme]);

    const toggleTheme = async () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        try {
            await AsyncStorage.multiSet([
                [THEME_PREFERENCE_KEY, newMode ? 'dark' : 'light'],
                [THEME_PREFERENCE_SOURCE_KEY, THEME_PREFERENCE_SOURCE_EXPLICIT],
            ]);
        } catch (e) {
            console.warn('Failed to save theme', e);
        }
    };

    const theme = isDarkMode ? DarkTheme : LightTheme;

    return (
        <ThemeContext.Provider value={{ isDarkMode, theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
