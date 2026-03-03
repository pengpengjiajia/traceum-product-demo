# 减熵 — 工程开发原则 v1.1

> *"软件的核心问题不是技术，而是复杂度管理。"* — Fred Brooks
>
> *"任何超过 300 行的函数/文件，都是在向未来的自己宣战。"*

---

## 总纲：为什么需要这份文档

本项目在迭代过程中暴露了以下系统性问题：

| 问题 | 典型案例 | 根因 |
|------|---------|------|
| 文件过大，改一个功能要翻 3000 行 | `AddItemScreen.js`(3360行)、`ThoughtsScreen.js`(2882行) | 缺乏拆分意识 |
| 改 A 功能，B 功能坏了 | 日历手势重写导致滚动失效 | 高耦合、无隔离 |
| 盲目试错，越改越乱 | `manualActivation` → 不行 → `activateAfterLongPress` → 不行 → 再改 | 不理解平台 API 就动手 |
| 废弃代码残留引发运行时错误 | `loadGoalMilestones is not a function` | 删功能不删引用 |

**这份文档不是建议，而是必须遵守的铁律。**

---

## 一、先理解，后动手（Research-First）

### 🔴 铁律：在写第一行代码之前，必须证明自己理解了问题

**反面教材**（日历手势重写）：

```
第1次尝试：activateAfterLongPress(200) → 不行
第2次尝试：manualActivation(true) + setTimeout → 不行
第3次尝试：换 RNGH ScrollView → 还是不行
第4次尝试：manualActivation + stateManager → 滚动坏了
第5次尝试：LongPress 替代 Pan → 滚动好了但拖动坏了
第6次尝试：回到 activateAfterLongPress(400) → 仍有问题
```

6 次盲目尝试，每次引入新 bug。这不是开发，是赌博。

### ✅ 正确流程

```
1. 阅读官方文档的相关章节（不是扫一眼，是逐字读）
2. 查找该 API/库的 GitHub Issues（"ScrollView" + "Pan" 等关键词）
3. 写一个最小可运行 Demo（<50 行），验证核心假设
4. 假设验证通过后，再在项目中实现
5. 每一步都编译检查，确认无副作用
```

### 执行检查清单

在开始实现**任何**涉及第三方库的功能前，必须回答：

- [ ] 我读了这个 API 的官方文档了吗？（哪一页？）
- [ ] 这个 API 在我们的环境中（Expo, RNGH ScrollView 内部）是否有已知限制？
- [ ] 我是否在最小 Demo 中验证了核心假设？
- [ ] 如果我的方案不行，Plan B 是什么？

---

## 二、高内聚，低耦合（Cohesion & Coupling）

### 🔴 铁律：一个文件只做一件事，一个函数只解决一个问题

### 2.1 文件大小强制约束

| 文件类型 | 建议行数 | 最大行数 | 超过后必须拆分 |
|---------|---------|---------|---------------|
| Screen（简单页面） | **400 行** | **500 行** | 拆出子组件 + 自定义 Hook |
| Screen（复杂页面） | **600 行** | **800 行** | styles/modals/hooks 必须已分离 |
| Component（组件） | **250 行** | **350 行** | 拆出更小的子组件 |
| Hook（逻辑） | **150 行** | **200 行** | 按职责拆分为多个 Hook |
| 工具/数据库函数 | **200 行** | **300 行** | 按领域拆分 |
| StyleSheet 文件 | **400 行** | **500 行** | 按组件拆分 |

> **🔴 强制红线（必须立即拆分）：**
> - 任何文件 > **1000 行**
> - 任何单一函数 > **100 行**
> - 一个文件中 > **6 个 `useState`** 服务于不同子功能
> - 内联 `StyleSheet.create` + 组件逻辑同文件 > **500 行**（必须分离 styles）
>
> **「复杂页面」定义**：含以下任意两项：多种视图模式切换、手势交互、日历/图表、
> 多个 Modal、内联编辑。仅单一表单或列表的页面视为简单页面。

