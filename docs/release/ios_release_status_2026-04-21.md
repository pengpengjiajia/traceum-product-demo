# Traceum — iOS 发布状态快照

> 日期：2026-04-28
> 用途：记录本轮 iOS-first 发布窗口的真实执行结果，避免再次靠口头记忆判断“现在大概做到哪了”。

关联真相源：

- [ios_release_master_plan.md](./ios_release_master_plan.md)
- [ios_release_gate_checklist.md](./ios_release_gate_checklist.md)
- [ios_master_surface_contract.md](./ios_master_surface_contract.md)

---

## 1. 本轮已完成

### 1.1 iOS 母版治理

已新增并接入：

- `docs/release/ios_master_surface_contract.md`
- `scripts/check_ios_master_surface_contract.js`
- `package.json` → `audit:ios-master-surface`
- `package.json` → `health:ios-release`
- `package.json` → `health:all` 已纳入 `audit:ios-master-surface`
- `package.json` → `audit:app-store-submission`
- `package.json` → `health:app-store-submission`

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

- App 名：`Traceum`
- Bundle id：`com.luopengjia.memorywarehouse`

### 1.4 最新运行证据

本轮重新执行 `npm run ios -- -d "iPhone 17 Pro"` 后，最新实际打开结果为：

- `Opening on iPhone 17 Pro (com.luopengjia.memorywarehouse)`

这说明旧的 `com.luopengjia.beloria` 运行态漂移已经被修正。

### 1.5 已通过的门

本轮已确认通过：

- `npm run audit:ios-master-surface`
- `npm run audit:ios-release`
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

## 2. 当前状态

截至 2026-04-28 16:45 CST，本地仓库级发布门已更新为：

- `eas.json submit.production.ios.ascAppId` 已填写为真实 App Store Connect App ID
- `audit:ios-master-surface` 已修复行动详情顶部 spacer 并重新通过
- `audit:ios-release` 已扩展到隐私政策、发布材料清单、审核说明、截图尺寸和截图候选声明
- `health:all` 已纳入 iOS 母版门和 iOS release 材料门，避免仓库健康假绿
- `health:app-store-submission` 已作为最终提审门，但在 App Store Connect 外部证据未确认前应失败

当前仍不能把“本地仓库门全绿”直接等同于“已经可提审”。提审前还需要人工确认：

- 当前 worktree 已整理为可追溯提交
- App Store Connect 截图、年龄分级、分类、审核说明最终版已确认
- TestFlight 或 production build 上传状态已在 App Store Connect 后台确认
- App Privacy 问卷已按“本地处理、不上传、不追踪”真实填写

---

## 3. 下一步最短路径

要继续推进 iOS 提审，下一步只按这个顺序走：

1. 回跑 `npm run health:ios-release`
2. 回跑 `npm run health:all`
3. 上传 TestFlight / production build，并在 App Store Connect 填写隐私问卷、审核备注和截图
4. 把 `docs/release/app_store_screenshots_manifest.json` 的 `submissionEvidence` 四项改为真实确认后的 `true`
5. 回跑 `npm run health:app-store-submission`
6. 全部通过后再做：
   - `npm run build:ios:preview`
   - `npm run build:ios:production`

---

## 4. 当前判断

截至本快照：

- **iOS 母版收口**：已进入可执行状态
- **仓库级 iOS 发布工程门**：已覆盖配置、母版、隐私和发布材料清单
- **当前外部阻断**：App Store Connect 最终材料与上传状态需要人工确认
- **最终提审状态**：尚未通过 `health:app-store-submission`，因此不能提交审核

所以现在不能声称“已经可提审”，但可以明确说：

> 仓库内部这轮 iOS-first 收口已经推进到 **发布候选整理与 App Store Connect 最终确认阶段**。
