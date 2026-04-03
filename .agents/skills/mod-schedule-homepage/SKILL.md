---
name: mod-schedule-homepage
description: 涉及规划首页编排逻辑、视图路由、弹窗协作、或跨模块回调传递时必须参照
---

# 规划首页编排 (Schedule Homepage)

> **定位**：Schedule Tab 的总调度层 — 不渲染任何业务 UI，只做状态管理、hook 集成、弹窗编排。
>
> **哲学锚点**：`product_philosophy.md` §2 空间拓扑 — 「App 的页面布局不是随意的功能排列——它是一张**存在的地图**」
>
> 子模块已有独立 skill：`mod-tidal-flow`（当下页）、`mod-calendar-views`（日/周/月视图）、`mod-goal-system`（目标/项目详情）、`mod-action-detail`（行动详情弹窗）。

## 三层架构

```text
┌─ ScheduleScreen.js (598行) ─ 编排层 ─────────────────────────┐
│  7 种弹窗状态 + 8 个 hook + 壁纸 + route.params 处理          │
│                                                               │
│  ┌─ ScheduleView.js (285行) ─ 视图路由 ──────────────────┐   │
│  │  viewMode='dasein' → DaseinView (当下页)              │   │
│  │  viewMode='action' → Calendar/Week/Month 子视图切换   │   │
│  │  + unifiedActions 计算 + Apple 日历同步               │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌─ ScheduleModals.js (282行) ─ Modal 编排 ─────────────┐   │
│  │  ActionDetailModal ×2 (查看 + 创建)                    │   │
│  │  VisionDetailModal (目标)                              │   │
│  │  PlanDetailModal (计划)                                │   │
│  │  ProjectDetailModal (项目)                             │   │
│  │  SearchOverlay (搜索)                                  │   │
│  └───────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────────┘
```

## 8 个 Hook 职责

| Hook | 来源 | 职责 | 返回 |
|------|------|------|------|
| `useScheduleData` | `Schedule/hooks/` | plans/habitLogs/habitMoods 加载 + CRUD 操作 | `{ plans, habitLogs, habitMoods, onRefresh, loadPlans, loadHabitLogs, handleDeletePlan, handleCheckIn, handleSkipHabit, handleDelayHabit }` |
| `usePlanCreator` | `Schedule/hooks/` | 创建行动/习惯的全部状态（13 个 useState）+ 3 个处理函数 | `{ isHabitCreateModalVisible, parentPlanId, createInitialTime, handleOpenHabitCreator, handleCreateAction, handleUpgradeHabit, ... }` |
| `useDaseinData` | `Schedule/hooks/` | 当下页负责的数据加载（沐思/日记/能量流/行动想法） | 多种数据状态 |
| `useActionDetail` | `Schedule/hooks/` | 行动详情弹窗的所有状态管理 + 操作(18K) | 弹窗状态 + CRUD 操作 |
| `useOverlayGesture` | `Schedule/hooks/` | 图谱/设置下拉手势 + 节点点击导航 | 手势状态 + 动画值 |
| `useEnergySwipe` | `Schedule/hooks/` | 能量弧左右滑动手势逻辑(12K) | 滑动状态 + 动画 |
| `usePlanActions` | `shared/hooks/` | `handleCreateHabitSubmit` — 实际写入 DB | `{ handleCreateHabitSubmit }` |
| `usePlanNavigation` | `shared/hooks/` | type-based 弹窗路由：goal→VisionDetail, project→ProjectDetail, habit→ActionDetail, stage→BioDetail | `{ handleOpenPlanDetail, handleOpenStageDetail, handleMentionClick }` |

## 弹窗路由表 (`handleOpenPlanDetail`)

`usePlanNavigation.handleOpenPlanDetail(plan, type)` 是所有弹窗打开的唯一入口：

| type | 行为 | 弹窗 |
|------|------|------|
| `'goal'` | `setSelectedPlan(plan)` → `setIsVisionDetailVisible(true)` | VisionDetailModal |
| `'project'` | `setSelectedProject(plan)` | ProjectDetailModal (`visible={!!selectedProject}`) |
| `'habit'` | `setSelectedPlan(plan)` → `setIsHabitDetailVisible(true)` | ActionDetailModal |
| `'stage'` | 查找 parent goal → `setIsVisionDetailVisible(true)` | VisionDetailModal（带阶段定位） |
| 其他 | `setSelectedPlan(plan)` → `setIsPlanDetailVisible(true)` | PlanDetailModal |

## 弹窗间跳转规则

ScheduleModals 中有明确的弹窗间跳转模式：

