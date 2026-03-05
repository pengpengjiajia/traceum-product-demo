/**
 * App.js - 应用入口
 * 
 * 职责：
 * 1. 加载自定义字体
 * 2. 设置全局默认字体
 * 3. 包裹 ThemeProvider
 * 4. 渲染 AppNavigator（所有导航逻辑在那边）
 * 
 * 这个文件应该始终保持简洁，不超过 50 行。
 */
import React from 'react';
import { LogBox } from 'react-native';

// 忽略已知安全的警告：
// 1. onSave/onDelete 函数通过 route.params 传递，因为 App 不使用 state persistence，所以不影响功能
// 2. SafeAreaView 在第三方依赖中可能仍触发，此处屏蔽
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
]);
import {
  useFonts,
  NotoSerifSC_700Bold,
} from '@expo-google-fonts/noto-serif-sc';

import { ThemeProvider } from '@shared/context/ThemeContext';
import { WallpaperProvider } from '@shared/context/WallpaperContext';
import AppNavigator from './src/navigation/AppNavigator';

// --- 全局字体设置 ---
// 方案B：系统字体为主（iOS苹方/Android Roboto），不覆盖默认字体
// NotoSerifSC_700Bold 仅在需要「命名即觉知」的标题处通过 fontFamily 指定

export default function App() {
  // 只加载衬线体粗体（标题点缀用）
  let [fontsLoaded] = useFonts({
    NotoSerifSC_700Bold,
  });

  // 字体没加载完之前不渲染任何内容
  if (!fontsLoaded) {
    return null;
  }

  // 入口只做三件事：主题 Provider → 手势根容器 → 导航
  return (
    <ThemeProvider>
      <WallpaperProvider>
        <AppNavigator />
      </WallpaperProvider>
    </ThemeProvider>
  );
}
