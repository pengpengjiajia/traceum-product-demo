---
name: sys-dev-principles
description: Traceum 工程开发原则 — 修改代码、判断代码健康、模块收尾、发布收口、可发布、可上架、可提审时必须自动遵守的铁律
depends: [sys-ui-design, sys-gesture-principles, sys-naming-and-data]
---

# 开发原则

> 适用场景：**任何代码修改、代码健康判断、模块收尾判断、发布收口判断、可发布/可上架/可提审判断**。AI 在这些场景必须自动加载此 Skill。

---

## ⚡ 最重要的铁律（在这里先说一遍）

> 这三条违反一条，其余写得再好都白费。

### 1. 对齐优先 — 先确认理解一致，再只做被要求的功能

**改代码之前，必须声明：① 改哪个文件/函数 ② 不动什么 ③ 为什么范围足够。**
用户同意后才写代码。未被提及的文件、函数、样式、注释、import — **一律不动**。
「顺手优化」「顺手修复」「顺手规范化」= 越界，**全部禁止**。

**Scope Confirmation Gate：每次修改前必须先向用户列出边界，并等待确认。**
固定格式：

1. `本次只改`：具体页面 / 文件 / 函数 / 样式块。
2. `明确不动`：用户未点名的页面、共享组件、样式 token、导航链路、保存链路、数据结构。
3. `为什么够用`：为什么这些改动足以完成用户要求。
4. `验证方式`：本轮只跑哪些审计 / 构建 / 真机项。

用户没有明确确认这个边界前，禁止改业务代码；如果执行中发现必须越界，必须停下重新对齐。

**需求确认与用户描述一致后，才允许开发那个功能本身。**
未明确说明的视觉细节（字号、字重、圆角、图标尺寸、阴影层级等）**不得自由发挥**，必须自动回落到 `sys-ui-design` 及其 `resources/` 的系统值。

### 2. 查询先查生产端 — 禁止凭印象假设

**写 WHERE 条件前，必须先 `view_file` 对应的 INSERT/UPDATE 函数，确认实际存储的字段值。**
禁止假设 `status='active'`，实际可能是 `'todo'`。猜错 → 全景白屏，数据全丢。

### 3. Ref-Sync — 手势/闭包必须用 Ref 读 state

**手势回调、PanResponder、setInterval 内读 state → 必须用 Ref 镜像同步。**
闭包里的 state 是快照，不是实时值。读闭包 state = 行为错乱。

### 4. Skill 同步 — 功能合同变了，必须同步对应 Skill

**任何功能、交互、数据、UI 合同发生变化，都必须同步更新对应模块/引擎/系统 Skill 或 resource。**
代码改完但 Skill 仍描述旧行为 = 工程文档腐烂，后续 AI 会继续按旧合同写错。

### 5. 受保护页面 — 未被点名不得触碰

**某些页面已被用户确认为“不要在未提及情况下被改动”的受保护页面。**
修改任何代码前，若目标文件或共享组件可能影响受保护页面，必须先查看对应模块 resource 的受保护文件清单；用户未明确点名该页面时，不得改其入口、样式、子组件、保存链路、导航链路或通过共享组件改变其表现。

当前受保护页面：

| 页面 | 合同 |
|------|------|
| 实体详情页 | `../mod-warehouse/resources/entity-detail.md` |

---

## 铁律表（按严重等级）

