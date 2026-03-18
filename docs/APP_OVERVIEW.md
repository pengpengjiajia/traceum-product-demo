# 减熵 App — 全景总览

> 最后更新：2026-03-13
>
> 本文档是工程参考文档，覆盖 App 的完整功能清单、数据模型、UI 组件和基础设施。
> 产品哲学与心理学体系见 [product_philosophy.md](./product_philosophy.md)。

---

# 第一章：功能与数据

本章覆盖 App 的业务功能模块和数据模型。App 围绕「物质生活 → 精神思考 → 行动规划」三位一体构建。

## 1.1 总体架构

```
App 功能 = 仓库（管理物质实体）
         + 想法（管理精神产物）
         + 图谱（可视化关联网络）
         + 当日（此在——打卡、能量、专注、日记）
         + 规划全景（目标→阶段→项目→行动）
         + 设置（个人偏好与数据管理）
```

每个功能模块对应 `src/features/` 下的独立文件夹，内含自己的 `screens/`、`components/`、`hooks/`。

---

## 1.2 功能模块

### 📦 仓库（Home）

| 项 | 内容 |
|---|---|
| **职责** | 管理用户的物质实体（书、数码、衣物等），按自定义分类组织 |
| **关键文件** | `HomeScreen.js`, `ItemCard.js`, `MuseumView.js`, `WishlistView.js` |
| **核心数据** | `categories` 表（分类）、`items` 表（实体）|
| **当前状态** | ✅ 完善 |
| **修改风险** | 🔴 高（HomeScreen.js, AddItemScreen.js）|

**功能清单：**
- 三列网格瀑布流 / 分类折叠两种视图
- 物品状态管理（正在使用 → 蒙尘 → 告别）
- 告别流程（反思 + 照片 + 状态标记 + 迭代关联继任实体）
- 拖拽排序跨栏移动
- 下拉呼出「最近物品」面板（跟手动画+触觉反馈）
- Stack 堆叠（多个同类物品合并展示）
- 全局搜索 + 状态过滤
- 心愿单视图（待购买物品管理）

---

### 💡 想法（Thought）

| 项 | 内容 |
|---|---|
| **职责** | 记录碎片化的想法、日记、将想法归堆/成册 |
| **关键文件** | `ThoughtsScreen.js`, `ThoughtCard.js`, `BookOpenOverlay.js`, `PileSpreadOverlay.js` |
| **核心数据** | `thoughts` 表、`thought_logs` 表、`diaries` 表 |
| **当前状态** | ✅ 完善 |

**功能清单：**
- 想法的创建/编辑/删除（支持图片、@提及物品）
- 想法堆（Pile）：将多个想法归组
- 想法册（Book）：从堆升级为有序章节
- 白板画布预览（拖拽布局卡片位置）
- 日记系统（每日一篇，关联日期）
- 全局热力图（CalendarHeatmap）展示活跃度
- 翻书/卡片展开/堆展开过渡动画
- 批量操作（选择 → 移动/删除/置顶）

**修改备注：**
<!-- 在此处记录你的修改想法 -->

---

### 🌅 当日/此在 (Dasein)

| 项 | 内容 |
|---|---|
| **职责** | 每日的时间性展开：行动打卡 + 情绪追踪 + 能力弧线 + 专注计时 + 日记 + 甘特图 + 最近沉思 |
| **关键文件** | `DaseinView.js`, `FocusTimer.js`, `WeekStrip.js`, `ActionDetailModal.js`, `ProjectGanttChart.js`, `LinkedThoughtsSection.js` |
| **核心数据** | `plans` 表、`habit_logs` 表（含 `mood` 列）、`focus_sessions` 表、`thoughts` 表 |
| **当前状态** | ✅ 完善 |
| **修改风险** | 🔴 高（DaseinView.js, ActionDetailModal.js, useDaseinData.js）|

**功能清单：**
- 行动打卡系统（每日/自定义频率 + 连续天数 + 量化单位）
- 情绪打卡（打卡后 4 级 emoji 选择 😣😐😊🔥，可选，4 秒自动消失）
- 能力弧线（14 天专注走势可视化 + EMA 基线 + 弹性区间）
- 标签能量权重（每个颜色标签自定义权重 0%–100%，影响弧线计算）
- 专注计时器（正计时/倒计时 + 全屏沉浸 + 完成后自动打卡）
- 日记入口（每日一篇，自动保存，卡片展开动画）
- 甘特图（规划全景的缩影，项目时间线预览）
- 最近沉思（关联想法浮现）
- 统计仪表盘（专注/行动/想法）
- 关系图谱覆盖层（上拉呼出）
- 设置覆盖层（底部上滑呼出）

