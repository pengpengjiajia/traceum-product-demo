---
name: sys-platform-layering
description: Traceum 跨平台分层与改动门禁 — 涉及 Android/iOS 差异、Platform.OS、.ios/.android 分文件、平台兼容、平台构建或双端一致性修改时必须参照
depends: [sys-dev-principles, sys-ui-design, sys-gesture-principles]
---

# 跨平台分层与改动门禁

> **定位**：处理一个问题：双端差异应该落在哪一层修，怎样修，才不会修 Android 伤 iOS，或者修 iOS 伤 Android。

## 触发条件

出现以下任一关键词或工作场景时，必须加载本 skill：

- Android / iOS / 双端 / 跨平台 / parity
- `Platform.OS`
- `.ios.js` / `.android.js`
- Expo export / Android build / 安装包 / adb / 原生权限
- 白板手势双端不一致
- 毛玻璃 / BlurView / fallback / dense blur
- 键盘附件栏 / InputAccessoryView / Android 键盘工具栏

## 一句话原则

**一个仓库，一个共享产品层，一个平台适配层，少量高风险模块做平台分文件。**

禁止把平台问题直接修成页面补丁，禁止把共享产品层复制成两套。

## 当前发布窗口口径

若当前任务处在 **iOS-first 发布窗口**，默认额外遵守下面 4 条：

1. **iOS 是产品母版，shared 是业务真相**
2. **Android 问题默认不阻塞 iOS 主线**
3. **Android 修复只允许落在 adapter / hook / platform-file / native-distribution**
4. **禁止为了 Android 改共享页面编排或降低 iOS 体验**

当前发布窗口真相源：

- `docs/release/ios_release_master_plan.md`
- `docs/release/ios_release_gate_checklist.md`
- `docs/release/ios_master_surface_contract.md`
- `docs/release/release_closure_standard.md`

其中：

- `ios_release_master_plan` 管主目标与 phase
- `ios_master_surface_contract` 管 iOS 母页面长什么样、哪些壳层必须冻结
- `release_closure_standard` 管“模块代码可收尾 / 代码可发布 / 可以提交 App Store 审核”的分层结论
- Android 后续只能向这份母版合同贴齐，不能借共享页面反向改写它

## 四步决策树

### 1. 先判类

先判断问题属于哪一类：

- **capability**：权限、弹窗、系统能力、Apple-only 能力
- **input**：手势、滚动、键盘、焦点、长按
- **material**：毛玻璃、阴影、材质 fallback、视觉壳层
- **distribution**：构建、安装、manifest、bundle、Gradle/Xcode

### 2. 再判层

按问题类型选择修复层：

- capability → `src/shared/platform/`、`src/shared/services/`
- input → `src/engines/*/hooks`、输入桥、平台宿主
- material → 共享 UI 壳层，必要时拆 `.ios/.android`
- distribution → `android/`、`app.json`、构建脚本

如果问题本质不属于页面层，就禁止先改 `src/features/` 共享页面。

### 3. 再判面

平台问题的默认修复面应尽量小：

- 首选：1 个 adapter / hook / shell 文件
- 次选：1 个平台分文件 + 1 个共享接口文件
- 禁止：同一个平台问题同时改多个共享页面

### 4. 最后判是否允许分文件

只有同时满足下面条件，才允许新增 `.ios.js` / `.android.js`：

1. 两端原生行为确实不同
2. 单文件已被 `Platform.OS` 主导结构
3. 对外接口可以保持一致
4. 业务真相不需要分叉
5. 两端都有明确验收合同

少一条都不应拆分文件。

## 严禁事项

- 禁止复制整页：`WhiteboardScreen.ios.js` / `ThoughtsScreen.android.js`
- 禁止在共享页面新增业务性 `Platform.OS`
- 禁止为单个平台问题长出第二套业务入口、第二个按钮、第二条动作链
- 禁止把平台差异扩散到数据库、保存链路、删除语义
- 禁止无删除条件的临时平台补丁

## 高风险白名单

下面这些区域允许做平台适配或平台分文件，但共享接口必须稳定：

- 白板手势底座：`src/engines/whiteboard/hooks/useCanvasGesture`
- 毛玻璃材质壳层：`GlassAddButton` / `FloatingGlassPill` / `GlassEditBar` / `GlassCard`
- 编辑器输入桥：`KeyboardMarkdownAccessory` / `MarkdownToolbar` / `LiveMarkdownEditor`
- 共享宿主层：`BottomSheet`
- 平台桥：`platformCapabilities.js` / `platformDialogs.js` / `appleSync.js`

另外一条当前发布窗口下已经确认的 iOS 构建陷阱：

- **Xcode archive + CocoaPods resources**：如果 `Beloria.xcodeproj` 仍是 `ENABLE_USER_SCRIPT_SANDBOXING = YES`，归档会在 `[CP] Copy Pods Resources` 阶段因为无法写 `ios/Pods/resources-to-copy-*.txt` 而失败。修复必须落在 `ios/Podfile` 的 `post_install`，把 user project 的该设置统一改为 `NO`，禁止只手改一次 `project.pbxproj` 不回写 Podfile。
- **Expo SQLite + development client**：`expo-sqlite` 的 `defaultDatabaseDirectory` 在开发客户端里可能为 `null`，禁止裸调用 `openDatabaseSync("xxx.db")`。必须在数据库入口显式传入目录；当前真相源是 `src/shared/database/core.js`，优先使用 `defaultDatabaseDirectory`，否则回退到 `expo-file-system/legacy.documentDirectory + "SQLite"`。