| 等级 | 铁律 | 约束 | ← 违反后果 |
|------|------|------|-----------|
| 🔴 P0 | **对齐优先** | 先确认理解与用户描述一致，再开始开发；只实现被要求的那个功能，禁止顺手改其他功能 | 需求偏移，功能做歪 |
| 🔴 P0 | **Scope Confirmation Gate** | 每次修改前先列 `本次只改 / 明确不动 / 为什么够用 / 验证方式`，用户确认后才动业务代码；执行中需要越界必须重新确认 | AI 扩散修改、改坏未点名页面 |
| 🔴 P0 | **发布窗口服从主方案** | 若当前处于 iOS-first 发布窗口，任务优先级必须服从 `docs/release/ios_release_master_plan.md`；凡是不直接服务于 iOS 上架的事项默认后置 | 主目标漂移，iOS 永远封不住 |
| 🔴 P0 | **Release Closure 分层声明** | “模块代码可收尾 / 代码可发布 / 可以提交 App Store 审核”必须按 `docs/release/release_closure_standard.md` 分层判断；局部 audit 通过不能说成可上架 | 局部完成被误判为发布完成 |
| 🔴 P0 | **iOS 母版合同优先** | 若当前处于 iOS-first 发布窗口，首页头部、白板头部、编辑器壳层、悬浮玻璃按钮必须对齐 `docs/release/ios_master_surface_contract.md`；Android 不得借共享页面反向加入口或改结构 | iOS 母版漂移，后续双端无法对齐 |
| 🔴 P0 | **受保护页面门禁** | 受保护页面未被用户明确点名时，禁止修改其文件清单中的入口、样式、子组件、保存/导航链路；共享组件/token 修改必须确认不会改变受保护页面表现 | 顺手改坏用户已确认的页面 |
| 🔴 P0 | **未明确处默认走系统规范** | 需求未写明的字号、字重、圆角、图标尺寸、阴影层级等，自动回落到 `sys-ui-design`；禁止局部自由发挥 | UI 漂移、同类页面不一致 |
| 🔴 P0 | **查询先查生产端** | 写 WHERE 前必须 `view_file` INSERT/UPDATE 函数，确认实际字段值；禁止凭印象假设 | status 猜错 → 全景白板空白（2026-03-29）|
| 🔴 P0 | **Ref-Sync** | 手势/闭包/interval 中读 state → 必须用 Ref 镜像同步 | 手势回调读旧 state，行为错乱 |
| 🔴 P0 | **级联删除** | deleteXxx 必须清理所有子表；新增子表必须更新 delete 函数 | DROP TABLE 但 INSERT 仍在引用 → 崩溃 |
| 🔴 P0 | **委托保存** | onSave 回调必须包含 DB 写入，不能只刷新 UI | 静默丢数据：onSave 仅调 loadData |
| 🔴 P0 | **架构边界** | ① `engines/` 只引用 `@shared/`，禁止反向依赖 `@features/` ② 提取引擎后立即删原文件，禁止留转发层 ③ 新建功能按领域归目录，不按创建时间就近放 | 技术债永久驻留 / 依赖关系隐形 |
| 🔴 P0 | **平台边界优先** | ① 平台问题先修 adapter / hook / shell，禁止先改共享页面补丁 ② `features/` 共享页面禁止新增业务性 `Platform.OS` ③ 只有手势/材质/键盘附件/系统桥这类高风险模块允许做 `.ios/.android` | 修 Android 伤 iOS / 双端功能分叉 |
| 🔴 P0 | **Skill 同步** | 功能、交互、UI、数据、平台合同变化后，必须同步更新对应 `mod-*` / `eng-*` / `sys-*` Skill 或 resource；若判断无需更新，收尾必须说明理由 | Skill 描述旧行为，后续修改继续复发 |
| 🔴 P0 | **RN/Expo 陷阱集** | ① `expo-image` 必须 `source={path}` 字符串，Bounceable 内图片尺寸放 `contentStyle` ② 同名路由跳转必须 `navigation.push()`，禁止 `navigate()` ③ 禁止 iOS-only API（`formSheet` / `sheetDetents` / `presentationStyle`），详情 route 统一走共享 modal 合同 | 图片不显示 / 数据串页 / Android crash |
| 🟡 P1 | **UI 改动自查** | ① 新增包裹层/动画 → 不得改变已有元素尺寸/间距 ② `style={[a,b,c]}` 多层时检查后者是否意外覆盖前者 | 胶囊变宽 / pillActive 被覆盖 |
| 🟡 P1 | **渲染降级** | 图表/可视化数据计算必须 try-catch，异常时渲染空白占位，**绝对禁止白屏崩溃** | 脏数据或边界 NaN → 整页白屏 |
| 🟡 P1 | **注释同步** | 功能交互语义改变时，同步更新：① 方法块级注释 ② 文件顶部 JSDoc 对应段落 | 注释腐烂 → 新人读错行为预期 |
| 🟢 P2 | **Promise.all + 重构保旧** | 多个独立 DB 查询并行，不串行 await；重构时注释旧代码，验证后再删 | 启动慢 / 回滚困难 |
| 🟢 P2 | **批量移动后重启 Metro** | `mv`/`cp`/`rm` 批量操作文件后，必须 `npx expo start -c` 重启 Metro | 移动文件后仍报 module not found |

---

## 反模式（绝对禁止）

| 等级 | 反模式 |
|------|--------|
| 🔴 | **没对齐就开工** — 还没确认理解一致，就直接开始实现 |
| 🔴 | **边界没确认就开工** — 未列清 `本次只改 / 明确不动 / 为什么够用 / 验证方式`，或用户未确认，就直接修改业务代码 |
| 🔴 | **发布窗口里继续扩主线** — 明明当前目标是 iOS 上架，却继续推进不直接服务于上架的功能或 Android 视觉细修 |
| 🔴 | **把局部收尾说成可上架** — 单个页面 / 模块 audit 通过，只能声明模块代码可收尾，不能替代 `health:ios-release` 和 App Store 证据门 |
| 🔴 | **在共享页面改坏 iOS 母版** — 为了修 Android，反向给首页 header、白板头部、编辑器壳层加第二套入口或第二套结构 |
| 🔴 | 改了功能合同但没回写对应 Skill/resource |
| 🔴 | **越界修改** — 用户未提及的文件/函数/样式，一律不动 |
| 🔴 | **未说明处自由发挥 UI** — 需求没写清楚，就擅自定字号/圆角/阴影/图标尺寸 |
| 🔴 | 凭印象写 WHERE 条件，不查 INSERT/UPDATE 生产端 |
| 🔴 | 手势回调读闭包 state 而非 ref |
| 🔴 | 平台问题直接在共享页面补丁修复，而不先判定 shared / adapter / platform-file 边界 |
| 🔴 | 在 `features/` 共享页面里新增业务性 `Platform.OS` 分叉 |
| 🔴 | 为单个平台问题长出第二套业务入口、第二个按钮或第二条动作链 |
| 🔴 | DROP TABLE 不 grep 确认零引用 |
| 🔴 | 新增子表不更新 deleteXxx 级联 |
| 🔴 | 提取引擎后留转发层而不立即删除原文件 |
| 🟡 | 涉及 UI 不读 `sys-ui-design` 就写样式 |
| 🟡 | 包裹层后不检查元素尺寸一致性 |
| 🟡 | 新建功能目录按创建时间而非领域划分 |
| 🟢 | God File > 1000 行 |

