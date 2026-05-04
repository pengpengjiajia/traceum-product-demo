# 减熵 App 平台改动控制标准

> 日期：2026-04-21
> 目标：把“一个仓库、一个共享产品层、少量高风险模块做平台分文件”收紧成真正可执行的工程门禁。

---

## 适用范围

这份标准适用于所有满足下列任一条件的改动：

- 新增或修改 `Platform.OS`
- 新增或修改 `.ios.js` / `.android.js`
- 修改白板、手势、毛玻璃、键盘附件、系统弹窗、平台能力桥
- 修复“只在 iOS 复现”或“只在 Android 复现”的问题
- 引入或隐藏某个平台独有能力

它不是建议，而是后续开发必须遵守的收口合同。

---

## 四条架构公理

### 公理 1：产品真相只有一份

以下内容必须保持共享，不允许因为平台拆成两份：

- 数据模型
- 数据库结构
- 删除/沉淀/恢复语义
- 页面编排
- 卡片/计划/实体/想法的业务规则
- 白板几何真相源
- Markdown 语法能力与保存链路

一句话：

- 平台可以改变“怎么实现”
- 平台不能改变“产品是什么”

### 公理 2：页面不是平台补丁场

`src/features/` 下的共享页面只能表达产品结构，不能成为平台修修补补的堆积点。

默认禁止：

- 在共享页面里新增业务性的 `Platform.OS`
- 为修 Android 直接改共享页面布局链路
- 为修 iOS 直接复制一份整页实现

如果问题是平台差异，应先下钻到：

- `src/shared/platform/`
- `src/shared/services/`
- `src/shared/components/ui/` 的材质壳层
- `src/engines/` 下的高风险 hook / bridge

### 公理 3：平台差异先收口，再分文件

遇到跨平台问题，处理顺序固定：

1. 先看能否收口到 capability / service / host
2. 单文件内少量实现差异可接受
3. 只有当 `Platform.OS` 已经主导文件结构时，才允许拆 `.ios.js` / `.android.js`

所以：

- capability 优先于分文件
- 分文件优先于复制页面
- 复制页面默认禁止

### 公理 4：修一端不能伤另一端

任何平台修复都必须满足：

- iOS 不退化
- Android 不新增伪入口
- 两端入口、标题、动作语义、数据结果一致

如果修 Android 需要让 iOS 行为也调整，那么要改的是共享合同，而不是偷偷做平台分叉。

---

## 分层所有权矩阵

| 层 | 允许承载什么 | 禁止承载什么 |
|----|--------------|--------------|
| **共享产品层** | 页面编排、业务动作语义、数据库、theme token、几何 helper、保存链路 | 平台专属 if/else、原生特例、补丁式布局修复 |
| **平台适配层** | capability、dialog/service bridge、平台宿主、降级策略 | 业务真相、页面结构复制 |
| **平台分文件层** | 手势底座、材质壳层、键盘附件挂载、Apple-only 原生桥 | 数据模型、白板业务规则、想法/仓库/规划的产品差异 |
| **原生分发层** | 构建、权限、manifest、bundle、SDK/Gradle/Xcode 配置 | 产品功能分叉 |

---

## 允许分平台的准入测试

只有同时满足下面 5 条，才允许新增 `.ios.js` / `.android.js`：

1. 两端依赖的原生行为明显不同
2. 共享单文件已经被 `Platform.OS` 主导，而不是局部差异
3. 对外接口可以保持完全一致
4. 业务真相、数据契约、动作语义不需要分叉
5. 两端都有明确验收合同，而不是“先修一个再说”

少一条都不应该拆分文件。

---

## 绝对禁止事项

### 禁止 1：按平台复制完整目录

不允许出现：

- `src-ios/features/...`
- `src-android/features/...`
- `app-ios/`
- `app-android/`

### 禁止 2：页面级双份复制

不允许直接拆：

- `WhiteboardScreen.ios.js`
- `WhiteboardScreen.android.js`
- `ThoughtsScreen.ios.js`
- `ScheduleScreen.android.js`

