---
name: mod-schedule-homepage
description: 涉及规划首页编排逻辑、视图路由、弹窗协作、跨模块回调传递，或询问规划首页/Schedule 模块是否可收尾、可发布、可上架时必须参照
---

# 规划首页编排 (Schedule Homepage)

> **定位**：Schedule Tab 的总调度层 — 不渲染任何业务 UI，只做状态管理、hook 集成、弹窗编排。
> 子模块文档：`mod-tidal-flow`（当下页）、`mod-goal-system`（目标/项目详情）
> **收尾判断**：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

## 三层架构

```
ScheduleScreen.js ── 编排层（壁纸 + hook 集成 + route.params）
  ├── ScheduleView.js ── 视图路由 + 行动过滤 + Apple 同步
  │     viewMode='dasein' → DaseinView（当下页，唯一默认视图）
  │     viewMode='action' → Calendar/Week/Month（入口封存）
  └── ScheduleModals.js ── 创建 / 搜索等遗留 Modal 编排；目标/项目/行动详情主路径走 native stack
```

## Schedule 子域边界（发布前结构口径）

`src/features/Schedule` 是复合域，不等于单一“当下页”。统计或重构时必须按下面子域判断，不得把所有代码量都误判为当下模块失控。

| 子域 | 职责 | 主目录 / 文件 | 当前边界 |
|---|---|---|---|
| 当下行动场 | 当天行动列表、朝向视图、标题模式、日期上下文 | `src/features/Schedule/components/tidal-flow/`, `src/features/Schedule/components/DaseinView.js`, `src/features/Schedule/components/TidalFlowSection.js` | 只编排行动场，不保存日记、不处理行动详情 |
| 行动详情 | 单个行动的时间/频率/灵魂色/关联实体/打卡编辑 | `src/features/Schedule/components/action-detail/`, `src/features/Schedule/hooks/useActionDetail.ts` | 状态机在 hook，Modal 只组装头部/内容/辅助弹窗 |
| 当下记录 | 日记和快速想法输入、保存、摘录 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/dayRecordShared.js` | 视图组件只编排输入与提交；想法创建统一走 `dayRecordShared.createDayRecordThought` |
| 专注计时 | 专注 setup/run、完成写入 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js` | 番茄钟只负责执行，不反向驱动时间轴布局 |
| 目标/项目详情 | goal/project/plan 原生详情页 | `src/features/Schedule/screens/SchedulePlanDetailScreen.js`, `src/features/Schedule/routes.js`, `src/features/Schedule/components/VisionDetailModal.js`, `src/features/Schedule/components/ProjectDetailModal.js`, `src/features/Schedule/components/PlanDetailModal.js` | 首页只发起 `SchedulePlanDetail` 路由，不持有详情页主导航手势 |
| 规划全景 | 规划空间列表/Gantt/全景入口 | `src/features/Schedule/screens/PlanPanoramaScreen.js`, `src/features/Schedule/components/panorama/` | 规划空间是规划投影视图，不是当下行动场 |

结构优化优先顺序：先硬化边界和审计，再瘦身局部热点；禁止为了降行数做跨子域搬迁。

## 详情路由（`usePlanNavigation.handleOpenPlanDetail`）

| type | 打开的路由 |
|------|-----------|
| `'goal'` | `navigation.navigate("SchedulePlanDetail", { detailType: "goal", plan })` |
| `'project'` | `navigation.navigate("SchedulePlanDetail", { detailType: "project", plan })` |
| `'habit'` | `navigation.navigate("SchedulePlanDetail", { detailType: "habit", plan })` |
| create action | `navigation.navigate("SchedulePlanDetail", { detailType: "habit-create", ... })` |
| `'stage'` | 加载所属 goal 后打开 `SchedulePlanDetail` |
| 其他 | `SchedulePlanDetail` 的 `detailType: "plan"` |

## 详情间跳转规则

```
VisionDetail.onProjectPress → navigation.push("SchedulePlanDetail", project)
ProjectDetail.onOpenHabit   → navigation.push("SchedulePlanDetail", habit)
ProjectDetail.onAddHabit    → navigation.push("SchedulePlanDetail", habit-create)
```

长期目标 / 项目 / 行动详情、行动创建统一复用 native stack 的从右进入、右滑返回；禁止用首页 state 切换或 RN `Modal`/PanResponder 模拟这三类详情的主导航。

想法页 / 想法堆页中由计划链接、量化补录、创建目标触发的目标 / 项目 / 行动详情，也必须进入 `SchedulePlanDetail` native stack；禁止通过 `setIsHabitDetailVisible(true)` / `setIsVisionDetailVisible(true)` 恢复旧 Modal 主入口。

## 首页日期数据流（DaseinView 中间人）

```
WeekDateStrip → DaseinView → TidalFlow（禁止两个子模块直接互调）

WeekDateStrip 点选日期 → setSelectedDate(dateStr) → TidalFlow 重渲染
非今日日期          → exploreLabel = "M月D日 周X"
今日日期            → exploreLabel = null
```

专注时间变化不再由当下首页承载；当下页只负责日期切换与行动场。回望页内部合同归 `../mod-profile-review/SKILL.md`。

