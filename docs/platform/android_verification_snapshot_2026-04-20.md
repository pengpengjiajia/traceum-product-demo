# 减熵 App — Android 验证快照（2026-04-20）

> 用途：记录 Android 端在本轮仓库级收口中，已经固定下来的脚本证据与门禁结果。
> 范围：仓库级验证，不替代未来的真机安装 / 手工交互 QA。

---

## 已执行并通过的仓库级证据

- `npm run audit:platform-capabilities`
- `npm run audit:android-surface`
- `npm run audit:core-experience`
- `npm run audit:planning-open`
- `npm run audit:whiteboard-contract`
- `npm run audit:whiteboard-open`
- `npm run audit:warehouse-detail`
- `npm run audit:restore-open`
- `npx expo export --platform android`

上述组合用于证明三件事：

1. Android 相关高风险平台分叉已回到共享 capability 真相源
2. Android 不再暴露 Apple-only 伪入口
3. Android 已纳入仓库级构建 / 核心交互门禁，而不是只靠 iOS 结果代替

另外，本轮仓库已补齐：

- `eas.json` 中的 Android preview / production build profile
- `package.json` 中的 Android EAS build 命令入口（已统一为 `npx eas-cli build ...`）
- `package.json` 中的本地 Android 收口入口：
  - `npm run prebuild:android`
  - `npm run doctor:android-local`
  - `npm run build:android:local-debug`

本轮 L1 真实构建尝试结果：

- 已执行：`npm run build:android:preview -- --non-interactive`
- 当前真实阻塞：EAS CLI 要求 Expo 账号登录或 `EXPO_TOKEN`
- 当前阻塞类型：**分发凭证 / 账户环境缺口**，不是仓库代码或 Android surface 合同问题
- 已执行：`npm run prebuild:android`
  - 结果：Android 原生工程可成功生成
- 已执行：`npm run doctor:android-local`
  - 结果：通过
- 已执行：`./android/gradlew assembleDebug`
  - 结果：通过，成功产出本地 debug APK
- 本地 APK 产物：
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/debug/app-debug.apk`
- 已执行：`npm run build:android:local-release`
  - 结果：通过，成功产出本地 release APK，并完成 `createBundleReleaseJsAndAssets`
- 本地离线安装 APK 产物：
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/release/app-release.apk`
- 当前 `adb` 状态：
  - 2026-04-20 当次已检测到真机：`10AE1P1F4G002EJ`
- 当前安装状态：
  - `adb install -r` / `adb install -r -g` 已尝试
  - 设备侧返回：`INSTALL_FAILED_ABORTED: User rejected permissions`
- 补充说明：
  - `app-debug.apk` 属于开发联调包，默认仍会寻找 Metro
  - `app-release.apk` 才是当前正式离线安装路径
- 因此本地构建层已经打通，当前剩余缺口变为：**设备安装授权 + release 包真机安装证据缺口**，而不是 JDK / SDK 环境缺口

---

## 当前仍需额外补证的事项

以下事项不再阻塞仓库级 Phase E，但仍属于发布前推荐补证：

- Expo 账号登录或注入 `EXPO_TOKEN`
- 真实 preview build 产物（APK / 可安装包）
- 真机安装测试
- 设备侧安装授权确认
- 模拟器 / 真机上的 Markdown 工具栏交互体验核对
- Android 设备上的图片选择、语音识别入口、键盘弹出动画核对
- Android / iOS 白板头部、卡片壳层、定位、点阵背景一致性核对

这些事项属于“设备级证据”，不应和仓库级脚本门禁混为一谈。

---

## 当前正式口径

截至 2026-04-20：

- Android 已纳入仓库级 health gate
- Android 核心表面合同已有脚本保护
- 白板双端统一合同已有单独工程门保护
- Android preview 构建入口已收口，但当前环境仍缺 Expo 认证
- Android 本地构建入口已打通到 `prebuild + doctor + local debug build`
- Android 本地可安装 APK 已真实产出
- Android 真机已连接，但安装仍卡在设备侧授权确认
- Android 仍未达到与 iOS 的 L3 全功能对齐

因此当前最准确的结论是：

- **Android 仓库级健康验证已建立**
- **Android preview 构建当前卡在 Expo 账号 / Token，而不是仓库代码**
- **Android 本地 APK 已构建成功，当前只差真机安装与设备级验收补证**
- **Android 全功能一致性尚未完成**
