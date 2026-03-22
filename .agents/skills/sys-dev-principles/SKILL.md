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
| 🟡 P1 | **先读 Skill** | 涉及 UI 先读 `sys-ui-design`，涉及手势先读 `sys-gesture-principles` | ← 2026-03-21 没读 skill 用了 borderColor |
| 🟡 P1 | **操作逻辑先行** | 先画视觉骨架 + 操作映射 → 用户确认 → 才写代码 | ← 未画骨架导致返工 |
| 🟡 P1 | **样式覆盖链** | `style={[a, b, c]}` 多层时检查后者是否意外覆盖前者 | ← pillActive 被 inline style 覆盖 |
| 🟡 P1 | **跨平台** | 禁止 iOS-only API（formSheet/sheetDetents） | ← Android 上 crash |
| 🟢 P2 | **Promise.all** | 多个独立 DB 查询并行，绝不串行 await | ← 性能：启动慢 |
| 🟢 P2 | **重构保旧** | 重构时注释旧代码，验证通过后再删 | ← 新代码有 bug 时无法快速回滚 |
| 🟢 P2 | **引擎层依赖** | `engines/` 只能 import `@shared/`，绝不 import `@features/` | ← 引擎是基础设施，不能反向依赖业务层 |

> 文件红线（>1000行拆分）、命名规范 → 查 `resources/performance.md`

## 深入资源（按需加载）

| 关键词 | 资源文件 |
|--------|---------|
| 修改范围、非回归、操作逻辑、shared层 | `resources/scope-guard.md` |
| 性能、useCallback、文件行数、命名 | `resources/performance.md` |
| Ref-Sync、Ref-Bridge、委托保存 | `resources/patterns.md` |
| 数据库、DELETE、级联、迁移 | `resources/database.md` |
| 跨平台、iOS-only、Android | `resources/cross-platform.md` |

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

## 修改后验证

- [ ] 🔴 编译通过
- [ ] 🟡 相关功能手动测试
- [ ] 🟡 删代码 → 全局搜索无残留引用