### 2.2 组件拆分原则

**何时拆分**：
- 组件内出现 `{/* --- Section --- */}` 注释分隔不同区域 → 拆
- 有超过 3 个 `useState` 服务于同一子功能 → 拆成自定义 Hook
- 一段 JSX 超过 40 行且可独立 → 拆成子组件
- 两个地方出现类似代码 → 抽取共用组件

**拆分示例**：

```
❌ 错误：一个 3000 行的 AddItemScreen.js 包含
  - 基本信息表单
  - 状态生命周期管理
  - 图片选择器
  - 关联实体选择器
  - 告别流程
  - 自定义属性编辑
  - ... 全部挤在一个文件里

✅ 正确：
  AddItemScreen.js (200行) — 布局编排，像导演
  ├── hooks/useItemForm.js — 表单状态管理
  ├── hooks/useItemLifecycle.js — 状态生命周期
  ├── components/ItemBasicInfo.js — 基本信息区
  ├── components/ItemStatusHistory.js — 状态历史
  ├── components/ItemImagePicker.js — 图片选择
  ├── components/FarewellFlow.js — 告别流程
  └── components/CustomAttributes.js — 自定义属性
```

### 2.3 Hook 使用原则

```
✅ 好的 Hook：
  useItemForm() → 只管表单数据和验证
  useItemLifecycle() → 只管状态切换逻辑
  useScheduleData() → 只管规划数据的加载

❌ 坏的 Hook：
  useEverything() → 管数据加载、管 UI 状态、管导航、管弹窗
```

---

## 三、最小影响原则（Minimal Impact）

### 🔴 铁律：改一个功能，不能让其他功能坏掉

### 3.1 修改前的影响评估

在修改任何文件前，必须：

```
1. 搜索：谁在调用我要改的函数/组件？（grep_search）
2. 列出：我的改动会影响哪些调用方？
3. 确认：这些调用方的行为会发生变化吗？
4. 如果会 → 一起改，或提供向后兼容
```

### 3.2 删除代码时的清扫规则

**反面教材**：删除了 `useScheduleData` 中的 `loadGoalMilestones`，但忘了清理 `ThoughtsScreen.js` 中的引用 → 运行时崩溃。

**铁律**：

```
删除一个导出函数/变量时：
1. 全局搜索该名称（grep_search）
2. 列出所有引用位置
3. 逐一清理
4. 编译验证
5. ❌ 绝不只删源头不删引用
```

### 3.3 状态安全原则

```
✅ 改变 state 前检查：
  - 这个 state 有几个消费者？
  - 改变它会触发哪些重新渲染？
  - 是否需要改用 useRef 来避免不必要的渲染？

❌ 禁止：
  - 在 setTimeout/setInterval 中直接读 state（闭包陷阱）
  - 在手势回调中直接读 state（用 useRef 代替）
  - 在 useMemo([]) 依赖为空的回调中读 state/props（永远是初始值）
```

---

## 四、React Native 手势与交互开发原则

### 🔴 铁律：原生手势系统比 JS 层更可靠——尽可能使用原生 API

### 4.1 RNGH 使用守则

```
优先级（从高到低）：
1. 使用内置手势 API（activateAfterLongPress, minDistance 等）
2. 使用 Gesture 组合 API（Exclusive, Simultaneous, Race）
3. 只有无法用上述解决时，才考虑 manualActivation
4. ❌ 绝不在手势回调中使用 setTimeout 管理激活逻辑
```

### 4.2 ScrollView 内手势规则

```
在 RNGH ScrollView 内部使用手势时：
- Gesture.Tap() → ✅ 安全，不阻塞滚动
- Gesture.LongPress() → ✅ 安全，离散手势
- Gesture.Pinch() → ✅ 安全，双指手势
- Gesture.Pan().activateAfterLongPress(N) → ⚠️ 需验证
- Gesture.Pan().manualActivation(true) → ❌ 会阻塞 ScrollView
- Gesture.Pan()（无约束） → ❌ 会阻塞 ScrollView
```