页面必须继续做共享产品编排层。

### 禁止 3：共享页面新增业务性 `Platform.OS`

共享页面里可以有极少量平台样式调整，但以下场景禁止：

- 平台不同的动作链路
- 平台不同的新增入口
- 平台不同的数据过滤
- 平台不同的标题、胶囊、工具栏语义

### 禁止 4：平台问题直接改数据真相

禁止为了兼容 Android 或 iOS 去改：

- 表结构
- 业务字段含义
- 保存链路语义
- 删除/恢复规则

如果平台问题触碰到这些，优先判断是不是实现层放错了位置。

### 禁止 5：临时补丁长期存在

任何“先这么写，后面再收口”的平台补丁，都必须具备：

- 注释说明
- 删除条件
- 预计移除 phase

没有退出条件的补丁，视为禁止。

---

## 平台改动工作流

每次跨平台改动必须按下面顺序执行。

### Step 1：先判类

先判断问题属于哪一类：

- **能力差异**：权限、弹窗、同步、系统能力入口
- **输入差异**：手势、键盘、焦点、长按、滚动
- **材质差异**：毛玻璃、阴影、模糊、卡片表面
- **分发差异**：构建、安装、manifest、bundle、权限声明

分类错了，后面几乎一定会修歪。

### Step 2：再判层

问题一旦定类，就必须明确落在哪层修：

- 能力差异 → `shared/platform` / `shared/services`
- 输入差异 → `engines/*/hooks` 或输入桥
- 材质差异 → 共享 UI 壳层或平台 UI 分文件
- 分发差异 → `android/`、`app.json`、构建配置

如果修复发生在共享页面，而问题本质并不属于页面层，说明已经越界。

### Step 3：声明修改范围

改动前必须明确：

- 改哪个层
- 改哪些文件
- 不动哪些页面
- 共享真相有没有被触碰

尤其要先说清楚：

- 本次是修 adapter
- 还是修平台分文件
- 还是在升级共享合同

### Step 4：最小面修复

平台问题的默认修复面应尽可能小：

- 优先 1 个 adapter / hook / shell 文件
- 最多加 1 个共享合同文件同步
- 如果开始波及多个 `features/` 页面，应立刻停下重新分层

### Step 5：同步合同

只要平台行为语义发生变化，就必须同步至少一处文档或 skill：

- 白板行为 → `docs/contracts/whiteboard_dual_platform_contract.md`
- 平台分层 → `docs/platform/platform_layering_plan_2026-04-21.md`
- 跨平台门禁 → 本文
- 通用开发铁律 → `sys-dev-principles`

### Step 6：补证据

不能只说“代码看起来对了”，必须有对应证据。

---

## Diff Budget 规则

平台问题的 patch 必须受预算约束。

### 绿色 patch

满足下面任意一种，属于合理范围：

- 只改一个平台 hook / host / service
- 改一个平台分文件 + 一个共享接口文件
- 改一个共享壳组件，统一双端材质实现

### 黄色 patch

需要高度警惕：

- 同时修改 2 个以上共享页面
- 一边修平台问题，一边顺手改产品结构
- 同一个问题需要在多个位置复制相似判断

### 红色 patch

默认禁止：

- 同时修改多个 `features/*/screens/*`
- 为单个平台问题新增第二套业务入口
- 在不同页面分别写一份平台特判
- 看不出哪个文件才是真正平台边界

出现红色 patch，说明方案本身有问题，应先重做边界。

---

## 高风险模块白名单

下面这些模块允许成为平台分文件或平台壳层，但其共享接口必须稳定。

### 白板

- `src/engines/whiteboard/hooks/useCanvasGesture`
- 必要时：白板 surface / background 宿主层

### 材质壳层

- `src/shared/components/ui/GlassAddButton`
- `src/shared/components/ui/FloatingGlassPill`
- `src/shared/components/ui/GlassEditBar`
- `src/shared/components/ui/GlassCard`
- `src/features/Schedule/components/DaseinGlassCard` 已删除；禁止作为局部玻璃变体恢复

