---
name: sys-overview
description: 减熵 App 全局架构地图 — 每次对话冷启动的第一个加载点
---

# 全局架构地图

> **定位**：纯索引 — 不写铁律、不写参数值、不写实现细节。解决一个问题：改了 A，知道检查 B。

## 导航骨架

```
AppNavigator (Stack + Tab)                 sys-navigation-shell
│
├── MainTabs (Bottom Tab × 3)              sys-navigation-shell
│   ├── Warehouse Tab → HomeScreen        mod-warehouse
│   ├── Schedule Tab  → ScheduleScreen    mod-schedule-homepage
│   └── Thoughts Tab  → ThoughtsScreen    mod-thought-editor
│
├── Stack Screens
│   ├── Profile        → ProfileScreen     (设置页)
│   ├── PlanPanorama   → PlanPanoramaScreen mod-goal-system
│   ├── EnergyArcDetail→ EnergyArcDetailScreen mod-tidal-flow
│   ├── AddItem / StackDetail             mod-warehouse
│   ├── Museum / MuseumDetail             mod-warehouse
│   ├── BioDetail / ActionThoughtDetail   mod-thought-editor
│   ├── DiaryDetail   → DiaryEditorScreen mod-tidal-flow
│   ├── ThoughtPile   → ThoughtsScreen(子堆) mod-thought-editor
│   └── Whiteboard    → WhiteboardScreen  eng-whiteboard
│
└── Modal Screens (在 ScheduleScreen 内)
    ├── ActionDetailModal (×2: 查看+创建)  → ../mod-schedule-homepage/resources/action-detail.md
    ├── VisionDetailModal                  mod-goal-system
    ├── PlanDetailModal                    mod-goal-system
    ├── ProjectDetailModal                 mod-goal-system
    └── FocusTimer                         → ../mod-schedule-homepage/resources/focus-timer.md
```

## 引擎消费矩阵

> **改引擎 → 查此表确认所有受影响模块。**

### eng-whiteboard（白板引擎）

| 组件 | 消费方 | 用法 |
|------|--------|------|
| WhiteboardCard | WhiteboardScreen | thought 类型卡片 |
| EntityWhiteboardCard | WhiteboardScreen | warehouse 类型卡片 |
| PlanWhiteboardCard | WhiteboardScreen | panorama 类型卡片 |
| WhiteboardPreview | LinkedThoughtsSection, DaseinView | 只读缩略图 |

### eng-thought-template（Markdown 编辑器引擎）

| 消费方 | 用法 |
|--------|------|
| BioDetailScreen | 想法编辑主场景 |
| ActionDetailModal | 行动描述编辑 |
| AddItemScreen | 实体小记 |
| DiaryEditorScreen | 日记编辑 |
| DayRecordCard | 当下记录面板 |
| PlanPanoramaScreen | 规划全景 |

### eng-relationship-graph（图谱引擎）

| 消费方 | 用法 |
|--------|------|
| items.js (database) | 实体@提及 / 图谱查询 |
| useDaseinHandlers | 行动@提及同步 |
| useWhiteboardLinks | 白板连线 CRUD |
| mentionSync | Markdown @提及自动同步 links 表 |

### eng-shared-components（共享 UI 组件）

| 组件 | 消费方 |
|------|--------|
| Bounceable | **全局** |
| DraggablePillRow | Warehouse/HomeScreen, Thought/ThoughtsScreen |
| GlassEditBar | Warehouse/HomeScreen, Thought/ThoughtsScreen |
| ItemCard | Warehouse/HomeScreen |

## DB 表归属

| 表 | 主要写入方 | 主要读取方 |
|---|-----------|-----------|
| thoughts / thought_logs | mod-thought-editor | eng-whiteboard, mod-tidal-flow |
| items / item_logs | mod-warehouse | eng-whiteboard(warehouse) |
| categories | mod-warehouse | mod-thought-editor(pile分类) |
| plans / stages / goal_milestones | mod-goal-system | eng-whiteboard(panorama), mod-tidal-flow |
| links / links_new | eng-relationship-graph | 全局图谱查询 |
| board_groups / board_notes | eng-whiteboard | eng-whiteboard |
| habit_logs / habit_items | mod-goal-system | mod-tidal-flow |
| focus_sessions | resources/focus-timer | mod-tidal-flow |
| moment_meta | mod-tidal-flow | mod-tidal-flow(time-river) |
| color_labels / tag_weights | sys-data-lifecycle | 全局 |
| field_templates / detail_templates | mod-warehouse | mod-warehouse |

## Skill 边界契约

```
sys-*  → 写 WHY（全局约束 + 设计参数值）     ← 自动注入，所有代码受约束
eng-*  → 写 WHAT（引擎 API 契约 + 组件铁律）  ← 按关键词加载
mod-*  → 写 HOW（产品入口 + 流程决策 + 踩坑） ← 按关键词加载

规则：
  mod-* 引用 eng-* 铁律，不复制
  eng-* 不关心谁消费它
  改 eng-* → 查消费矩阵验证所有消费方
  改 mod-* → 不需要更新 eng-*
```

### 平台任务路由

| 工作场景 | 必读 Skill |
|---------|-----------|
| Android / iOS 差异、`.ios/.android` 分文件、`Platform.OS`、双端一致性、平台构建 | `sys-platform-layering` |
| AppNavigator / MainTabs / 底部 TabBar / 主导航壳视觉或交互 | `sys-navigation-shell` |
| 白板双端手势 / 头部 / 卡片 / 点阵背景 / 定位 | `eng-whiteboard` + `sys-platform-layering` |
| 毛玻璃 / 圆形按钮 / 悬浮胶囊 / 共享材质 fallback | `eng-shared-components` + `sys-platform-layering` |
| 键盘附件栏 / DiaryEditor / BioDetail / MarkdownToolbar 双端问题 | `eng-thought-template` + `sys-platform-layering` |

## iOS-first 发布窗口

当前若任务目标是 iOS 先封版 / 先上架，还要额外看两份真相源：

- `docs/ios_release_master_plan.md`
- `docs/ios_master_surface_contract.md`
- `docs/screen_naming_contract.md`

- `ios_release_master_plan` 定义主目标和优先级
- `ios_master_surface_contract` 定义当前 iOS 母页面与悬浮壳层合同
- `screen_naming_contract` 定义所有界面的正式产品命名

## 废弃/遗留标记

| 标记 | 状态 |
|------|------|
| calendar-views（旧 skill 名） | ❌ 已废弃删除，被 TimeRiver + TidalFlow 替代 |
| WhiteboardScreen `legacy_goal` 检测 | ⚠️ 仅保留旧 board_id 重定向兼容，不再是活跃产品路径 |
| legacyPlanningCompat.ts | ⚠️ 遗留兼容层，仅用于旧目标白板 → 统一规划空间重定向 |