```text
VisionDetailModal.onProjectPress(proj):
  → setSelectedPlan(null)
  → setTimeout(100ms) → setSelectedProject(proj)     // 跳转到 ProjectDetailModal

ProjectDetailModal.onOpenHabit(habit):
  → setSelectedProject(null)
  → setTimeout(100ms) → setSelectedPlan(habit)
  → setIsHabitDetailVisible(true)                     // 跳转到 ActionDetailModal

ProjectDetailModal.onAddHabit(projectId):
  → setSelectedProject(null)
  → setTimeout(100ms) → handleOpenHabitCreator(projectId)  // 跳转到创建弹窗
```

> ⛔ **铁律**：弹窗间跳转必须先关闭当前弹窗 → `setTimeout(100ms)` → 再打开目标弹窗。直接并发会导致 iOS Modal 层叠冲突。

## ScheduleView 视图路由

```text
viewMode = 'dasein' → <DaseinView>     // 当下页（唯一默认视图）
viewMode = 'action' → 子视图切换：
  actionSubView = 'calendar' → <ActionCalendarView>
  actionSubView = 'week'     → <ActionWeekView>
  actionSubView = 'month'    → <ActionMonthView>
```

ScheduleView 还负责：
- **unifiedActions** 计算：从 `plans` 过滤当天应显示的行动 → `enrichActionForDisplay` → `sortActionsByTime`
- **Apple 日历同步**：仅在 `viewMode='action'` 时触发，延迟 500ms 避免阻塞渲染

## ScheduleScreen 自身逻辑

除编排外，ScheduleScreen 直接处理：
- **壁纸渲染** — `scheduleWallpaperUri` 图片壁纸 + 毛玻璃 / 渐变色 + 毛玻璃
- **route.params 路由** — 从 PlanPanoramaScreen 传入 `{ openPlan, openType }` → 自动打开对应弹窗
- **performCheckIn** — 打卡 + 关联实体日志记录（`getEntityLinks` → `addItemLog`）
- **loadThoughts / loadGraphData** — 图谱数据延迟加载（`InteractionManager.runAfterInteractions`）
- **navigation.focus 节流** — 3 秒节流重加载

## 跨模块数据流协议 (Cross-Module Data Flow)

> DaseinView 是 `mod-time-river` 和 `mod-tidal-flow` 之间的唯一中间人。以下回调转发路径**不允许任何模块绕过 DaseinView 直接互调**。

### TimeRiver → DaseinView → TidalFlow

```
TimeRiver 长按探索松手
  → onDayPress(dateStr)           DaseinView 接收
    → setSelectedDate(dateStr)    DaseinView 更新状态
      → TidalFlow 重渲染            自动消费新 selectedDate
      → TimeRiver 重渲染            activeDot 重算

TimeRiver 探索中滑动
  → onExploreTime(minutesFloat)   DaseinView 接收
    → setExploreTimeMins(mins)    DaseinView 转发
      → TidalFlow 指针跟随          NowPointer 位置实时更新
  → 松手: onExploreTime(null)     DaseinView 接收
    → setExploreTimeMins(null)    指针弹回自然时间

TimeRiver 纹理命中
  → onTexturePress(date, type)    DaseinView 接收
    → loadThoughtPreview(date)    DaseinView 查询
      → 弹出气泡/导航              DaseinView 决定行为
```

### TimeRiver Tap → EnergyArcDetail 跳转

```
TimeRiver 空白区轻触 (未命中纹理, 未长按)
  → onPress()                    DaseinView 接收
    → navigation.push('EnergyArcDetail', {
        streamDailyData,          完整历史流数据
        focusDailyData,           专注日均数据
        moodDailyData,            情绪日均数据
        lifeTextureData           纹理标记数据
      })
```

