# Traceum — Release Candidate Summary（2026-04-20）

> 用途：把当前这轮真正属于收尾主线的改动、证据和阻塞点收口成一份可审查摘要。
> 口径：只覆盖本轮 K0 / K1 / L1 / M 准备 / N 收口相关内容，不试图解释整个脏工作树。

---

## 1. 本轮主线范围

当前纳入收尾范围的只有四条：

1. DayRecord / Diary / Thought 输入闭环
2. Live Preview 块级编辑闭环
3. `@新建实体 -> 未分类 -> 沉淀 -> 回收站 -> restore`
4. Android / iOS 的分发与设备级可证链
5. 白板双端统一合同固化

不在本轮收尾范围内的事项，统一以后置处理，不再混入当前验收口径。

---

## 2. 本轮已完成的关键收口

### K0 — 范围冻结

- 已形成正式范围冻结文档：
  - [release_scope_freeze_2026-04-20.md](./release_scope_freeze_2026-04-20.md)

### K1 — 核心体验 smoke 固定化

- `audit:core-experience` 已从单一混合脚本拆成 5 个固定 smoke：
  - `audit:day-record-submit`
  - `audit:day-record-empty-close`
  - `audit:live-preview-edit`
  - `audit:uncategorized-item-lifecycle`
  - `audit:uncategorized-restore`
- 聚合入口保留在：
  - [scripts/check_core_experience_contract.js](/Users/luopengjia/Downloads/APP/scripts/check_core_experience_contract.js)
- 健康文档与相关 skill 已回写：
  - [docs/health/health_checklist.md](../health/health_checklist.md)
  - [docs/README.md](../README.md)
  - `.agents/skills/mod-tidal-flow/SKILL.md`
  - `.agents/skills/eng-thought-template/SKILL.md`
  - `.agents/skills/mod-thought-editor/SKILL.md`
  - `.agents/skills/sys-data-lifecycle/SKILL.md`

### L1 — Android 构建路径收口

- EAS 路径已统一为 `npx eas-cli build`
- 本地路径已补齐：
  - `npm run prebuild:android`
  - `npm run doctor:android-local`
  - `npm run build:android:local-debug`
- `app.json` 已显式固定 Android `package`
- Android 原生工程可本地 `prebuild` 成功生成
- Android 本地 debug APK 已真实产出：
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/debug/app-debug.apk`
- Android 本地 release APK 已真实产出：
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/release/app-release.apk`
- release 构建已确认执行 `createBundleReleaseJsAndAssets`
  - 口径上，这才是当前“无需 Metro 的离线安装包”

### N1 — 白板双端合同固化

- 白板双端统一合同已固定：
  - [docs/contracts/whiteboard_dual_platform_contract.md](../contracts/whiteboard_dual_platform_contract.md)
- 新增白板合同工程门：
  - `npm run audit:whiteboard-contract`
- `health:android` / `health:all` 已纳入这条门
- `eng-whiteboard` skill 已回写头部入口、共享卡片壳层、几何真相源、工程门要求

### M1 / M2 — 设备级验收准备

- 双端设备级 smoke checklist 已固定：
  - [device_smoke_checklist_2026-04-21.md](../device-smoke/device_smoke_checklist_2026-04-21.md)

---

## 3. 已验证通过的证据

- `npm run audit:core-experience`
- `npm run audit:whiteboard-contract`
- `npm run lint -- --quiet`
- `npm run validate:skills`
- `npm run health:all`
- `npx expo export --platform android`
- `npm run prebuild:android`
- `npm run doctor:android-local`
- `./android/gradlew assembleDebug`

这些结果说明：

- 仓库级健康仍然成立
- K1 的 5 个核心体验 smoke 已真正进入总门禁
- Android 仓库级 surface / export / prebuild 路径未被本轮收口破坏
- 白板跨端统一不再只靠人工记忆，已有独立合同门保护

---

## 4. 当前明确阻塞

### EAS 远端构建阻塞

- 命令：`npm run build:android:preview -- --non-interactive`
- 当前结果：要求 Expo 账号登录或 `EXPO_TOKEN`
- 阻塞性质：**分发凭证 / 账户环境缺口**

### 真机安装阻塞

- 当前本地构建结果：debug APK 已生成
- 当前本地构建结果：release APK 也已生成
- 当前 `adb devices` 结果：已检测到真机 `10AE1P1F4G002EJ`
- 当前 `adb install -r` 结果：release 包覆盖安装仍返回 `INSTALL_FAILED_ABORTED: User rejected permissions`
- 阻塞性质：**设备侧安装授权 / 设备级验收证据缺口**

---

## 5. 当前不应再误判的结论

可以说：

- 仓库级健康已成立
- K1 已完成
- Android 的仓库级能力、本地构建路径和 debug APK 产物已经收口
- 白板跨端统一的关键分叉点已被工程门固定

不能说：

- Android 已经完成真机安装与设备级验收
- 双端已经真机验证完成
- 当前已经达到最终 release-ready

---

## 6. 下一步最短路径

如果要继续推进到下一阶段，顺序只有这一条最短路径：

1. 补 Expo 登录或 `EXPO_TOKEN`
2. 重新执行 `npm run build:android:preview -- --non-interactive`
3. 把本地 debug APK 安装到真实 Android 设备
4. 先确认设备侧安装授权，再完成覆盖安装
5. 在真实 Android / iOS 设备上执行 [device_smoke_checklist_2026-04-21.md](../device-smoke/device_smoke_checklist_2026-04-21.md)
6. 把结果写回双端文档，形成最终设备级结论