### 4.3 手势与状态隔离

```
✅ 手势回调中读数据 → 必须用 useRef
✅ 手势回调中写数据 → 用 setState（触发渲染）或 useRef（不触发渲染）
❌ 手势回调中直接读 useState 的值 → 闭包陷阱，永远读到旧值
❌ 在 setTimeout 内调用 stateManager.activate() → 可能已过期
```

---

## 五、编码风格与命名

### 5.1 命名规范

```
文件命名：
  组件 → PascalCase.js（如 EventBlock.js）
  Hook → camelCase.js，use 前缀（如 useScheduleData.js）
  工具 → camelCase.js（如 timeUtils.js）

变量命名：
  ✅ scheduledActions, hourHeight, draggingEvent
  ❌ list, data, temp, flag, x, y（除循环变量外）

  Ref → xxxRef（如 scrollViewRef, draggingEventRef）
  State → 名词（如 hourHeight, creatingBlock）
  Handler → handleXxx / onXxx（如 handleDragEnd, onPress）
  Boolean → isXxx / hasXxx（如 isCompact, hasQuantifiableUnit）
```

### 5.2 注释规范

```
✅ 必须注释的场景：
  - 不显而易见的业务逻辑（为什么这样做，不只是做了什么）
  - 数学计算（公式的含义）
  - 变通方案（为什么不用"正常"的方式）
  - 第三方 API 的已知限制

❌ 不需要的注释：
  - // 设置状态
  - // 返回结果
  - 代码本身就能说明的事情
```

### 5.3 导入顺序

```javascript
// 1. React / React Native 核心
import React, { useState, useRef, useMemo } from 'react';
import { View, Text, Alert } from 'react-native';

// 2. 第三方库
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

// 3. 项目内 shared 模块
import { useTheme } from '@shared/context/ThemeContext';
import { getPlans } from '@shared/database';

// 4. 当前 feature 内的模块
import { useScheduleData } from '../hooks/useScheduleData';
import EventBlock from './EventBlock';
```

---

## 六、错误处理与防御性编程

### 6.1 数据库操作

```javascript
// ✅ 正确：try-catch + 用户友好提示
const loadData = async () => {
    try {
        const data = await getPlans();
        setPlans(data);
    } catch (error) {
        console.error('加载规划失败:', error);
        Alert.alert('加载失败', '请稍后再试');
    }
};

// ❌ 错误：裸调用，异常直接崩溃
const loadData = async () => {
    const data = await getPlans();
    setPlans(data);
};
```

### 6.2 空值防御

```javascript
// ✅ 使用可选链和默认值
const title = action?.title || '未命名';
const items = category?.items ?? [];
const count = habitLogs?.[planId]?.size || 0;

// ❌ 直接访问深层属性
const title = action.title;
const items = category.items;
```

### 6.3 类型断言（即使不用 TypeScript）

```javascript
// 在关键函数入口处，用断言保护
const handleDragEnd = useCallback(() => {
    if (!draggingEventRef.current) return; // 防御性前置检查
    const evData = draggingEventRef.current;
    // ...
}, []);
```

---

## 七、性能意识

### 7.1 避免不必要的渲染

```javascript
// ✅ 用 useMemo 缓存计算结果
const sortedActions = useMemo(() =>
    [...actions].sort((a, b) => a.start_time.localeCompare(b.start_time)),
[actions]);

// ✅ 用 useCallback 稳定回调引用
const handlePress = useCallback((action) => {
    onActionPress(action);
}, [onActionPress]);

// ❌ 每次渲染都创建新函数/新数组
<EventBlock onPress={(action) => onActionPress(action)} />
```

