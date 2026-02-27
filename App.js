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
import { Text, TextInput } from 'react-native';
import {
  useFonts,
  NotoSerifSC_400Regular,
  NotoSerifSC_700Bold,
} from '@expo-google-fonts/noto-serif-sc';
import {
  useFonts as useSansFonts,
  NotoSansSC_400Regular,
} from '@expo-google-fonts/noto-sans-sc';

import { ThemeProvider } from '@shared/context/ThemeContext';
import AppNavigator from './src/navigation/AppNavigator';

// --- 全局字体设置 ---
// 覆盖 React Native 默认字体，统一使用思源黑体（常规体）
if (!Text.defaultProps) Text.defaultProps = {};
Text.defaultProps.style = [{ fontFamily: 'NotoSansSC_400Regular' }];

if (!TextInput.defaultProps) TextInput.defaultProps = {};
TextInput.defaultProps.style = [{ fontFamily: 'NotoSansSC_400Regular' }];

export default function App() {
  // 加载两组字体：衬线体（标题用）和无衬线体（正文用）
  let [fontsLoaded] = useFonts({
    NotoSerifSC_400Regular,
    NotoSerifSC_700Bold,
  });

  let [fontsLoadedSans] = useSansFonts({
    NotoSansSC_400Regular,
  });

  // 字体没加载完之前不渲染任何内容
  if (!fontsLoaded || !fontsLoadedSans) {
    return null;
  }

  // 入口只做三件事：主题 Provider → 手势根容器 → 导航
  return (
    <ThemeProvider>
      <AppNavigator />
    </ThemeProvider>
  );
}
