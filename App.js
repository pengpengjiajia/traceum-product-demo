/**
 * App.js - 应用入口
 *
 * 职责：
 * 1. 包裹 ThemeProvider / WallpaperProvider
 * 2. 等待数据库 schema 初始化完成
 * 3. 渲染 AppNavigator（所有导航逻辑在那边）
 * 4. 挂载全局平台弹窗 Host
 *
 * 这个文件应该始终保持简洁，不超过 50 行。
 */
import React from 'react';

import { LanguageProvider } from '@shared/i18n';
import { ThemeProvider } from '@shared/context/ThemeContext';
import { WallpaperProvider } from '@shared/context/WallpaperContext';
import PlatformDialogHost from '@shared/components/ui/PlatformDialogHost';
import { configureTypographyDefaults } from '@shared/platform/configureTypographyDefaults';
import DatabaseReadyGate from './src/app/DatabaseReadyGate';
import AppNavigator from './src/navigation/AppNavigator';

configureTypographyDefaults();

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <WallpaperProvider>
          <DatabaseReadyGate>
            <AppNavigator />
            <PlatformDialogHost />
          </DatabaseReadyGate>
        </WallpaperProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