### 输入桥

- `src/shared/components/ui/KeyboardMarkdownAccessory`
- `src/engines/thought-template/MarkdownToolbar`
- `src/engines/thought-template/LiveMarkdownEditor`

### 平台服务

- `src/shared/platform/platformCapabilities.js`
- `src/shared/services/platformDialogs.js`
- `src/shared/services/appleSync.js`

这些模块之外，默认不新增平台分文件。

---

## 必须共享的真相源

以下路径只能增强共享，不能做平台分叉：

- `src/shared/database/`
- `src/shared/theme/`
- `src/engines/whiteboard/whiteboardGeometry.js`
- `src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js`
- `src/engines/whiteboard/hooks/useWhiteboardLinks.js`
- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Thought/screens/ThoughtsScreen.js`
- `src/features/Warehouse/screens/HomeScreen.js`
- `src/features/Schedule/screens/ScheduleScreen.js`

这些文件代表共享产品真相。

---

## 证据门

只要涉及平台改动，收尾至少要检查下面这些项。

### 必做

- `npx expo export --platform ios`
- `npx expo export --platform android`
- 对应领域 audit 通过

### 按领域追加

- 白板：`npm run audit:whiteboard-contract`
- 平台能力：`npm run audit:platform-capabilities`
- Android 页面表面：`npm run audit:android-surface`

### 人工核对

- 两端标题是否一致
- 两端动作入口是否一致
- 两端是否出现伪入口、额外按钮、额外菜单
- 两端是否只是材质不同，而不是产品不同

没有这些证据，不能声称“平台问题已解决”。

---

## 例外机制

如果某次必须临时越过上述规则，必须同时记录 4 件事：

1. 为什么不能按标准路径修
2. 临时补丁文件在哪
3. 删除条件是什么
4. 最晚在哪个 phase 清除

没有例外记录，就不允许进入仓库长期存在。

---

## 平台改动提交模板

后续每次做平台相关开发，都应至少给出下面 6 项：

1. **问题分类**：capability / input / material / distribution
2. **落层判断**：shared / adapter / platform-file
3. **修改范围**：具体文件列表
4. **不动范围**：明确不影响哪些页面与主链路
5. **合同同步**：更新了哪份 doc / skill
6. **证据结果**：跑了哪些 export / audit / 真机检查

推荐写法：

```md
本次问题：Android 白板手势失效
问题分类：input
落层判断：platform-file（useCanvasGesture.android.js）
修改范围：
- src/engines/whiteboard/hooks/useCanvasGesture.android.js
- src/engines/whiteboard/hooks/useCanvasGesture.js
不动范围：
- WhiteboardScreen 页面编排
- whiteboardGeometry 真相源
- 右上角动作语义
合同同步：
- docs/contracts/whiteboard_dual_platform_contract.md
- docs/platform/platform_change_control_standard_2026-04-21.md
证据：
- npx expo export --platform ios
- npx expo export --platform android
- npm run audit:whiteboard-contract
```

如果这 6 项说不清，通常说明还没真正找到正确的修复层。

---

## 成功标准

当以下 6 条都成立，说明这套方案真正生效：

1. 新平台问题大多数只改 adapter / hook / shell，不再波及多个页面
2. `features/` 层里新增业务性 `Platform.OS` 基本归零
3. 白板、材质、键盘附件这些高风险模块的边界越来越清晰
4. 修 Android 不再高概率把 iOS 白板、编辑器、首页带偏
5. 新功能默认先落共享产品层，只有必要处才下钻平台实现
6. 文档、skill、代码三者描述一致，不再靠“记忆中的约定”开发

---

## 与其他文档的关系

- 架构总方向：[`platform_layering_plan_2026-04-21.md`](./platform_layering_plan_2026-04-21.md)
- 白板双端合同：[`whiteboard_dual_platform_contract.md`](../contracts/whiteboard_dual_platform_contract.md)
- Android 健康口径：[`android_health_standard.md`](./android_health_standard.md)
- 工程总健康定义：[`health_checklist.md`](../health/health_checklist.md)
