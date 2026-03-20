---
description: 减熵 App 工程开发原则 — 修改代码前必须遵守的铁律
---

# 开发原则 Skill

> 本 Skill 是 `docs/development_principles.md` 的精炼版，在每次修改代码时自动执行。

## 🔴 修改范围守护（最高优先级）

**参照文档**：`docs/APP_OVERVIEW.md`

每次修改代码前，必须明确：

1. **声明修改范围** — 本次改动涉及哪些功能模块？哪些文件？
2. **声明不动范围** — 哪些已有功能**绝对不能被影响**？
3. **交叉检查** — 涉及的文件是否被其他模块引用？（grep_search）
4. **shared 层特别警惕** — `database/*.js`、`theme/*`、`context/*` 改动影响全局

```
✅ 正确：
  "本次修改 DaseinView.js 的 selectedActions 过滤逻辑。
   不影响：ActionCalendarView、ActionWeekView、日视图拖动。"
  "DaseinView 已拆分为 DaseinView.js + useDaseinData.js
   + GoalHierarchyTabs.js + LinkedThoughtsSection.js，
   本次只改 useDaseinData 的数据加载逻辑。"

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
| `database/pomodoro.js` | 专注计时 + 时间河流 + EnergyArcDetail 正常 |
| `theme/designTokens.js` | 所有页面 UI 不变形 |
| `theme/constants.js` | 灵魂色系 + 全局主题正常 |
| `components/ui/Bounceable.js` | 物理弹簧触控全局生效，无动画卡顿 |
| `components/charts/TimeRiver.js` | 主页河流可视化正常，EMA 趋势线不断裂 |
| `components/charts/EnergyArc.js` | 目标详情页迷你弧线 + EnergyArcDetail 屏幕正常 |

## 🔴 操作逻辑先行（最高优先级，与修改范围守护并列）

**任何功能的开发/修改，必须先与用户讨论清楚操作逻辑，写入代码文件头部，经用户确认后才能动手写代码。**

### 强制执行流程

```
第 1 步：讨论 — 和用户共同梳理操作逻辑
         输出：文字描述的交互流 + 状态 + 存储映射
         ⚠ 涉及 UI 时，必须同时参照 ui-design.md 的视觉标准
           （灵魂色规范、同色光晕、无界设计、字体策略等）

第 2 步：写入 — 将确认的逻辑写入对应代码文件头部注释
         位置：组件/Hook 文件的最顶部 JSDoc 块
         格式：【操作流】【状态指示】【存储映射】
         涉及 UI 时追加：【视觉规范】引用哪些 ui-design 标准

第 3 步：确认 — 请用户审阅代码头部注释
         ⛔ 未经确认不得进入第 4 步

第 4 步：开发 — 严格按照头部注释描述的逻辑编写代码
         开发中如发现逻辑需调整 → 回到第 1 步重新讨论
         UI 代码必须遵守 ui-design.md 中的规范（同色光晕、
         克制灵魂色、Bounceable、字体等），不得自行发明视觉风格
```

### ⛔ 禁止行为

- ❌ 没讨论操作逻辑就直接写代码
- ❌ 操作逻辑只存在于聊天记录中，未写入代码文件
- ❌ 写入了操作逻辑但未经用户确认就开始开发
- ❌ 开发中发现逻辑有问题，不回退讨论直接改
- ❌ 涉及 UI 的改动不查阅 `ui-design.md` 就写样式代码

### 头部注释格式模板

```javascript
/**
 * 【操作流】
 *   用户动作 → 视觉反馈 → 状态变化 → 动画效果
 *
 * 【状态指示】
 *   完成态/未完成态/进行态各自的视觉表现
 *
 * 【存储映射】
 *   操作 A：table_x(INSERT) + table_y(INSERT)
 *   取消 A：table_x(DELETE) + table_y(DELETE)
 *
 * 【手势交互详见】→ useXxx.js（如有拆分）
 */
