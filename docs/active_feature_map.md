# 减熵 App — 活跃功能入口地图

> 更新时间：2026-04-27
> 作用：回答两个问题
> 1. 用户当前到底能用到什么
> 2. 每个能力从哪里进入、由哪条代码链承载

---

## 1. 主导航

| 入口层 | 入口 | 用户能做什么 | 真相文件 |
|--------|------|-------------|----------|
| Tab | Warehouse | 浏览分类胶囊、浏览实体卡片、进入实体详情、创建实体、搜索仓库、进入卡片堆/仓库白板 | `src/features/Warehouse/screens/HomeScreen.js` |
| Tab | Schedule | 浏览周日期条、当下行动、DayRecord、打开规划详情弹窗、进入规划全景 | `src/features/Schedule/screens/ScheduleScreen.js` |
| Tab | Thoughts | 浏览想法分类胶囊、瀑布流卡片、想法堆、进入想法详情、进入想法白板 | `src/features/Thought/screens/ThoughtsScreen.js` |

---

## 2. Warehouse 域

| 页面 / 入口 | 当前活跃能力 | 关键代码 |
|-------------|-------------|----------|
| `HomeScreen` | 分类胶囊、多级子栏、仓库搜索、编辑模式、批量操作、右下角新增实体 | `src/features/Warehouse/screens/HomeScreen.js` |
| `AddItem` | 实体详情、字段编辑、模板写入、图片/状态/小记 | `src/features/Warehouse/screens/AddItemScreen.js` |
| `StackDetail` | 卡片堆详情与成员管理 | `src/features/Warehouse/screens/StackDetailScreen.js` |
| `Museum` | 旧物博物馆浏览 | `src/features/Warehouse/screens/MuseumScreen.js` |
| `MuseumDetail` | 博物馆详情 | `src/features/Warehouse/screens/MuseumDetailScreen.js` |

当前 Warehouse 域的活跃产品语义：

- 基本单位是**实体卡片**
- 实体可以组成**卡片堆**
- 分类系统是真实的 `categories` 数据，而不是前端临时标签
- 未分类实体有沉淀周期和回收站链路

---

## 3. Schedule 域

| 页面 / 入口 | 当前活跃能力 | 关键代码 |
|-------------|-------------|----------|
| `ScheduleScreen` | 当下主视图、周日期条、行动流、DayRecord、弹窗编排 | `src/features/Schedule/screens/ScheduleScreen.js` |
| `PlanPanorama` | 规划全景、目标/阶段/项目/行动总览、进入统一规划白板 | `src/features/Schedule/screens/PlanPanoramaScreen.js` |
| `FocusTimer` | 专注计时器（由 Schedule 域内弹出） | `src/features/Schedule/components/FocusTimer.js` |

当前 Schedule 域的活跃产品语义：

- 首页默认是真正的 `dasein` / 当下视图
- 专注变化统一在回望页查看；当下首页只保留轻量日期切换，不承载河流/宽度/权重逻辑
- DayRecord 是“当下记录”面板，不是独立旧编辑器壳
- 规划详情通过 modal 协作，不是多套平行页面
- 规划白板统一收口到 `panorama`

---

## 4. Thoughts 域

| 页面 / 入口 | 当前活跃能力 | 关键代码 |
|-------------|-------------|----------|
| `ThoughtsScreen` | 分类胶囊、瀑布流、编辑模式、批量操作、想法堆入口 | `src/features/Thought/screens/ThoughtsScreen.js` |
| `BioDetail` | 想法 Markdown 编辑、块状渲染、@ 提及、种植、迭代、图谱 | `src/features/Thought/screens/BioDetailScreen.js` |
| `ActionThoughtDetail` | 行动相关想法详情（复用 BioDetail） | `src/features/Thought/routes.js` |
| `DiaryDetail` | 日记详情编辑页 | `src/features/Thought/routes.js` |
| `ThoughtPile` | 想法堆页 | `src/features/Thought/routes.js` |
| `Whiteboard` | 想法/仓库/规划白板统一入口 | `src/features/Thought/screens/WhiteboardScreen.js` |

当前 Thoughts 域的活跃产品语义：

- 基本单位是**想法卡片**
- 想法可以组成**想法堆**
- 白板是独立视图，不是旧“册子”变体
- 固定系统分类只有**未分类**和**日记本**

---

## 5. Profile 域

| 页面 / 入口 | 当前活跃能力 | 关键代码 |
|-------------|-------------|----------|
| `Profile` | 导出/恢复、回收站、回望馆入口、未分类实体保留期限、Apple 同步 | `src/features/Profile/screens/ProfileScreen.js` |
| `DataCenter` | 回望：专注趋势、点击日期查看当天行动/新实体/新想法、回望馆入口 | `src/features/Profile/screens/DataCenterScreen.js` |
| `ReviewAlbumMuseum` | 相册馆：从想法模板图片生成时间轴，点击照片进入对应想法 | `src/features/Profile/screens/ReviewAlbumMuseumScreen.js` |
| `ReviewThoughtMuseum` | 想法馆：迭代沉淀想法 | `src/features/Profile/screens/ReviewThoughtMuseumScreen.js` |
| `ReviewPlanningMuseum` | 规划馆：复用规划全景查看逾期规划 | `src/features/Profile/screens/ReviewPlanningMuseumScreen.js` |
| `RecycleBin` | 回收站 | `src/features/Profile/screens/RecycleBinScreen.js` |

当前 Profile 域的活跃产品语义：

- 这是**设置页**，不是独立主题中心
- “外观”区当前暂时隐藏；深色模式底层保留，但 Profile 不展示开关
- 仓库未分类实体的保留期限在这里配置

---

## 6. 跨域共享能力

| 能力 | 当前活跃用法 | 真相文件 |
|------|-------------|----------|
| 全局壁纸上下文 | 决定页面背景与玻璃亮暗派生 | `src/shared/context/WallpaperContext.js` |
| 全局设计 token | 字体、圆角、玻璃、胶囊、图标尺寸 | `src/shared/theme/designTokens.js` |
| icon-only 按钮体系 | `ToolbarIconButton / GlassAddButton / FloatingGlassPill / InlineIconButton` | `src/shared/components/ui/*` |
| 图谱链接同步 | Markdown @ 提及落到 links 表 | `src/shared/database/*` + `eng-relationship-graph` |

---

## 7. 当前明确不属于活跃功能的东西

这些词或壳不应该再被当成“当前产品能力”：

- `SedimentedItems`
- `booklet / 册`
- 页面独立壁纸设置
- 毛玻璃强度设置页
- `legacy_goal` 白板类型
- `__diary_pile__` 旧日记堆

它们如果还存在，只能按 [legacy_whitelist.md](./legacy/legacy_whitelist.md) 解释。