> ℹ️ 行动无告别功能（到期自然结束，不打卡自然暂停）。实体告别仍保留。

---

### 🗺️ 规划全景 (Plan Panorama)

| 项 | 内容 |
|---|---|
| **职责** | 目标分解 + 日程管理 + 四层目标模型 |
| **关键文件** | `PlanPanoramaScreen.js`, `ScheduleView.js`, `ActionCalendarView.js`, `ActionWeekView.js`, `ActionMonthView.js` |
| **核心数据** | `plans` 表（目标/项目/习惯）、`stages` 表、`habit_logs` 表、`focus_sessions` 表 |
| **当前状态** | ✅ 完善 |

**四层目标模型：**

```
愿景 Vision（此生想成为什么）
  └─ 阶段 Stage（战略阶段，如「学习期」「产出期」）
       └─ 项目 Project（战术执行，有明确交付物）
            └─ 行动 Action/Habit（每日原子行为）
```

**功能清单：**
- 目标管理（长期目标 + 阶段叙事 + 项目组织）
- 项目管理（下辖行动 + 任务清单 + 进度）
- 行动创建/编辑（标题、频率、时间、颜色）
- 日视图（24h 时间轴 + 事件拖动 + Apple 日历叠加 + 缩放）
- 周视图（3天列并排 + 事件拖动 + 重叠事件并排）
- 月视图（月历网格 + 事件指示点）
- Apple 日历同步

**修改备注：**
<!-- 在此处记录你的修改想法 -->

---

### 🔗 图谱 (Graph)

| 项 | 内容 |
|---|---|
| **职责** | 可视化实体↔想法↔行动↔目标的关联网络 |
| **关键文件** | `GraphOverlay.js`, `GraphView.js`, `database/graph.js` |
| **核心数据** | `graph_nodes` / `graph_links` / `links` 表 |
| **当前状态** | ✅ 基础完善 |

**功能清单：**
- 关系图谱可视化（力导向图）
- @引用自动建立图谱边
- 反向链接展示（实体被哪些想法引用）
- 多维关联（想法↔实体↔行动↔目标）
- 图谱覆盖层（跟手交互，上拉呼出）

**修改备注：**
<!-- 在此处记录你的修改想法 -->

---

### 🏛️ 博物馆（Museum）

| 项 | 内容 |
|---|---|
| **职责** | 物品详情展示、生命周期管理、自定义属性模板 |
| **关键文件** | `AddItemScreen.js`, `MuseumDetailScreen.js`, `StackDetailScreen.js` |
| **核心数据** | `items` 表 + `item_custom_fields` 表 + `item_logs` 表 |
| **当前状态** | ✅ 完善 |

**功能清单：**
- 物品详情页（One-Card 全屏卡片设计）
- 自定义属性字段（模板系统，可切换）
- 物品生命周期（正在使用 → 蒙尘 → 告别，含反思仪式）
- 图片裁剪（ImageCropModal）
- 笔记列表（NotesList）
- 迭代关联（IterationLinksSection）：同类物品的替换历史
- 习惯日志关联（HabitLogsSection）

---

### ⚙️ 设置（Profile）

| 项 | 内容 |
|---|---|
| **职责** | 用户偏好、数据导入导出、统计概览 |
| **关键文件** | `ProfileScreen.js`, `DataManagementScreen.js`, `DatabaseScreen.js`, `StatisticsScreen.js` |
| **当前状态** | ✅ 基础完善 |

**功能清单：**
- 数据管理（备份/恢复/清除）
- 数据库直查（DatabaseScreen，开发调试用）
- 统计页面

**修改备注：**
<!-- 在此处记录你的修改想法 -->

---

## 1.3 数据模型（SQLite）

App 使用本地 SQLite（`expo-sqlite`），数据库文件为 `db.sqlite`。

### 核心表

| 表 | 用途 | 所属模块 |
|---|---|---|
| `categories` | 物品分类（支持嵌套） | 仓库 |
| `items` | 物品实体 | 仓库/博物馆 |
| `item_custom_fields` | 物品自定义属性 | 博物馆 |
| `item_logs` | 物品使用日志 | 博物馆 |
| `thoughts` | 想法/堆/册 | 想法 |
| `thought_logs` | 想法追加记录 | 想法 |
| `diaries` | 日记 | 想法 |
| `diary_mentions` | 日记@提及关联 | 想法 |
| `plans` | 目标/项目/习惯（type 区分） | 规划 |
| `stages` | 目标阶段 | 规划 |
| `habit_logs` | 打卡记录（日期 + mood 1-4） | 规划 |
| `focus_sessions` | 专注计时记录 | 规划 |
| `goal_milestones` | 里程碑 | 规划 |
| `plan_links` | 规划实体间关联 | 规划 |
| `habit_items` | 习惯-物品关联 | 规划×仓库 |
| `graph_nodes` / `graph_links` | 知识图谱 | 全局 |
| `color_labels` | 自定义颜色标签 | 全局 |

