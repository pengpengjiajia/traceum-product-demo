import React, { createContext, useState, useEffect, useContext } from 'react';
import { useColorScheme } from 'react-native';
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

export const ThemeProvider = ({ children }) => {
    const systemScheme = useColorScheme();
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Load saved theme on mount
    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem('user_theme_preference');
            if (savedTheme !== null) {
                setIsDarkMode(savedTheme === 'dark');
            } else {
                // Default to system preference if no save
                setIsDarkMode(systemScheme === 'dark');
            }
        } catch (e) {
            console.warn('Failed to load theme', e);
        }
    };

    const toggleTheme = async () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        try {
            await AsyncStorage.setItem('user_theme_preference', newMode ? 'dark' : 'light');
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
