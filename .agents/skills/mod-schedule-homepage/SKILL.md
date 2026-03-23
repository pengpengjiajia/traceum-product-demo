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
┌─ ScheduleScreen.js (595行) ─ 编排层 ─────────────────────────┐
│  7 种弹窗状态 + 8 个 hook + 壁纸 + route.params 处理          │
│                                                               │
│  ┌─ ScheduleView.js (280行) ─ 视图路由 ──────────────────┐   │
│  │  viewMode='dasein' → DaseinView (当下页)              │   │
│  │  viewMode='action' → Calendar/Week/Month 子视图切换   │   │
│  │  + unifiedActions 计算 + Apple 日历同步               │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌─ ScheduleModals.js (274行) ─ Modal 编排 ─────────────┐   │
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

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/screens/ScheduleScreen.js` | 编排层（~595 行） |
| `Schedule/components/ScheduleView.js` | 视图路由 + 行动过滤 + Apple 同步 |
| `Schedule/components/ScheduleModals.js` | 5 个 Modal 编排 |
| `Schedule/components/DaseinView.js` | 当下页主视图 (~815 行) |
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
- [ ] 🟡 ScheduleScreen 没有直接渲染业务 UI？
- [ ] 🟡 route.params 读取后清空？