---

# 第二章：UI 与交互

本章覆盖 App 的视觉设计系统、组件库和交互模式。

## 2.1 设计哲学

- **沉浸式**：全屏渐变壁纸 + 毛玻璃（GlassCard）+ 无边框卡片
- **原生感**：iOS 风格的弹跳缩放（Bounceable）、触觉反馈（Haptics）、弥散阴影
- **克制精致**：不堆砌装饰，用「空间 + 字重 + 色条」建立层级
- **跟手交互**：拖拽排序、下拉呼出面板、滑动关闭弹窗，全程 60fps

## 2.2 设计 Token

| Token | 值 |
|---|---|
| 主卡片圆角 | `borderRadius: 24`（One-Card 标准） |
| 次级卡片圆角 | `borderRadius: 16` |
| 玻璃背景色 | `rgba(255,255,255,0.45)` + BlurView |
| 主文字色 | `#1C1C1E` |
| 次文字色 | `#8E8E93` |
| 分割线 | `StyleSheet.hairlineWidth`, `rgba(0,0,0,0.06)` |

## 2.3 共用 UI 组件

| 组件 | 路径 | 职责 |
|---|---|---|
| `GlassCard` | `shared/components/ui/` | 毛玻璃卡片容器，iOS/Android 自适应 |
| `Bounceable` | `shared/components/ui/` | 按压缩放动画包装器 |
| `ProgressRing` | `shared/components/ui/` | 圆环进度条（习惯完成度） |
| `GlassAddButton` | `shared/components/ui/` | 毛玻璃添加按钮 |
| `GlassSlider` | `shared/components/ui/` | 毛玻璃风格滑条 |
| `OptionPickerModal` | `shared/components/ui/` | 通用选择器弹窗 |
| `CustomCalendarModal` | `shared/components/ui/` | 主题感知的日历选择器 |
| `WheelPicker` | `shared/components/ui/` | 滚轮选择器 |
| `SearchOverlay` | `shared/components/ui/` | 全屏搜索覆盖层 |
| `CollapsibleTextEditor` | `shared/components/ui/` | 可折叠的富文本编辑器 |
| `AutocompleteInput` | `shared/components/ui/` | 自动补全输入框 |
| `MarkdownToolbar` | `shared/components/ui/` | Markdown 编辑工具条 |

## 2.4 图表组件

| 组件 | 职责 |
|---|---|
| `EnergyArc` | 能量弧线（当日专注走势） |
| `EnergyHeatmap` | 能量热力图 |
| `CalendarHeatmap` | 年度打卡热力图（GitHub 贡献图风格） |
| `GraphView` | 知识图谱力导向图 |

## 2.5 共用业务组件

| 组件 | 路径 | 职责 |
|---|---|---|
| `DiaryItem` | `shared/components/shared/` | 日记条目渲染 |
| `HabitItem` | `shared/components/shared/` | 习惯/行动条目渲染 |
| `TaskItem` | `shared/components/shared/` | 任务条目渲染 |
| `ColorLabelPicker` | `shared/components/shared/` | 灵魂色选择器 |
| `ContextPicker` | `shared/components/shared/` | 上下文（归属目标/项目）选择器 |

## 2.6 交互模式

### 手势

| 模式 | 实现 | 使用场景 |
|---|---|---|
| 下拉呼出面板 | `usePullDownPanel` | 仓库最近物品、设置面板 |
| 滑动关闭弹窗 | `useSwipeToDismiss` | 所有 Detail Modal |
| 长按拖拽排序 | `useDragReorder` | 仓库物品排序 |
| 关系图谱覆盖层 | `GraphOverlay` PanResponder | 此在页上拉呼出 |

### 弹窗标准

- **One-Card 模式**：全屏高度，`borderRadius: 24`，标题 + 内容 + 底部操作栏
- **统一结构**：ActionDetailModal / PlanDetailModal / VisionDetailModal 复用同一布局逻辑

### 动画