```

### 已有范例

- `DaseinView.js` — 当下行动完整操作逻辑
- `useEnergySwipe.js` — 能量条手势交互流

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

### 模块化模板（已验证）

```
大组件拆分公式：
  主组件.js       → UI 骨架 + 手势 + overlay（< 800 行）
  useXxxData.js   → 数据加载 + 状态管理 + useMemo 计算
  子组件A.js      → 独立 UI 区块（React.memo 包裹）
  子组件B.js      → 独立 UI 区块（React.memo 包裹）
  主组件.styles.js → StyleSheet（可选，行数多时分离）
```

### 🔴 性能优化铁律

```
✅ 渲染函数（renderItem/renderAction）→ useCallback
✅ JSX 内 .filter()/.reduce()/.map() 计算 → useMemo 预算
✅ 传给 React.memo 子组件的回调 → useCallback 稳定引用
✅ IIFE {(() => { ... })()} → 提取到 useMemo 或子组件
✅ overlay/modal 的 onClose/onComplete → useCallback 而非内联箭头
✅ 物理弹簧触控 → 使用 Bounceable 组件（自带 useNativeDriver 动画）
❌ 避免使用 TouchableOpacity → 廉价的透明度闪烁，缺乏物理沉浸感
❌ 内联 async 回调（onPress={async () => {...}}）→ 提取 handleXxx
❌ 传 new Object/Array 字面量给 memo 子组件（每帧新引用）
```

### 🔴 异步与数据查询性能铁律

```
✅ 多个独立 DB 查询 → Promise.all 并行（绝不串行 await）
✅ 循环中的 Array.find() → 预构建 Map，用 Map.get() O(1) 查找
✅ Navigation focus listener → 加时间戳节流（≤3s 跳过）
✅ 全量加载只取一条 → 新增按条件查询的 DB 函数
✅ useMemo 中的 EMA / reduce 计算 → 确保依赖项精确
❌ handleFullRefresh 中 7 个串行 await（应 Promise.all）
❌ plans.find() 在循环中（O(N×M) → Map 预构建 O(N)）
❌ NavigationFocus 每次切 Tab 全量重加载（应节流）
❌ 内联 style={{}} 传给 React.memo 子组件（每帧新引用，memo 失效）
```

### 🔴 手势规则

> **详见 `gesture-principles.md`**（跟手准则、PanResponder Ref-Sync 铁律、Bounceable 缩放规范、已保护交互清单）。
> 涉及任何拉动/滑动/捏合手势时，必须先阅读该文件。

### 🔴 全屏覆盖层（Overlay）铁律

**所有全屏 Overlay 必须覆盖状态栏区域（status bar），不允许露出底层背景。**

```
✅ 正确：top: 0 + paddingTop: insets.top（白色/背景色覆盖全屏）
❌ 错误：top: insets.top（状态栏区域透明，露出底层 wallpaper）
```

### 状态安全

- 手势/setTimeout 回调中读数据 → **必须用 useRef**
- PanResponder 闭包中引用 props/state → **必须用 Ref-Sync 模式**
- 改 state 前检查消费者数量和重渲染影响
- `useMemo([])` 空依赖回调中不读 state/props

### 导航数据完整性

- 导航到详情页（如 BioDetail）时，**必须传完整数据或由详情页自行从 DB 加载**
- 只传 `{ id, title }` 而不传 `content` 会导致内容丢失
- **已有安全网**：`useBioEditor` 在 `bioItem.id` 存在时会自动从 DB 回填空字段

### 删除代码时

1. 全局 `grep_search` 该名称
2. 列出所有引用位置
3. **逐一清理**
4. 编译验证
5. ❌ 绝不只删源头不删引用

### 🧹 代码清洁指令（仅在用户下达清洁/审计指令时执行）

> **触发条件**：用户明确要求"清理"、"审查残留"、"清理死代码"等。日常开发中不主动执行。

**核心原则：删除是递归的。删掉 A 后，A 的消费者 B 可能变成死代码。**

#### 执行清单（一次性跑完，不分多轮）

```
第 1 步：列出目标目录下所有文件，确定审计范围

第 2 步：对每个文件逐行检查
  □ 每个 import → grep 确认被引用文件是否存在
  □ 每个 export / return 的 symbol → grep 确认是否有外部消费者
  □ 每个 useState / useRef / useCallback / useMemo
    → 在 JSX 和其他函数中是否实际被引用
  □ 每个常量 / style entry → 是否有引用

