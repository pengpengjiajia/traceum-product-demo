---
name: sys-dev-principles
description: 减熵 App 工程开发原则 — 修改代码前必须自动遵守的铁律
depends: [sys-ui-design, sys-gesture-principles, sys-naming-and-data]
---

# 开发原则

> 适用场景：**任何代码修改**。AI 在修改代码前必须自动加载此 Skill。

## 铁律（按严重等级排序）

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **级联删除** | deleteXxx 必须清理所有子表；新增子表必须更新 delete | ← P0 崩溃：DROP TABLE 但 INSERT 仍在引用 |
| 🔴 P0 | **Ref-Sync** | 手势/闭包中读 state → 必须用 Ref 镜像同步 | ← 手势回调读到旧 state，行为错乱 |
| 🔴 P0 | **委托保存** | onSave 回调必须包含 DB 写入，不能只刷新 UI | ← 静默丢数据：onSave 只调了 loadData |
| 🟡 P1 | **声明范围** | 改前声明：改什么、不动什么、交叉引用了谁 | ← 多次改错文件影响无关功能 |
| 🟡 P1 | **视觉非回归** | 新增包裹层/动画 → 不得改变已有元素尺寸/间距 | ← 2026-03-21 双重 padding 胶囊变宽 |
| 🟡 P1 | **样式覆盖链** | `style={[a, b, c]}` 多层时检查后者是否意外覆盖前者 | ← pillActive 被 inline style 覆盖 |
| 🟡 P1 | **跨平台** | 禁止 iOS-only API（formSheet/sheetDetents） | ← Android 上 crash |
| 🔴 P0 | **expo-image source** | 必须 `source={path}` 字符串，禁止 `source={{ uri: path }}`；Bounceable 内图片尺寸必须放 `contentStyle` | ← `{ uri }` + absoluteFill 在 Bounceable 内图片不显示 |
| 🔴 P0 | **同名路由 push** | 从 A 页面进入同名路由 A 时必须用 `navigation.push()`，禁止 `navigate()` | ← navigate 复用当前实例，参数覆盖导致数据串页 + 返回栈丢失 |
| 🟡 P1 | **渲染降级** | 图表/可视化组件的数据计算管线（如 Catmull-Rom、σ 计算）必须包裹 try-catch，异常时渲染空白占位（空 SVG 或 `emptyText`），**绝对禁止白屏崩溃** | ← 脏数据或边界 NaN 导致整页白屏 |
| 🟢 P2 | **Promise.all** | 多个独立 DB 查询并行，绝不串行 await | ← 性能：启动慢 |
| 🔴 P0 | **查询先查生产端** | 写新 WHERE 条件前，必须先 `view_file` 对应的 INSERT/UPDATE 函数，确认实际存储的字段值；**禁止凭印象假设** | ← `status='active'` vs 实际 `'todo'`，全景白板空白（2026-03-29） |
| 🟢 P2 | **重构保旧** | 重构时注释旧代码，验证通过后再删 | ← 新代码有 bug 时无法快速回滚 |
| 🟢 P2 | **引擎层依赖** | `engines/` 只能 import `@shared/`，绝不 import `@features/` | ← 引擎是基础设施，不能反向依赖业务层 |
| 🟡 P1 | **注释同步** | 功能交互语义改变时，必须同步更新：① 方法块级注释（`/* ── 标题 ── */`）② 文件顶部 JSDoc 的对应段落 | ← 局部注释正确、标题注释腐烂 → 新人读错行为预期 |

> 文件红线（>1000行拆分）、命名规范 → 查 `resources/performance.md`

## 反模式（绝对禁止）

| 等级 | 反模式 |
|------|--------|
| 🔴 | DROP TABLE 不 grep 确认零引用 |
| 🔴 | 新增子表不更新 deleteXxx 级联 |
| 🔴 | 手势回调读闭包 state 而非 ref |
| 🟡 | 涉及 UI 不读 `sys-ui-design` 就写样式 |
| 🟡 | 包裹层后不检查元素尺寸一致性 |
| 🟢 | God File > 1000 行 |
| 🟢 | 内联 style/闭包传给 memo 子组件 |

## 深入资源（按需加载）

| 关键词 | 资源文件 |
|--------|---------|
| 修改范围、非回归、操作逻辑、shared层 | `resources/scope-guard.md` |
| 性能、useCallback、文件行数、命名 | `resources/performance.md` |
| Ref-Sync、Ref-Bridge、委托保存 | `resources/patterns.md` |
| 数据库、DELETE、级联、迁移 | `resources/database.md` |
| 跨平台、iOS-only、Android | `resources/cross-platform.md` |

## 调试协议（借鉴 Superpowers systematic-debugging）

> **铁律：NO FIXES WITHOUT ROOT CAUSE FIRST。** 看到症状就改代码 = 制造新 bug。

| 阶段 | 必做 | 禁止 |
|------|------|------|
| **1. 根因调查** | 读完整错误信息、复现、`git diff` 查最近改动、全局 `grep` 受影响代码 | "我觉得是 X，先改了试试" |
| **2. 模式分析** | 找同代码库中类似的正常工作代码、逐差对比 | "跳过对比直接修" |
| **3. 假设检验** | 明确陈述假设、最小改动验证、单变量测试 | 一次改多处 |
| **4. 修复实施** | 修复根因（非症状）、验证无副作用 | "顺手"改无关代码 |

**3 次失败规则**：连续 3 次修复无效 → **停止修复，质疑架构设计**。向用户报告并讨论是否需要重构。

## 核查清单（Evidence Gate）

> **铁律：NO COMPLETION CLAIMS WITHOUT FRESH EVIDENCE。** 禁止使用"应该没问题"、"大概修好了"。

- [ ] 🔴 全局 `grep` 确认所有受影响实例已修改（禁止只改一处就声称完成）
- [ ] 🔴 编译/构建通过
- [ ] 🟡 相关功能手动测试
- [ ] 🟡 删代码 → 全局搜索无残留引用
- [ ] 🟡 核对 SKILL 铁律表逐条打勾
- [ ] 🟡 SKILL 回写（新增的操作逻辑、踩坑经验）

