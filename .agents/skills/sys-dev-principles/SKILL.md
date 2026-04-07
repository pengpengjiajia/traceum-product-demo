---
name: sys-dev-principles
description: 减熵 App 工程开发原则 — 修改代码前必须自动遵守的铁律
depends: [sys-ui-design, sys-gesture-principles, sys-naming-and-data]
---

# 开发原则

> 适用场景：**任何代码修改**。AI 在修改代码前必须自动加载此 Skill。

---

## ⚡ 三条最重要的铁律（在这里先说一遍）

> 这三条违反一条，其余写得再好都白费。

### 1. 范围对齐 — 只改被要求的部分

**改代码之前，必须声明：① 改哪个文件/函数 ② 不动什么 ③ 为什么范围足够。**
用户同意后才写代码。未被提及的文件、函数、样式、注释、import — **一律不动**。
「顺手优化」「顺手修复」「顺手规范化」= 越界，**全部禁止**。

### 2. 查询先查生产端 — 禁止凭印象假设

**写 WHERE 条件前，必须先 `view_file` 对应的 INSERT/UPDATE 函数，确认实际存储的字段值。**
禁止假设 `status='active'`，实际可能是 `'todo'`。猜错 → 全景白屏，数据全丢。

### 3. Ref-Sync — 手势/闭包必须用 Ref 读 state

**手势回调、PanResponder、setInterval 内读 state → 必须用 Ref 镜像同步。**
闭包里的 state 是快照，不是实时值。读闭包 state = 行为错乱。

---

## 铁律表（12 条，按严重等级）

| 等级 | 铁律 | 约束 | ← 违反后果 |
|------|------|------|-----------|
| 🔴 P0 | **范围对齐** | 改前声明范围，用户同意后动手；只改被提及的部分；禁止越界「顺手」改动 | 越界改动引入新 bug，定位成本 ×10 |
| 🔴 P0 | **查询先查生产端** | 写 WHERE 前必须 `view_file` INSERT/UPDATE 函数，确认实际字段值；禁止凭印象假设 | status 猜错 → 全景白板空白（2026-03-29）|
| 🔴 P0 | **Ref-Sync** | 手势/闭包/interval 中读 state → 必须用 Ref 镜像同步 | 手势回调读旧 state，行为错乱 |
| 🔴 P0 | **级联删除** | deleteXxx 必须清理所有子表；新增子表必须更新 delete 函数 | DROP TABLE 但 INSERT 仍在引用 → 崩溃 |
| 🔴 P0 | **委托保存** | onSave 回调必须包含 DB 写入，不能只刷新 UI | 静默丢数据：onSave 仅调 loadData |
| 🔴 P0 | **架构边界** | ① `engines/` 只引用 `@shared/`，禁止反向依赖 `@features/` ② 提取引擎后立即删原文件，禁止留转发层 ③ 新建功能按领域归目录，不按创建时间就近放 | 技术债永久驻留 / 依赖关系隐形 |
| 🔴 P0 | **RN/Expo 陷阱集** | ① `expo-image` 必须 `source={path}` 字符串，Bounceable 内图片尺寸放 `contentStyle` ② 同名路由跳转必须 `navigation.push()`，禁止 `navigate()` ③ 禁止 iOS-only API（formSheet/sheetDetents） | 图片不显示 / 数据串页 / Android crash |
| 🟡 P1 | **UI 改动自查** | ① 新增包裹层/动画 → 不得改变已有元素尺寸/间距 ② `style={[a,b,c]}` 多层时检查后者是否意外覆盖前者 | 胶囊变宽 / pillActive 被覆盖 |
| 🟡 P1 | **渲染降级** | 图表/可视化数据计算必须 try-catch，异常时渲染空白占位，**绝对禁止白屏崩溃** | 脏数据或边界 NaN → 整页白屏 |
| 🟡 P1 | **注释同步** | 功能交互语义改变时，同步更新：① 方法块级注释 ② 文件顶部 JSDoc 对应段落 | 注释腐烂 → 新人读错行为预期 |
| 🟢 P2 | **Promise.all + 重构保旧** | 多个独立 DB 查询并行，不串行 await；重构时注释旧代码，验证后再删 | 启动慢 / 回滚困难 |
| 🟢 P2 | **批量移动后重启 Metro** | `mv`/`cp`/`rm` 批量操作文件后，必须 `npx expo start -c` 重启 Metro | 移动文件后仍报 module not found |

---

## 反模式（绝对禁止）

| 等级 | 反模式 |
|------|--------|
| 🔴 | **越界修改** — 用户未提及的文件/函数/样式，一律不动 |
| 🔴 | 凭印象写 WHERE 条件，不查 INSERT/UPDATE 生产端 |
| 🔴 | 手势回调读闭包 state 而非 ref |
| 🔴 | DROP TABLE 不 grep 确认零引用 |
| 🔴 | 新增子表不更新 deleteXxx 级联 |
| 🔴 | 提取引擎后留转发层而不立即删除原文件 |
| 🟡 | 涉及 UI 不读 `sys-ui-design` 就写样式 |
| 🟡 | 包裹层后不检查元素尺寸一致性 |
| 🟡 | 新建功能目录按创建时间而非领域划分 |
| 🟢 | God File > 1000 行 |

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

- [ ] 🔴 `npx expo export --platform ios` 构建通过
- [ ] 🔴 全局 `grep` 确认所有受影响实例已修改
- [ ] 🟡 删代码 → 全局搜索无残留引用
- [ ] 🟡 涉及 UI → 前后截图对比，确认无回归
- [ ] 🟡 涉及数据库 → 级联删除、backup 函数已更新
- [ ] 🟡 涉及手势 → 真机验证跟手性、长按阈值、冲突隔离
- [ ] 🟡 SKILL 回写（新增操作逻辑、踩坑经验记入 `resources/bug-patterns.md`）

---

## 深入资源（按需加载）

| 关键词 | 资源文件 |
|--------|---------|
| 修改范围、非回归、shared 层 | `resources/scope-guard.md` |
| 性能、useCallback、文件行数、命名 | `resources/performance.md` |
| Ref-Sync、Ref-Bridge、委托保存 | `resources/patterns.md` |
| 数据库、DELETE、级联、迁移 | `resources/database.md` |
| 跨平台、iOS-only、Android | `resources/cross-platform.md` |