第 3 步：递归检查（关键！）
  每删一批代码后，立刻对其下游做交叉引用：
  - 删了 文件A → A 的 style/hook export 是否变成了死代码？
  - 删了 functionX → functionX 的参数、import 是否变死？
  - 删了 exportY → 这个 export 的内部依赖是否可以一起删？

第 4 步：合并清理
  将所有发现汇总到一份清单，一次性通知用户审批
  ⛔ 不要分轮"发现→清理→发现→清理"

第 5 步：验证
  - grep 确认所有被删符号零引用
  - 确认所有 import 指向存在的文件
```

#### 常见遗漏模式

| 模式 | 示例 |
|------|------|
| **参数透传死亡** | `draggingItem={null}` 永远 null → 接收方的相关渲染分支全死 |
| **Hook return 膨胀** | Hook 返回 15 个值，消费者只用 5 个 → 10 个死 export |
| **Style 文件发胖** | 旧组件删了，但 styles 文件里的 30 个 entry 没人清 |
| **空壳 stub** | 文件只剩 `// DELETED` 注释，占位但无意义 |
| **import 链死亡** | A import B，B 只被 A 用 → 删 A 时 B 也是死文件 |
| **定义未绑定** | `const handleXxx = useCallback(...)` 定义了但从未传给 JSX |
| **state 只写不读** | `setHoveredTab(tab)` 写了但 `hoveredTab` 从未在 render 中使用 |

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
3. 修改导出不清理引用
4. 一次改太多东西
5. 复制粘贴代码
6. 写完不编译就改下一步
7. 内联闭包传给 React.memo 子组件（memo 失效）
8. JSX 内执行 .filter()/.reduce()（每帧重算）
9. **导航只传 id 不传完整数据**（详情页内容丢失）
10. **多个独立 DB 查询串行 await**（应 Promise.all 并行）
11. **循环中 Array.find() 查找**（应预构建 Map）
12. **内联 style={{}} 传给 memo 子组件**（每帧新引用破坏 memo）
13. 手势相关反模式 → 见 `gesture-principles.md`
14. **使用 iOS-only / Android-only 原生 API 而未做跨平台兼容**

## 🔴 跨平台兼容性铁律

**本项目目标：iOS + Android 双平台发布。所有代码必须跨平台可用。**

### 禁止使用的 iOS-only API

| ❌ 禁止 | ✅ 替代方案 |
|---------|-----------|
| `presentation: 'formSheet'` | RN `Modal` + `Animated` 底部弹出 |
| `sheetAllowedDetents` / `sheetGrabberVisible` | 自建抓取手柄 + 动画高度 |
| `UIBlurEffect` 原生调用 | `expo-blur`（已跨平台，Android 部分降级） |
| iOS-only `ActionSheetIOS` | RN `Alert` 或自建 ActionSheet 组件 |

### 安全可用的跨平台技术

| ✅ 安全 | 说明 |
|---------|------|
| `react-native-svg` | 纯 JS SVG 渲染 |
| `d3-force` | 纯 JS 计算库 |
| `expo-haptics` | Android 自动降级为系统振动 |
| `react-native-gesture-handler` | 跨平台手势 |
| RN `Modal` + `Animated` | 原生跨平台弹出层 |
| `react-native-safe-area-context` | 跨平台安全区 |

### 可条件使用的 API

需用 `Platform.OS` 包裹，提供双平台实现：

```javascript
// ✅ 正确：条件使用
if (Platform.OS === 'ios') {
    // iOS 特有优化
} else {
    // Android 兼容方案
}

// ❌ 错误：无保护使用 iOS-only API
options: { presentation: 'formSheet' }
```

## 错误处理

- 数据库操作必须 `try-catch` + `console.error` + 用户提示
- 空值防御：可选链 `?.` + 默认值 `|| ''` / `?? []`
- 函数入口防御性检查：`if (!ref.current) return`

## 项目目录结构

> 详见 `docs/APP_OVERVIEW.md`。核心规则：被多 feature 使用 → `shared/`；否则 → `features/[当前功能]/`
