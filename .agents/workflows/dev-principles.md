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

### React Native 手势规则

```
优先级：内置 API > Gesture 组合 > manualActivation
❌ 绝不在手势回调中用 setTimeout 管激活
❌ 不在手势回调中直接读 useState（用 useRef）
✅ PanResponder 中通过 onPanResponderTerminationRequest 与 ScrollView 协商
```

### 🔴 PanResponder Ref-Sync 铁律

**`useRef(PanResponder.create({...}))` 的回调在组件整个生命周期中只创建一次！**
里面通过闭包捕获的 props/state **永远是挂载时的初始值**，后续 re-render 不会更新。

```javascript
// ❌ 致命陷阱：PanResponder 闭包捕获了初始 item/onPress
const pan = useRef(PanResponder.create({
    onPanResponderRelease: () => onPress?.(item),  // item 永远是旧的！
})).current;

// ✅ 正确：Ref-Sync 模式 — 每次 render 同步最新值到 ref
const itemRef = useRef(item);
itemRef.current = item;                // ← 每次 render 更新
const onPressRef = useRef(onPress);
onPressRef.current = onPress;

const pan = useRef(PanResponder.create({
    onPanResponderRelease: () => onPressRef.current?.(itemRef.current),
})).current;
```

**适用场景**：WhiteboardCard、PortDot 等所有用 `useRef(PanResponder.create())` 的组件。

### 🍎 Native First 原则（铁律）

**能用 iOS 原生的就用原生的，绝不自己造轮子。**

| 场景 | ✅ 原生方案 | ❌ 禁止 |
|------|-----------|--------|
| Modal 下滑关闭 | `presentationStyle="pageSheet"` | 自定义 `useSwipeToDismiss` + PanResponder |
| Modal 背景暗化 | `pageSheet` 系统自带 | 手动 `BlurView` + `Animated.View` overlay |
| 弹出菜单 | `ActionSheetIOS` | 自定义 Modal 模拟 |
| 滑动返回 | 系统导航手势 | 自定义 PanResponder 截获 |
| 列表下拉刷新 | `RefreshControl` | 手写 PanResponder 拉动逻辑 |

**判断标准**：如果 iOS SDK / React Native 内置组件已有此功能，直接用。
只在原生方案无法满足精准 UI 需求时，才考虑自定义实现。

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
9. 内联闭包传给 React.memo 子组件（memo 失效）
10. JSX 内执行 .filter()/.reduce()（每帧重算）
11. **自己实现 iOS 已有的原生功能**（Modal dismiss、ActionSheet 等）
12. **PanResponder 闭包直接引用 props/state**（Ref-Sync 铁律，见上方）
13. **导航只传 id 不传完整数据**（详情页内容丢失）
14. **多个独立 DB 查询串行 await**（应 Promise.all 并行）
15. **循环中 Array.find() 查找**（应预构建 Map）
16. **内联 style={{}} 传给 memo 子组件**（每帧新引用破坏 memo）

## 错误处理与防御性编程

```javascript
// ✅ 数据库操作必须 try-catch
const loadData = async () => {
    try {
        const data = await getPlans();
        setPlans(data);
    } catch (error) {
        console.error('加载失败:', error);
        Alert.alert('加载失败', '请稍后再试');
    }
};

// ✅ 空值防御：可选链 + 默认值
const title = action?.title || '未命名';
const items = category?.items ?? [];

// ✅ 函数入口防御性检查
if (!draggingEventRef.current) return;
```

## 项目目录结构

```
src/
├── features/          ← 按功能模块划分（Feature-Sliced Design）
│   ├── Home/          ← 照面空间
│   │   ├── screens/   ← 页面
│   │   ├── components/← 专用 UI 组件
│   │   ├── hooks/     ← 专用逻辑 Hook
│   │   └── utils/
│   ├── Schedule/      ← 此在空间
│   ├── Museum/        ← 博物馆
│   ├── Thought/       ← 涌现空间
│   └── Profile/       ← 个人设置
├── shared/            ← 跨功能共享
│   ├── components/    ← 通用 UI（Bounceable、GlassCard、TimeRiver、EnergyArc 等）
│   ├── database/      ← 数据库操作
│   ├── hooks/         ← 通用 Hook
│   ├── context/       ← 全局 Context（WallpaperContext 等）
│   ├── theme/         ← designTokens + constants
│   ├── utils/         ← 通用工具
│   └── services/      ← 外部服务封装
└── navigation/        ← 导航配置

放置规则：被多 feature 使用 → shared/ ；否则 → features/[当前功能]/
```