### 铁律补充

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **DaseinView 中间人** | TimeRiver 和 TidalFlow 之间的所有数据流转必须经过 DaseinView 透传，禁止两个子模块直接互调 | ← 绕过中间人导致状态分叉 |
| 🔴 P0 | **探索松手原子性** | 松手时必须同时发出 `onDayPress(date)` + `onExploreTime(null)`，缺一则指针悬停或日期不同步 | ← 指针残留在拖拽位 |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/screens/ScheduleScreen.js` | 编排层（~598 行） |
| `Schedule/components/ScheduleView.js` | 视图路由 + 行动过滤 + Apple 同步 |
| `Schedule/components/ScheduleModals.js` | 5 个 Modal 编排 |
| `Schedule/components/DaseinView.js` | 当下页主视图 (~925 行) |
| `Schedule/components/GraphOverlay.js` | 图谱覆盖层（useMemo 实时过滤） |
| `Schedule/hooks/useScheduleData.js` | plans/logs/moods 数据 + CRUD |
| `Schedule/hooks/useDaseinData.js` | 当下页数据加载 (~17K) |
| `Schedule/hooks/useActionDetail.js` | 行动详情状态机 (~18K) |
| `Schedule/hooks/useOverlayGesture.js` | 图谱/设置手势 + 节点导航 (~15K) |
| `Schedule/hooks/useEnergySwipe.js` | 能量弧滑动手势 (~12K) |
| `Schedule/hooks/usePlanCreator.js` | 创建行动状态机 |
| `shared/hooks/usePlanNavigation.js` | 弹窗路由分发 |
| `shared/hooks/usePlanActions.js` | 行动创建提交 |
| `Schedule/utils/actionDateFilter.js` | 日期+频率过滤 |
| `Schedule/utils/actionHelpers.js` | 行动展示增强 |

## 当下页布局决策（2026-03-28 确认）

> 经过深度探讨锁定，以下决策为产品铁律，禁止回退。

### 顶部日期栏废弃

`DaseinView.headerBar`（大字日期 + 日历图标独立一行）**已废弃**，理由：
- 与黄金意识指针的日期信息高度冗余
- 自带 To-Do List 「被催促」压迫感
- 浪费首屏垂直空间

---

### 「当下」标题三态状态机

标题由三个状态驱动，优先级：探索日期 > 朝向 > 当下。

**精确真值表**（状态判断依据）：

| `isDaseinView` | `exploreLabel` | 标题显示 | 右侧工具 |
|:-:|:-:|:--|:--|
| false | null | **当下 ⏳** | 📖 日记  + |
| true | null | **朝向 👁** | 🧭 全景 |
| any | 非null（过去/未来日期） | **X月Y日 周Z** | 📖  + (不变) |

**`exploreLabel` 的精确计算逻辑**（在 `DaseinView.js` 中）：

```js
const exploreLabel = useMemo(() => {
    if (exploreTimeMins === null) return null;    // ① 未探索 → 当下
    if (selectedDate === todayStr) return null;   // ② 探索今天 → 仍当下（SKILL P0铁律）
    // ③ 探索过去/未来 → 显示具体日期
    const d = new Date(selectedDate + 'T00:00:00');
    const weekdays = ['日','一','二','三','四','五','六'];
    return `${d.getMonth()+1}月${d.getDate()}日 周${weekdays[d.getDay()]}`;
}, [selectedDate, todayStr, exploreTimeMins]);
```

> 🔴 **规则②的设计决策备忘（勿改，2026-03-28 深度讨论确认）**
>
> 有人可能认为"任何滑动都应显示日期"逻辑更一致，但不正确，理由：
> 1. **非冗余**：今天的日期用户已知，显示"3月28日"等于噪音
> 2. **跨天对比感**：当用户从今天划入昨天，"当下"→"3月27日"的突变是一个强烈的空间位移信号，代表「你离开了当下进入历史」。若今天也显示日期，这个对比感丧失
> 3. **分工清晰**：具体时间信息已由 TimeRiver 探索 overlay 显示（"04:56 3/28 周六"），标题不应重复
> 4. **哲学锚点**：「当下」是今天这个存在维度，不是某个 hh:mm 时间戳

⚠️ **`exploreTimeMins` 必须在依赖数组里**，否则「探索今天」时逻辑正确但 useMemo 不重算。

**动画实现**（在 `TidalFlowSection.js` 中）：

```js
// 三个独立 Animated.Value 交叉淡入淡出
const titleAnimNow    = useRef(new Animated.Value(1)).current;
const titleAnimDasein = useRef(new Animated.Value(0)).current;
const titleAnimExplore= useRef(new Animated.Value(0)).current;

