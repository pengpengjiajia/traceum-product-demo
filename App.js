/**
 * App.js - 应用入口
 * 
 * 职责：
 * 1. 加载自定义字体（本地 .ttf，仅 NotoSerifSC_700Bold）
 * 2. 设置全局默认字体
 * 3. 包裹 ThemeProvider
 * 4. 渲染 AppNavigator（所有导航逻辑在那边）
 * 
 * 这个文件应该始终保持简洁，不超过 50 行。
 */
import React, { useState, useEffect } from 'react';
import { LogBox } from 'react-native';
import * as Font from 'expo-font';

// 忽略已知安全的警告：
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
]);

import { ThemeProvider } from '@shared/context/ThemeContext';
import { WallpaperProvider } from '@shared/context/WallpaperContext';
import ErrorBoundary from '@shared/components/ui/ErrorBoundary';
import AppNavigator from './src/navigation/AppNavigator';

// --- 全局字体设置 ---
// 仅加载一个字重的本地 .ttf（~14MB），替代 @expo-google-fonts 整包（8字重 ~112MB）
// NotoSerifSC_700Bold 仅在需要「命名即觉知」的标题处通过 fontFamily 指定

export default function App() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    Font.loadAsync({
      NotoSerifSC_700Bold: require('./assets/fonts/NotoSerifSC_700Bold.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <WallpaperProvider>
          <AppNavigator />
        </WallpaperProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
