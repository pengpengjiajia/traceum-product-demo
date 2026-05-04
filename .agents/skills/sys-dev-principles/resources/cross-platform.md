# 跨平台兼容性

## 🔴 目标：iOS + Android 双平台

## 平台能力真相源

- 新增平台差异时，先写入 `src/shared/platform/platformCapabilities.js`
- 业务层 / 页面层只读取 capability，不到处散写 `Platform.OS`
- 不支持的平台能力，必须在 UI 层隐藏或显式降级；禁止暴露伪入口
- 若问题本质属于平台差异，优先修 `shared/platform` / `shared/services` / 平台壳层；禁止先去共享页面热补丁

## 更严格的分层门禁

- 自动加载 skill：`sys-platform-layering`
- 架构总图：`docs/platform/platform_layering_plan_2026-04-21.md`
- 改动门禁：`docs/platform/platform_change_control_standard_2026-04-21.md`

必须遵守：

1. `features/` 共享页面禁止新增业务性的 `Platform.OS`
2. 平台问题先判定属于 capability / input / material / distribution 哪一类
3. 平台问题先判层：shared、adapter、platform-file，不能直接在页面层补丁
4. 只有手势、毛玻璃材质、键盘附件、系统桥这些高风险模块允许拆 `.ios/.android`
5. 默认禁止复制整页 `.ios.js` / `.android.js`

### 禁止使用的 iOS-only API

| ❌ 禁止 | ✅ 替代方案 |
|---------|-----------| 
| `presentation: 'formSheet'` | RN `Modal` + `Animated` 底部弹出 |
| `sheetAllowedDetents` / `sheetGrabberVisible` | 自建抓取手柄 + 动画高度 |
| RN `Modal presentationStyle="pageSheet/fullScreen"` | 直接使用跨平台 `Modal` 默认合同 |
| `UIBlurEffect` 原生调用 | `expo-blur`（Android 部分降级） |
| iOS-only `ActionSheetIOS` | RN `Alert` 或自建 ActionSheet |
| 页面内散落的 `Platform.OS` 功能判断 | 统一 capability 真相源 + UI 隐藏/降级 |

## 禁止模式

- 禁止为了修 Android 直接改共享页面的业务结构
- 禁止为了修 iOS 再长一套独立入口或第二个按钮
- 禁止把平台差异扩散到数据模型、保存链路、删除语义
- 禁止没有退出条件的临时平台补丁

## Modal 合同

- Native Stack 详情页弹出统一走 `src/shared/platform/modalContracts.js`
- 禁止在业务路由里重复散写 `formSheet`、`sheet*`、`pageSheet`
- 若需要“像 sheet 一样”的体验，先保证双端都能运行，再考虑局部视觉增强；运行时合同优先于 iOS 质感

## Android 本地构建合同

- 本地 Android 收口顺序固定为：
  1. `npm run prebuild:android`
  2. `npm run doctor:android-local`
  3. `npm run build:android:local-debug`
- `doctor:android-local` 必须确认 JDK、SDK、platforms、build-tools、NDK、CMake、adb 都已齐备
- debug APK 真相路径固定为：
  - `android/app/build/outputs/apk/debug/app-debug.apk`
- 如果 APK 已生成但 `adb devices` 没有连接设备，这属于**设备证据缺口**，不是仓库代码失败
- 远端 preview 仍走 `npm run build:android:preview`；若被 Expo 登录或 `EXPO_TOKEN` 阻塞，要明确记录为**分发环境缺口**

### 安全可用的跨平台技术

| ✅ 安全 | 说明 |
|---------|------|
| `react-native-svg` | 纯 JS SVG 渲染 |
| `d3-force` | 纯 JS 计算库 |
| `expo-haptics` | Android 自动降级为系统振动 |
| `react-native-gesture-handler` | 跨平台手势 |
| RN `Modal` + `Animated` | 原生跨平台弹出层 |
| `react-native-safe-area-context` | 跨平台安全区 |

## BlurView 使用边界

- `expo-blur` 只适合**稀疏的系统级悬浮控件**：如圆形返回按钮、悬浮加号、顶部动作胶囊。
- Android 上**禁止**在高密度内容层批量挂 BlurView：例如白板几十张 thought 卡片、瀑布流卡片列表、长时间常驻的大面积内容面板。
- 这类场景必须降级成静态 `surface + wash` 材质；否则即使 iOS 正常，Android 真机也可能出现卡顿、黑屏或直接闪退。

## 大画布 SVG 边界

- Android 上禁止把 `react-native-svg` 的大尺寸 `Pattern/Rect` 当成整张无限画布背景。
- 典型危险写法：`3000×3000` 的 `<Svg>` 点阵背景再叠加 `ScrollView` 缩放。
- 这类实现会在 Android 绘制阶段放大成超大 bitmap，触发 `Canvas: trying to draw too large bitmap`。
- 允许保留的 SVG 场景：局部连线、小范围预览、局部图标；**不允许**整张白板背景级别的 SVG 点阵。
