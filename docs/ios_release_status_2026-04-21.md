# 减熵 App — iOS 发布状态快照

> 日期：2026-04-21
> 用途：记录本轮 iOS-first 发布窗口的真实执行结果，避免再次靠口头记忆判断“现在大概做到哪了”。

关联真相源：

- [ios_release_master_plan.md](./ios_release_master_plan.md)
- [ios_release_gate_checklist.md](./ios_release_gate_checklist.md)
- [ios_master_surface_contract.md](./ios_master_surface_contract.md)

---

## 1. 本轮已完成

### 1.1 iOS 母版治理

已新增并接入：

- `docs/ios_master_surface_contract.md`
- `scripts/check_ios_master_surface_contract.js`
- `package.json` → `audit:ios-master-surface`
- `package.json` → `health:ios-release`

这意味着当前仓库已经把下面几件事从“口头约束”升级成了工程门：

- 首页 header 与悬浮玻璃层分开
- 白板头部结构固定
- 编辑器键盘附件统一通过共享宿主
- iOS 母页面保持共享页面中立，不允许 direct `Platform.OS`

### 1.2 iOS 运行态基线

本轮已在 iOS Simulator 成功完成：

- `npm run ios`
- App 启动并进入首页
- 当前首页母版运行态可见

### 1.3 原生发布链路对齐

本轮还额外修复了 iOS 原生工程与 `app.json` 的漂移：

- `ios/Beloria.xcodeproj/project.pbxproj` 的 `PRODUCT_BUNDLE_IDENTIFIER`
- `ios/Beloria/Info.plist` 的 `CFBundleDisplayName`
- `ios/Beloria/Info.plist` 的 URL scheme
- `ios/Beloria/Info.plist` 的权限文案应用名

这些值现在都已对齐到：

- App 名：`减熵`
- Bundle id：`com.luopengjia.memorywarehouse`

### 1.4 最新运行证据

本轮重新执行 `npm run ios -- -d "iPhone 17 Pro"` 后，最新实际打开结果为：

- `Opening on iPhone 17 Pro (com.luopengjia.memorywarehouse)`

这说明旧的 `com.luopengjia.beloria` 运行态漂移已经被修正。

### 1.5 已通过的门

本轮已确认通过：

- `npm run audit:ios-master-surface`
- `npm run validate:skills`
- `npm run health:ios-release` 的前置仓库级门：
  - `audit:platform-capabilities`
  - `audit:platform-isolation`
  - `audit:platform-branch-budget`
  - `audit:device-checklist`
  - `audit:core-experience`
  - `audit:planning-open`
  - `audit:whiteboard-contract`
  - `audit:whiteboard-open`
  - `audit:warehouse-detail`
  - `audit:restore-open`
  - `audit:ios-master-surface`

---

## 2. 当前唯一明确阻断

当前 `health:ios-release` 停在：

- `eas.json submit.production.ios.ascAppId`

精确报错：

- `eas.json submit.production.ios.ascAppId is still placeholder/missing. Fill the real App Store Connect app id before submission.`

这说明：

- 仓库内可控的 iOS 母版与工程门已基本就位
- 当前剩余阻断不是页面结构问题
- 而是 **App Store Connect 提审配置尚未补实**

---

## 3. 下一步最短路径

要继续推进 iOS 提审，下一步只按这个顺序走：

1. 在 App Store Connect 确认或创建正式 App
2. 把真实 `ascAppId` 写入 `eas.json -> submit.production.ios.ascAppId`
3. 回跑 `npm run health:ios-release`
4. 通过后再做：
   - `npm run build:ios:preview`
   - `npm run build:ios:production`

---

## 4. 当前判断

截至本快照：

- **iOS 母版收口**：已进入可执行状态
- **仓库级 iOS 发布工程门**：已打通到提审配置前一层
- **当前外部阻断**：只剩真实 `ascAppId`

所以现在不能声称“已经可提审”，但可以明确说：

> 仓库内部这轮 iOS-first 收口已经推进到 **只差 App Store Connect 提交配置**。