## 「当下」标题三态状态机

| `isDaseinView` | `exploreLabel` | 标题 | 右侧工具 |
|:-:|:-:|:--|:--|
| false | null | **当下 ⏳** | 📖 日记 + |
| true | null | **朝向 👁** | 🧭 全景 |
| any | 非null | **X月Y日 周Z** | 📖 + |

> 🔴 **选择今天时 exploreLabel=null**：今天日期已知 → 显示是噪音；跨天突变才是空间位移信号。

## 「当下 ↔ 朝向」双态切换（状态提升）

```
DaseinView.js 持有 [isDaseinView, setIsDaseinView] ← 唯一真相源
TidalFlowSection 仅接受 prop + 回调，不维护本地 state
```

### 陷阱表

| # | 陷阱 | 正确做法 |
|---|------|---------|
| T1 | TidalFlowSection 中维护本地 isDaseinView | **禁止**。prop only |
| T2 | useEffect([isDaseinView]) 触发父回调 | **禁止**。mount 时竞态 → 闪回 |
| T3 | setState updater 内调用父回调 | **禁止**。副作用时机错误 |
| T4 | toggleDaseinView 内 LayoutAnimation | **禁止**。两次 LayoutAnimation 叠加 |
| T5 | `selectedDate` 与 `exploreLabel` 不同步 | **禁止**。日期标题会显示旧日期 |
| T6 | 标题添加 ` ▾` 等额外符号 | **禁止**。只有「当下」「朝向」「日期」 |
| T7 | `DaseinViewContent` / `useOverlayGesture` 内直接写 `Platform.OS` | **禁止**。bounce / pull 语义必须读取共享 capability |

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **详情路由闭环** | 三类详情和行动创建主路径走 `SchedulePlanDetail` native stack；下一层用 `navigation.push`，返回交给系统右滑/返回按钮 | ← 方向错乱/层叠竞态 |
| 🔴 | **搜索结果不留中间层** | `ScheduleModals` 的 `SearchOverlay` 结果点击必须先调用 `closeSearch`，再进入 `SchedulePlanDetail`；详情返回只能回到当下/规划首页，禁止回到残留搜索页 | ← 搜索 Modal 变成伪导航层 |
| 🔴 | **一进一出** | `closeAllDetailModals()` 打开前调用 | ← 多弹窗 crash |
| 🔴 | **DaseinView 中间人** | WeekDateStrip↔TidalFlow 数据流必须经 DaseinView 透传 | ← 状态分叉 |
| 🔴 | **日期选择不下沉到行动排版** | `selectedDate` 只能筛选当天行动与标题上下文，禁止驱动指针/布局算法 | ← 日期控件推动行动 |
| 🔴 | **创建行动继承选中日期** | 当下页 FAB 创建行动必须把 `selectedDate` 作为 `initialDate` 传入 `SchedulePlanDetail`；无上下文创建禁止传入默认目标/项目或 `health` 灵魂色 | ← 非今天创建错写到今天 / 默认健康污染 |
| 🔴 | **当下页平台差异只走共享 capability** | `DaseinViewContent` 的 `bounces` 与 `useOverlayGesture` 的 pull 模式只能读取 `platformCapabilities`，禁止再写 `Platform.OS` | ← 修 Android 伤 iOS |
| 🟡 | **编排层不渲染** | ScheduleScreen 只放壁纸 + ScheduleView + ScheduleModals | ← 耦合 |
| 🟡 | **route.params 一次性消费** | 读取后立即 setParams 清空 | ← 返回重复打开 |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---------|---------|
| 修改行动详情弹窗 | `resources/action-detail.md` |
| 修改专注计时器 | `resources/focus-timer.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Schedule/screens/ScheduleScreen.js` | 编排层 |
| `src/features/Schedule/components/ScheduleView.js` | 视图路由 + 行动过滤 |
| `src/features/Schedule/components/ScheduleModals.js` | 创建 / 搜索等遗留 Modal 编排 |
| `src/features/Schedule/screens/SchedulePlanDetailScreen.js` | 长期目标 / 项目 / 行动详情原生 Stack 宿主 |
| `src/features/Schedule/components/DaseinView.js` | 当下页主视图 |
| `src/features/Schedule/components/ActionDetailModal.js` | 行动详情弹窗 |
| `src/features/Schedule/components/FocusTimer.js` | 专注计时器 |
| `src/features/Schedule/hooks/useScheduleData.js` | plans/logs/moods CRUD |
| `src/features/Schedule/hooks/useDaseinData.js` | 当下页数据加载 |
| `src/features/Schedule/hooks/useDaseinHandlers.js` | 当下页事件处理 |
| `src/features/Schedule/hooks/useActionDetail.ts` | 行动详情状态机 |
| `src/features/Schedule/hooks/useVisionDetail.ts` | 目标详情状态管理 |
| `src/shared/hooks/usePlanNavigation.ts` | 规划详情路由分发 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 当下行动列表/指针 | `mod-tidal-flow` |
| 目标/项目详情弹窗 | `mod-goal-system` |