---

## 真正健康化（必须这样判断）

> “代码健康”不是指文件更短、warning 更少，而是系统能否继续正确演化。

- 真正健康的定义、反目标、6 条验收标准，见 `resources/health.md`
- 任何“已经健康 / 还不够健康 / 下一轮做什么”的判断，都必须先对照该文件
- 禁止把以下事项误判为健康终点：拆文件、降行数、批量 TS 化、只做 UI 清洁、只清 warning
- 对 Traceum 的健康判断，优先检查：产品语义对齐、数据契约、关键链路验证、逻辑结构、类型边界、工程门禁
- 对“仓库已经健康”的正式声称，必须附带 `npm run health:all` 的新鲜结果，并同步 `docs/health/health_checklist.md` 第 0 节快照

---

## 调试协议（NO FIXES WITHOUT ROOT CAUSE FIRST）

| 阶段 | 必做 | 禁止 |
|------|------|------|
| **1. 根因调查** | 读完整错误、复现、`git diff`、全局 `grep` 受影响代码 | "我觉得是 X，先改了试试" |
| **2. 模式分析** | 找同代码库正常工作的类似代码，逐差对比 | 跳过对比直接修 |
| **3. 假设检验** | 明确陈述假设、最小改动验证、单变量测试 | 一次改多处 |
| **4. 修复实施** | 修复根因（非症状）、验证无副作用 | 「顺手」改无关代码 |

**3 次失败规则**：连续 3 次修复无效 → 停止修复，质疑架构设计，向用户报告。

---

## Evidence Gate 核查清单

> **铁律：NO COMPLETION CLAIMS WITHOUT FRESH EVIDENCE。** 禁止「应该没问题」「大概修好了」。

- [ ] 🔴 若声称“收尾 / 可发布 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 选择结论等级，并报告自动证据、真机证据、外部证据、残余风险
- [ ] 🔴 `npx expo export --platform ios` 构建通过
- [ ] 🔴 若本轮涉及跨平台改动：`npx expo export --platform android` 也必须通过
- [ ] 🔴 若本轮涉及跨平台改动：已明确本次修复落在 shared / adapter / platform-file 哪一层
- [ ] 🔴 若本轮涉及跨平台改动：没有在 `features/` 共享页面新增业务性 `Platform.OS`
- [ ] 🔴 本次只实现了用户明确要求的功能，没有扩散影响其他功能
- [ ] 🔴 修改前已对齐 `本次只改 / 明确不动 / 为什么够用 / 验证方式`；若执行中需要越界，已重新获得确认
- [ ] 🔴 全局 `grep` 确认所有受影响实例已修改
- [ ] 🔴 功能/交互/UI/数据/平台合同变化 → 对应 `mod-*` / `eng-*` / `sys-*` Skill 或 resource 已同步；若未同步，已说明“合同未变化”的理由
- [ ] 🟡 删代码 → 全局搜索无残留引用
- [ ] 🟡 涉及 UI → 前后截图对比，确认无回归
- [ ] 🟡 涉及数据库 → 级联删除、backup 函数已更新
- [ ] 🟡 涉及手势 → 真机验证跟手性、长按阈值、冲突隔离
- [ ] 🟡 踩坑经验、复发风险 → 记入对应 resource（如 `resources/bug-patterns.md`、模块 resource 或系统规范）

---

## 深入资源（按需加载）

| 关键词 | 资源文件 |
|--------|---------|
| 健康化标准、验收口径 | `resources/health.md` |
| 修改范围、非回归、shared 层 | `resources/scope-guard.md` |
| 性能、useCallback、文件行数、命名 | `resources/performance.md` |
| Ref-Sync、Ref-Bridge、委托保存 | `resources/patterns.md` |
| 数据库、DELETE、级联、迁移 | `resources/database.md` |
| 跨平台、iOS-only、Android | `resources/cross-platform.md` |
| 平台任务自动加载 skill | `sys-platform-layering` |
| 平台分层门禁、平台补丁控制 | `docs/platform/platform_change_control_standard_2026-04-21.md` |
| iOS-first 发布窗口总方案 | `docs/release/ios_release_master_plan.md` |
| iOS 母版页面合同 | `docs/release/ios_master_surface_contract.md` |
| iOS 上架验收门 | `docs/release/ios_release_gate_checklist.md` |
| 发布收尾分层标准 | `docs/release/release_closure_standard.md` |
