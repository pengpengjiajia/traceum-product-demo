# 跨平台兼容性

## 🔴 目标：iOS + Android 双平台

### 禁止使用的 iOS-only API

| ❌ 禁止 | ✅ 替代方案 |
|---------|-----------| 
| `presentation: 'formSheet'` | RN `Modal` + `Animated` 底部弹出 |
| `sheetAllowedDetents` / `sheetGrabberVisible` | 自建抓取手柄 + 动画高度 |
| `UIBlurEffect` 原生调用 | `expo-blur`（Android 部分降级） |
| iOS-only `ActionSheetIOS` | RN `Alert` 或自建 ActionSheet |

### 安全可用的跨平台技术

| ✅ 安全 | 说明 |
|---------|------|
| `react-native-svg` | 纯 JS SVG 渲染 |
| `d3-force` | 纯 JS 计算库 |
| `expo-haptics` | Android 自动降级为系统振动 |
| `react-native-gesture-handler` | 跨平台手势 |
| RN `Modal` + `Animated` | 原生跨平台弹出层 |
| `react-native-safe-area-context` | 跨平台安全区 |