| 动画 | 说明 |
|---|---|
| Tab 切换气泡缩放 | `Animated.spring`，Tab 图标 1→1.15 |
| 想法卡片展开 | `CardExpandOverlay`：从原始位置展开到全屏 |
| 翻书动画 | `BookOpenOverlay`：3D 翻页进入 |
| 堆展开动画 | `PileSpreadOverlay`：堆内卡片扇形散开 |
| 弹窗 Spring | `useNativeDriver` + `spring` 弹入 |

**修改备注：**
<!-- 在此处记录你对 UI 的修改想法 -->

---

# 第三章：基础设施

本章覆盖导航、状态管理、数据库服务、工具函数等底层支撑模块。

## 3.1 导航架构

```
GestureHandlerRootView
└── NavigationContainer
    └── Stack.Navigator
         ├── Main (Tab.Navigator) ─── 3 个 Tab
         │   ├── Warehouse (HomeScreen) ── 仓库
         │   ├── Schedule (ScheduleScreen) ── 当日/此在
         │   └── Thoughts (ThoughtsScreen) ── 想法
         ├── Profile
         ├── PlanPanorama ── 规划全景
         └── Feature Routes (Museum / Thought 子页面)
```

> **图谱**作为覆盖层（GraphOverlay）贴合在当日视图上，不占用独立 Tab。

- Tab 栏：居中悬浮胶囊式（`FloatingCapsuleTabBar`），支持隐藏动画
- Stack 页面：Feature 各自通过 `routes.js` 注册（Museum、Thought、Profile）
- 文件：`src/navigation/AppNavigator.js`

## 3.2 Context 体系

| Context | 文件 | 职责 |
|---|---|---|
| `ThemeContext` | `shared/context/` | 亮/暗主题切换、颜色 Token |
| `WallpaperContext` | `shared/context/` | 壁纸管理（每个 Tab 独立壁纸 + 毛玻璃强度） |
| `TabBarVisibilityContext` | `shared/context/` | 控制底部 Tab 栏隐藏/显示 |

## 3.3 数据库服务层

数据库按领域分区（Domain Partitioning）：

| 文件 | 领域 |
|---|---|
| `database/core.js` | Schema 定义 + 迁移 + 初始化 |
| `database/items.js` | 物品 CRUD |
| `database/categories.js` | 分类 CRUD |
| `database/thoughts.js` | 想法/堆/册 CRUD |
| `database/graph.js` | 图谱节点和关联 |
| `database/plans/planCrud.js` | 目标/项目/习惯 CRUD |
| `database/plans/habits.js` | 打卡记录 |
| `database/plans/stages.js` | 阶段管理 |
| `database/plans/projects.js` | 项目管理 |
| `database/plans/links.js` | 实体间关联 |
| `database/plans/milestones.js` | 里程碑 |
| `database/plans/planLogs.js` | 规划日志 |
| `database/pomodoro.js` | 专注计时 |
| `database/colorLabels.js` | 颜色标签 |
| `database/backup.js` | 备份/恢复 |

统一入口：`database/index.js`（re-export 所有模块）

## 3.4 共用 Hooks

| Hook | 职责 |
|---|---|
| `usePlanNavigation` | 规划实体间的导航跳转逻辑 |
| `usePlanActions` | 创建/编辑/删除规划实体 |
| `usePlanFormState` | 规划表单状态（标题、颜色、频率等） |
| `useHabitActions` | 习惯打卡/取消打卡 |
| `useSubmitHandler` | 想法/日记提交逻辑 |
| `useMentionPicker` | @提及选择器 |
| `usePullDownPanel` | 下拉面板手势 |
| `usePileMenuAction` | 堆/册操作菜单 |

## 3.5 工具函数

| 文件 | 职责 |
|---|---|
| `planHelpers.js` | BFS 遍历目标树、获取项目下所有习惯 |
| `dateHelpers.js` | 日期格式化、相对时间（`getRelativeTime`） |
| `itemHelper.js` | 物品相关计算 |
| `eventBus.js` | 事件总线（跨组件通信） |

## 3.6 服务

| 文件 | 职责 |
|---|---|
| `appleSync.js` | Apple 日历和提醒事项同步 |

## 3.7 主题与常量

- `shared/theme/constants.js`：灵魂色（SOUL_COLORS）、自定义色板、状态映射（STATUS_MAP）

## 3.8 构建与配置

| 文件 | 用途 |
|---|---|
| `app.json` | Expo 应用配置 |
| `eas.json` | EAS 云构建配置 |
| `babel.config.js` | Babel 编译 + 路径别名（`@features/`, `@shared/`） |
| `jsconfig.json` | IDE 路径提示 |