useEffect(() => {
    const isExplore = !!exploreLabel;
    const showNow   = !isExplore && !isDaseinView;
    const showDasein= !isExplore && isDaseinView;
    Animated.parallel([
        Animated.timing(titleAnimExplore, { toValue: isExplore  ? 1 : 0, duration: 200, useNativeDriver: true }),
        Animated.timing(titleAnimNow,     { toValue: showNow    ? 1 : 0, duration: 200, useNativeDriver: true }),
        Animated.timing(titleAnimDasein,  { toValue: showDasein ? 1 : 0, duration: 200, useNativeDriver: true }),
    ]).start();
// ⚠️ 必须含 exploreTimeMins：探索今天时 exploreLabel=null 不变，
//    但 null→非null 的切换需要重新触发动画确保 titleAnimNow=1
}, [exploreLabel, isDaseinView, exploreTimeMins]);
```

---

### 「当下 ↔ 朝向」双态切换架构（状态提升版，2026-03-28 最终确认）

> ⚠️ SKILL 历史版本错误描述为"TidalFlowSection 本地 state"，**已修正**。

**当前架构（单一真相源）**：

```
DaseinView.js
├── [isDaseinView, setIsDaseinView]  ← 唯一状态持有方
├── handleToggleDaseinView           ← 唯一切换入口
│
└── <TidalFlowSection
        isDaseinView={isDaseinView}        ← prop 流入
        onToggleDaseinView={handleToggleDaseinView}  ← 回调
    />
    ├── 点击标题 → onToggleDaseinView?.()
    └── 不维护任何本地 isDaseinView 状态
```

**DaseinView 中的正确写法**：

```js
const [isDaseinView, setIsDaseinView] = useState(false);
const handleToggleDaseinView = useCallback(() => {
    setIsDaseinView(v => !v);
}, []);
```

**为什么不在 TidalFlowSection 本地持有**：
本地 state + 回调同步 = 两份状态 → 父组件 re-render 时父发出 prop，子发出回调，竞态导致切换后立刻"闪回"。单一真相源彻底消除竞态。

**工程踩坑铁律（违反必然导致 bug）**：

| # | 陷阱 | 正确做法 |
|---|------|----------|
| T1 | `TidalFlowSection` 中维护本地 `isDaseinView` state | **禁止**。状态只能在 DaseinView 持有，子组件只接受 prop。 |
| T2 | 用 `useEffect([isDaseinView])` 触发父组件回调 | **禁止**。mount 时触发初始调用，与父 re-render 竞态 → 闪回。 |
| T3 | 在 `setState(v => !v)` updater 内调用父组件回调 | **禁止**。updater 内不得有副作用，时机错误。 |
| T4 | `toggleDaseinView` 内调用 `LayoutAnimation.configureNext` | **禁止**。切换同时影响 LinkedThoughtsSection 挂载/卸载，两次 LayoutAnimation 叠加导致全视图弹动，视觉上误判为"闪回"。 |
| T5 | `exploreTimeMins` 不在 titleAnim useEffect 依赖数组中 | **禁止**。探索今天时 exploreLabel 不变，若 titleAnimNow 之前被压到 0，此后将永远空白。 |
| T6 | 标题添加 ` ▾` 等额外符号 | **禁止**。标题文字只有「当下」「朝向」「日期」，无 Suffix。 |

---

### 日历视图定位

传统「行事历格子视图」已被以下组合取代，`viewMode='action'` 入口封存：
- 过去：TimeRiver 长按探索
- 今天：潮汐流行动列表
- 未来2天：TimeRiver 右侧虚线规划轨道

---


## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **弹窗跳转延迟** | 弹窗间跳转必须先关闭 → `setTimeout(100ms)` → 再打开 | ← iOS Modal 层叠冲突 |
| 🔴 P0 | **一进一出** | `closeAllDetailModals()` 在打开前调用，同时只有一个弹窗 | ← 多弹窗堆叠 crash |
| 🟡 P1 | **编排层不渲染** | ScheduleScreen 只放壁纸 + `<ScheduleView>` + `<ScheduleModals>` | ← 编排层写业务 UI 导致耦合 |
| 🟡 P1 | **scheduleData 透传** | ScheduleView 和 ScheduleModals 共享同一对象 | ← 数据不同步 |
| 🟡 P1 | **route.params 一次性消费** | 读取后立即 `setParams({ openPlan: undefined })` 清空 | ← 返回页面时重复打开弹窗 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改当下页行动列表/指针 | `mod-tidal-flow` |
| 修改日历视图 | `mod-calendar-views` |
| 修改目标/项目详情弹窗 | `mod-goal-system` |
| 修改行动详情弹窗 | `mod-action-detail` |
| 修改专注计时器 | `mod-focus-timer` |

## 核查清单

- [ ] 🔴 弹窗跳转有 `setTimeout(100ms)` 延迟？
- [ ] 🔴 打开弹窗前调用了 `closeAllDetailModals()`？
- [ ] 🔴 TimeRiver ↔ TidalFlow 的回调全部经 DaseinView 透传？
- [ ] 🔴 探索松手同时发出了 `onDayPress` + `onExploreTime(null)`？
- [ ] 🟡 ScheduleScreen 没有直接渲染业务 UI？
- [ ] 🟡 route.params 读取后清空？
