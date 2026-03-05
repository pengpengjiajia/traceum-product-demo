---
description: 减熵 App 工程开发原则 — 修改代码前必须遵守的铁律
---

# 开发原则 Skill

> 本 Skill 是 `docs/development_principles.md` 的精炼版，在每次修改代码时自动执行。

## 🔴 修改范围守护（最高优先级）

**参照文档**：`docs/features/feature_inventory.md`

每次修改代码前，必须明确：

1. **声明修改范围** — 本次改动涉及哪些功能模块？哪些文件？
2. **声明不动范围** — 哪些已有功能**绝对不能被影响**？
3. **交叉检查** — 涉及的文件是否被其他模块引用？（grep_search）
4. **shared 层特别警惕** — `database/*.js`、`theme/*`、`context/*` 改动影响全局

```
✅ 正确：
  "本次修改 DaseinView.js 的 selectedActions 过滤逻辑。
   不影响：ActionCalendarView、ActionWeekView、日视图拖动。"

❌ 错误：
  直接开始改代码，不声明范围。
```

### shared 层修改规则

| 文件 | 修改前必须确认 |
|------|--------------|
| `database/core.js` | 所有表的迁移是否向后兼容 |
| `database/plans.js` | Schedule + Home 功能正常 |
| `database/items.js` | Home + Museum 功能正常 |
| `database/graph.js` | 图谱 + @引用 + 反向链接正常 |
| `theme/designTokens.js` | 所有页面 UI 不变形 |
| `theme/constants.js` | 灵魂色系 + 全局主题正常 |

## 修改前（必做）

1. **先理解，后动手** — 涉及第三方库的功能，先读官方文档、搜 GitHub Issues、写最小 Demo 验证
2. **影响评估** — `grep_search` 搜索所有调用方，列出受影响的文件，确认向后兼容
3. **Plan B** — 记录备选方案

## 修改中（铁律）

### 文件大小红线

| 类型 | 建议 | 最大 | 强制拆分 |
|------|------|------|----------|
| Screen（简单） | 400 | 500 | 拆组件 + Hook |
| Screen（复杂） | 600 | 800 | styles/modals/hooks 已分离 |
| Component | 250 | 350 | 拆子组件 |
| Hook | 150 | 200 | 按职责拆 |
| **任何文件 > 1000 行 → 必须立即拆分** |||

### 拆分信号

- `{/* --- Section --- */}` 注释分隔 → 拆组件
- 超过 3 个 `useState` 服务同一子功能 → 拆 Hook
- 一段 JSX 超过 40 行可独立 → 拆子组件
- 两处出现类似代码 → 抽取共用

### React Native 手势规则

```
优先级：内置 API > Gesture 组合 > manualActivation
❌ 绝不在手势回调中用 setTimeout 管激活
❌ 不在手势回调中直接读 useState（用 useRef）
✅ PanResponder 中通过 onPanResponderTerminationRequest 与 ScrollView 协商
```

### 状态安全

- 手势/setTimeout 回调中读数据 → **必须用 useRef**
- 改 state 前检查消费者数量和重渲染影响
- `useMemo([])` 空依赖回调中不读 state/props

### 删除代码时

1. 全局 `grep_search` 该名称
2. 列出所有引用位置
3. **逐一清理**
4. 编译验证
5. ❌ 绝不只删源头不删引用

## 修改后（验证）

- [ ] 编译通过
- [ ] 相关功能手动测试
- [ ] 删代码 → 全局搜索无残留引用

## 命名规范

```
文件：组件 PascalCase.js / Hook useXxx.js / 工具 camelCase.js
变量：scheduledActions, hourHeight, draggingEvent
  Ref → xxxRef / State → 名词 / Handler → handleXxx / Boolean → isXxx
导入顺序：React核心 → 第三方 → shared → 当前feature
```

## 反模式（绝对禁止）

1. 盲目试错开发（不理解 API 就反复修改）
2. God File（> 1000 行）
3. setTimeout 管理手势
4. 修改导出不清理引用
5. 手势回调中读 state
6. 一次改太多东西
7. 复制粘贴代码
8. 写完不编译就改下一步