### 7.2 长列表优化

```
- 超过 20 个同类项 → 使用 FlatList，不要用 ScrollView + map
- FlatList 必须提供 keyExtractor
- 复杂列表项 → 用 React.memo 包裹
```

### 7.3 手势性能

```
- 手势回调中不要 setState（使用 useRef + setNativeProps 或 Animated）
- 拖拽位置更新 → 尽量用 Animated/Reanimated，不走 JS 桥
- 如果必须用 setState → 使用 throttle/debounce
```

---

## 八、修改流程检查清单

**每次修改代码前，必须按此清单执行：**

### 修改前

- [ ] 我完全理解了要解决的问题吗？
- [ ] 我读了相关 API 的文档吗？
- [ ] 我评估了影响范围吗？（grep 搜索调用方）
- [ ] 我有 Plan B 吗？

### 修改中

- [ ] 我的改动是否局限在最小范围内？
- [ ] 是否有新增的依赖？记录在案了吗？
- [ ] 是否修改了导出接口？调用方同步了吗？
- [ ] 关键逻辑加了中文注释吗？

### 修改后

- [ ] 编译通过？（`npx expo export --platform ios`）
- [ ] 在 Expo Go 上手动测试了修改的功能？
- [ ] 相关功能没有被破坏？（至少点击/滚动/基本交互）
- [ ] 如果删了代码——全局搜索确认无残留引用？

---

## 九、文件结构规范

### 项目目录结构

```
src/
├── features/          ← 按功能模块划分（Feature-Sliced Design）
│   ├── Home/
│   │   ├── screens/   ← 页面（入口+布局编排）
│   │   ├── components/← 该功能专用的 UI 组件
│   │   ├── hooks/     ← 该功能专用的逻辑 Hook
│   │   └── utils/     ← 该功能专用的工具函数
│   ├── Schedule/
│   ├── Museum/
│   ├── Thought/
│   └── Profile/
├── shared/            ← 跨功能的共享模块
│   ├── components/    ← 通用 UI 组件（按钮、弹窗、选择器等）
│   ├── database/      ← 数据库操作
│   ├── hooks/         ← 通用 Hook
│   ├── context/       ← 全局 Context（主题等）
│   ├── theme/         ← 样式常量
│   ├── utils/         ← 通用工具函数
│   └── services/      ← 外部服务封装
└── navigation/        ← 导航配置
```

### 放置判断规则

```
这个代码被多个 feature 使用？
  → 是：放 shared/
  → 否：放 features/[当前功能]/

这个组件是纯 UI 还是含业务逻辑？
  → 纯 UI（按钮、格式化文本等）：shared/components/
  → 含业务逻辑：features/[功能]/components/
```

---

## 十、反模式清单（绝对禁止）

| # | 反模式 | 为什么不行 |
|---|-------|-----------|
| 1 | **盲目试错开发** | 不理解 API 就反复修改，每次引入新 bug |
| 2 | **God File（上帝文件）** | 一个文件超过 1000 行（强制红线），或超过标准上限且 styles 未分离 |
| 3 | **setTimeout 管理手势** | 原生手势系统提供了正确的 API，不要用 JS hack |
| 4 | **修改导出不清理引用** | 删函数不删调用方 → 运行时崩溃 |
| 5 | **在手势回调中读 state** | 闭包陷阱，永远读到旧值 |
| 6 | **一次改太多东西** | 出了 bug 无法定位是哪步改坏的 |
| 7 | **复制粘贴代码** | 改一处忘改另一处，应抽取为共用函数 |
| 8 | **不编译就修下一步** | 错误累积，最终无法追溯 |
| 9 | **写完不测试** | 编译通过 ≠ 功能正常 |
| 10 | **用 `<div>` 等 Web 标签** | React Native 中必须用原生组件 |

---

*本文档随项目演进持续更新。每次犯错都应将教训纳入此文档。*