**修改备注：**
<!-- 在此处记录你对基础设施的修改想法 -->

---

# 第四章：交互规范

从 PRD 迁入的关键交互协议，保留以确保手势一致性。

## 4.1 日历视图手势协议

| 操作 | 交互 | 实现方式 |
|------|------|---------|
| 滚动时间轴 | 单指上下滑 | RN ScrollView 原生滚动 |
| 点击行动 | 快速点触 | PanResponder tap 检测（dx<10 && dy<10） |
| 长按拖动调整时间 | 按住400ms + 不松手直接拖动 | PanResponder 在 EventBlock View 上（同一触摸序列） |
| 空白区域创建行动 | 按住600ms | Gesture.LongPress (RNGH) |
| 缩放时间轴 | 双指捏合 | Gesture.Pinch (RNGH) |

> **技术细节**：EventBlock 的 PanResponder 通过 `onPanResponderTerminationRequest` 与 ScrollView 协商——长按前返回 true（允许滚动），长按后返回 false（保持拖动），实现同一触摸序列中长按→拖动的无缝切换。

## 4.2 周视图手势协议

| 操作 | 交互 | 实现方式 |
|------|------|---------|
| 垂直滚动 | 单指上下滑 | RN ScrollView（垂直） |
| 水平滚动日列 | 单指左右滑 | RN ScrollView（水平，同步 header） |
| 长按拖动调整时间 | 按住400ms + 不松手 | PanResponder 在 WeekEventBlock 上 |

> 拖动时同时禁用垂直和水平 ScrollView 的 `scrollEnabled`。

## 4.3 目标详情页 (VisionDetailModal) 设计

```
长期目标
├── 我的初衷 (想法模板，跳转 BioDetail 编辑)
├── 投入轨迹 (EnergyHeatmap)
├── 阶段1
│   ├── 阶段描述 (跳转 BioDetail 编辑)
│   ├── 项目A → ProjectDetailModal
│   └── 项目B
├── 阶段2
│   └── 项目C
└── 未分配项目 (无阶段归属)
    └── 项目D
```

**已移除**：状态选择器（与阶段重复）、顶部统计栏（冗余）
**`···` 菜单**：编辑标题 / 标记完成 / 归档 / 删除

---

# 第五章：改进建议与技术债务

## 5.1 技术债务

| 问题 | 严重程度 | 建议 |
|------|---------|------|
| 5个文件超2000行 | 🔴 高 | 按功能模块拆分为子组件 |
| route.params 传递函数 | 🟡 中 | 迁移到 EventBus 模式 |
| 缺乏自动化测试 | 🟡 中 | 核心工具函数添加单元测试 |
| 样式散落在组件中 | 🟢 低 | 抽取到统一 design tokens |
| 部分组件未用 useMemo/useCallback | 🟢 低 | 减少不必要重渲染 |

## 5.2 体验升级

| # | 问题 | 建议 |
|---|------|------|
| 1 | 行动覆盖层缺少向下拖动关闭 | 添加下拉手势，超阈值(100px)关闭 |
| 2 | 想法输入不适合长文本 | 长按 → 全屏输入模式 |
| 3 | 打卡反馈不够强烈 | 粒子动画 + Haptic + 连续天数徽章 |
| 4 | 仓库卡片缺乏视觉层次 | 蒙尘用灰色模糊，告别用泛黄风格 |

## 5.3 功能增强

| # | 问题 | 建议 |
|---|------|------|
| 5 | 缺少数据导出可视化 | 月度报告 PDF/图片，可分享 |
| 6 | 周/月视图功能较弱 | 周统计汇总、月视图点击展开当天事件 |
| 7 | 缺少引导/空状态 | 空状态引导插图 + 首次使用流程 |
| 8 | Apple 日历仅单向只读 | 支持将行动写入系统日历 |

---

# 附录：文件统计

| 类别 | 文件数 | 代码行数（约） |
|---|---|---|
| Feature 模块 | ~99 | ~30,000 |
| 共享模块 | ~60 | ~12,000 |
| 导航 | 1 | ~330 |
| **合计** | ~160 | ~42,000 |

当下行动操作逻辑:
右滑打卡 → 聚光灯展开 → 释放 → 打卡成功 → 聚光灯原地淡出（opacity → 0，非宽度缩回）
打卡后状态 — 标题划线 + 时间轴绿点 + 指针继续
长按已打卡行 → 聚光灯从淡出状态重新显现（opacity → 1，填满整行）→ 进入可拖拽态
长按后左滑 → 取消打卡；松开不滑 → 聚光灯再淡出