像 `SearchOverlay` 的 header padding、`BioDetailScreen` / `DayRecordCard` / `MomentBubble` 的 `KeyboardAvoidingView` behavior，这类“轻宿主差异”也必须先收回 `platformCapabilities.js`，不能留在页面里写 `Platform.OS`。

同理：

- code / 时间戳等 monospace 字体回退 → `platformCapabilities.js`
- ScrollView bounce、overlay pull 模式 → `platformCapabilities.js`
- `LayoutAnimation` 的 Android 历史兼容开启 → 共享 helper（如 `src/shared/platform/layoutAnimation.js`）

除此之外，默认不新增平台分文件。

更细的白名单与当前 direct `Platform.OS` 允许范围，见：

- `docs/platform/platform_branch_whitelist_2026-04-21.md`

后续如果必须新增平台分文件，只允许先从白名单文档列出的实现根路径里选。

## 平台任务的提交模板

每次跨平台改动，都应至少说明：

1. 问题分类：capability / input / material / distribution
2. 落层判断：shared / adapter / platform-file / native-distribution
3. 修改范围：具体文件
4. 不动范围：哪些页面和主链路不受影响
5. 合同同步：更新了哪份文档或 skill
6. 证据：跑了哪些 export / audit / 真机验证

## 证据门

涉及跨平台改动，收尾至少核对：

- `npx expo export --platform ios`
- `npx expo export --platform android`
- 对应领域 audit 通过

常见补充：

- 白板：`npm run audit:whiteboard-contract`
- 平台能力：`npm run audit:platform-capabilities`
- 平台分叉预算：`npm run audit:platform-branch-budget`
- Android 表面：`npm run audit:android-surface`

没有这些证据，不能声称双端问题已经解决。

发布窗口下额外遵守：

- 单个平台或单个模块只能声明“模块代码可收尾”。
- 只有 `npm run health:ios-release`、`npx expo export --platform ios`、干净 git 快照同时成立，才允许声明“代码可发布”。
- 只有 `npm run health:app-store-submission` 通过，并且 TestFlight / App Store Connect 证据真实完成，才允许声明“可以提交 App Store 审核”。
- 具体口径见 `docs/release/release_closure_standard.md`。

## 铁律

| 级别 | 铁律名 | 约束 | ← 错误后果 |
|:---:|--------|------|-----------|
| 🔴 | **S() 是唯一阴影入口** | Android 阴影必须通过 `S()` 生成器（`designTokens.js`），禁止手写 `elevation` 或 legacy `shadowOpacity`。S() 在 Android 输出 `boxShadow`（CSS 高斯渐变），在 iOS 输出 legacy shadow props。 | ← Android 用 legacy shadow 渲染粗糙/不渲染；用 elevation 产生硬边阴影 |
| 🔴 | **Android 禁用 BlurView** | Android 上 `expo-blur` 无实际模糊效果，但产生离屏缓冲区开销。所有 Glass 组件的 `.android.js` 必须跳过 BlurView，共享文件用 `Platform.OS` / `isAndroid` 守卫。 | ← 每个 BlurView 实例增加一次离屏合成，7 个实例导致滚动帧率下降 50%+ |
| 🟡 | **Glass token 统一** | `GLASS_CONTROL` / `FLOATING_PILL` 的 default 变体和 overlay 变体参数应保持一致的通透度层级。若 overlay 的 `surfaceLight=0.42` + `blurIntensity=65`，default 不应用 0.82 + 25。 | ← 导航栏/添加按钮看起来是纯白色，和 overlay 按钮视觉不一致 |
| 🟢 | **S() 参数对齐** | 同类卡片（GlassCard vs ActionDetail card）应使用相同的 S() 参数。当前标准：`S(color, 0, 0, 8, 0.06)` | ← 实体详情和行动详情阴影不一致 |

## 交叉引用

| 场景 | 继续加载 |
|------|---------|
| 白板双端手势、头部、背景、卡片统一 | `eng-whiteboard` |
| 毛玻璃、浮动胶囊、圆形按钮、共享壳层 | `eng-shared-components` |
| 键盘附件栏、Markdown 编辑器、Diary / BioDetail 工具栏 | `eng-thought-template` |
| 通用改动边界与证据门 | `sys-dev-principles` |
| 视觉材质与 token 统一 | `sys-ui-design` |

## 参考文档

- `docs/platform/platform_layering_plan_2026-04-21.md`
- `docs/platform/platform_change_control_standard_2026-04-21.md`
- `docs/contracts/whiteboard_dual_platform_contract.md`
- `docs/release/ios_release_master_plan.md`
- `docs/release/ios_release_gate_checklist.md`
- `docs/release/release_closure_standard.md`
