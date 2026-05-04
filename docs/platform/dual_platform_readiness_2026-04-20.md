# 减熵 App — 双端完备度评估（2026-04-20）

> 用途：回答“iOS + Android 一起都能完美使用还差多远”，并把剩余工作拆成可执行闭环。
> 口径：分为仓库级门禁、分发 / 安装闭环、设备级验收三层。

---

## 1. 当前结论

截至 2026-04-20：

- 仓库级健康：**已完成**
- 双端分发准备：**入口已齐，但 Android preview 当前卡在 Expo 认证**
- 双端设备级完备：**仍需补真机证据**

当前最准确的结论不是“双端已经完美一致”，而是：

- **仓库级门禁已经能同时约束 iOS 和 Android**
- **Android 本地安装包已经产出，但设备级安装证据还差最后一跳**
- **设备级验收仍是当前最大的真实缺口**
- **2026-04-21 已补到一轮 iOS 本地运行证据，但 Android 本轮仍因 `adb` 无设备而未完成**

---

## 2. 三层评估

### A. 仓库级门禁

这一层当前已经成立：

- `npm run health:all` 已包含 Android / iOS 双端导出
- `audit:platform-capabilities` 已保护平台能力真相源
- `audit:android-surface` 已保护 Android 伪入口隐藏与 modal API 收口
- `audit:whiteboard-contract` 已保护白板头部入口、卡片外壳、几何 helper、文档索引不再分叉
- `@新建实体 -> 未分类 -> 沉淀回收`、规划、白板、恢复等主链路已有仓库级 smoke

结论：

- **仓库级门禁：通过**

### B. 分发 / 安装闭环

这一层当前进度如下：

- Android EAS build profile 已齐
- iOS / Android 都有明确的 preview / production 构建入口
- `package.json` 构建命令已统一为 `npx eas-cli build ...`
- 已实跑 `npm run build:android:preview -- --non-interactive`
- 当前阻塞点已明确：**缺 Expo 账号登录或 `EXPO_TOKEN`**
- 已实跑本地 `prebuild + doctor + assembleDebug`
- 已确认本地产物：
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/debug/app-debug.apk`
  - `/Users/luopengjia/Downloads/APP/android/app/build/outputs/apk/release/app-release.apk`
- 当前缺口改为：
  - 真机已连接，但安装仍卡在设备侧授权确认，因此还没有“安装成功”的设备级证据
  - 没有远端 preview build 产物，因此还没有 EAS 分发证据

结论：

- **分发 / 安装闭环：本地 APK 已有，远端 preview 仍被 Expo 认证挡住，设备安装证据未齐**

### C. 设备级验收

这一层当前仍未完成：

- Android 真机安装
- Android Markdown 工具栏、键盘切换、图片选择、语音识别
- iOS 真机复核：modal 收口后详情页、搜索、分类选择、专注运行页是否保持原语义
- 双端导航、返回、系统权限弹窗、状态栏 / 安全区细节

结论：

- **设备级验收：未完成**

---

## 3. 当前距离还有多远

如果按我的标准估算：

- 仓库级双端健康：`90%+`
- 双端可放心继续开发：`90% 左右`
- 双端“完美使用”：`82%-85%`

最后这段距离，主要不在数据层和主干逻辑，而在：

1. Android 安装产物与安装证据
2. 真机交互补证
3. 白板跨端视觉 / 几何 / 入口一致性的真机补证
4. 高风险详情页 modal / 键盘 / 权限流的双端体验复核

补充：

- `debug APK` 解决的是开发联调
- `release APK` 解决的才是“离线可安装、无需 Metro”
- 当前这条 release 路径已经在仓库侧打通

---

## 4. G-J 完成后的正式退出条件

### G — Modal 合同收口

- 不再在业务源码中使用 `formSheet`
- 不再使用 `pageSheet` / `fullScreen` 这类 `presentationStyle`
- 详情页 route 统一走共享跨平台 modal 合同

### H — 分发配置齐备

- `eas.json` 有 Android preview / production 配置
- `package.json` 有双端 build 命令入口

### I — 设备级验收清单固定

- Android / iOS 核心验收项形成单独文档
- 后续谁来跑真机，都有同一份 checklist 可依

### J — 文档与 skill 回写

- README 已能指出双端完备度文档
- skill 已明确禁止残留 iOS-only modal API
- health 口径明确区分“仓库健康”与“设备级完备”

---

## 5. 还没有完成的最后一步

要正式把“双端完美使用”说出口，至少还需要补这组证据：

1. Android preview build 成功并安装到真实设备
   或至少把当前本地 debug APK 安装到真实设备并完成 M1 烟测
2. iOS 现有详情页 / 编辑器 / 搜索页真机回归无体验退化
3. 双端设备级 checklist 勾完，并记录具体日期与设备型号
4. Android 构建环境补齐 Expo 登录或 `EXPO_TOKEN`

在这些证据补齐之前，当前最稳妥的正式口径应是：

- **双端仓库级健康已成立**
- **双端完美可用尚未完成**

---

## 6. 设备级验收清单

正式执行入口见：

- [device_smoke_checklist_2026-04-21.md](../device-smoke/device_smoke_checklist_2026-04-21.md)
- [device_smoke_run_2026-04-21.md](../device-smoke/device_smoke_run_2026-04-21.md)

### Android

- [ ] 本地 debug APK 或 preview build 成功安装到真机
- [ ] 设备侧安装确认通过，debug APK 成功覆盖安装
- [ ] 真机首次安装成功，首页 / 想法 / 规划可进入
- [ ] 白板标题、头部动作入口、点阵背景、定位与新增入口和 iOS 一致
- [ ] Warehouse / Thoughts / Schedule / Whiteboard / Profile 五个域都按最新 checklist 跑完
- [ ] DayRecord / Diary / BioDetail 的键盘工具栏操作完整
- [ ] 图片选择、语音识别、系统权限弹窗无死路
- [ ] 详情页 modal 返回、关闭、状态栏与安全区无错位

### iOS

- [ ] Warehouse / Thoughts / Schedule / Whiteboard / Profile 五个域都按最新 checklist 跑完
- [ ] modal 合同收口后，想法详情 / 日记详情打开语义不退化
- [ ] 搜索、分类选择、规划详情、专注运行页关闭行为正常
- [ ] 编辑器焦点切换、键盘、工具栏交互无额外跳变
- [ ] 现有 Apple-only 能力入口与行为维持原语义

### 双端共同项

- [ ] 同一条核心链路在两端都能完成保存、回读、再次编辑
- [ ] 没有“入口可见但平台上不可用”的伪功能
- [ ] 实测结果记录日期、设备型号与发现的问题单
