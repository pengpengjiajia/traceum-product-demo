---
name: mod-goal-system
description: 涉及目标/阶段/项目层级或规划全景修改时必须参照
---

# 目标层级系统 (Goal System)

> **定位**：Vision → Stage → Project → Action 四级层级 — 回答「我正在朝哪里走」。
>
> **哲学锚点**：`product_philosophy.md` §3.2 种植 — 「四层目标模型不是自上而下的规划，是从想法（土壤）自下而上**生长的树**」

## 模块职责

- ✅ 目标 (Vision/Goal) 详情 — 阶段管理、项目列表、TimeRiver 嵌入
- ✅ 阶段 (Stage) — 目标下的时间段划分，项目归属
- ✅ 项目 (Project) 详情 — 进度条、关联行动、里程碑
- ✅ 规划全景 (PlanPanorama) — 所有目标的树形全览
- ✅ 行动升级 — 行动可升级为独立项目

## 层级数据模型

```
plans 表（单表多态）:
  type: 'goal' | 'project' | 'action'
  parent_id → 父节点 ID
  stage_id → 所属阶段（项目专用）
  status: 'active' | 'done' | 'farewell'
  color_type: 灵魂色
  frequency_type / target_days: 行动频率
```

## 组件树 (Component Tree)

### 目标详情 (VisionDetailModal)

```
<Modal animationType="slide">
  <View style={container}>

    <View row>                                                 ← Header
      [取消]                                        [⋯ / 保存]
    </View>

    <ScrollView>
      <View style={card} borderRadius=16>                      ← ⛔ 一卡到底

        === 顶部标识 ===
        <TouchableOpacity style={capsule}                      ← 灵魂色胶囊
          bg=soulColor+'15', border=soulColor+'30'
          点击 → ColorLabelPicker
        />
        <TextInput inline>{goalTitle}</TextInput>               ← 标题编辑

        === 想法模板 + 河流 ===
        {root_thought_id 存在}
          <想法模板标题行 leaf-outline>  → onPress → navigate BioDetail
          <Bounceable rootThoughtCard>   标题(1行) + 内容摘要(2行，剥离Markdown)
        {root_thought_id 为空}
          <想法模板标题行 灰色>           暂无关联想法（极淡占位）
        <TimeRiver                                             ← 仅显示该目标下行动
          actions = 过滤 parent chain 属于此 goal 的行动
        />

        === 阶段列表 ===
        {stages}.map → <View>
          <Text>{阶段标题 ▾}</Text>                              ← 长按/左滑→ActionSheet(重命名/删除)
          {stage.projects}.map → <TouchableOpacity row>        ← 项目行
            📁 {project.title} (进度条: N%)
            onPress → onProjectPress(proj) → ProjectDetailModal
          </TouchableOpacity>
          <TouchableOpacity>[+ 添加项目]</TouchableOpacity>
        </View>

        <TouchableOpacity>[+ 添加阶段]</TouchableOpacity>      ← Alert 输入阶段名

        <TouchableOpacity style={dangerZone}>                  ← 底部危险区
          🗑️ 删除该目标
        </TouchableOpacity>

      </View>
    </ScrollView>

  </View>
</Modal>
```

### 项目详情 (ProjectDetailModal)

```
<Modal animationType="slide">
  <ScrollView>
    <View style={card} borderRadius=16>                        ← 一卡到底

      === 面包屑 ===
      <TouchableOpacity>[关联所属阶段 ▾]</TouchableOpacity>     ← ContextPicker 重新归属

      === 标题 ===
      <TextInput inline>{projectTitle}</TextInput>

      === 快捷入口 ===
      <TouchableOpacity row>[✨ 思考与规划]</TouchableOpacity>   ← 白板导航（见规则）
        - 统一走 getOrCreatePlanningBoard() → WhiteboardScreen(boardType='panorama')

      === 进度条 ===
      <View style={progressBar}>
        width = completedActions / totalActions * 100%
      </View>

      === 行动列表 ===
      {activeActions}.map → <TouchableOpacity row>
        🎯 {action.title}
        onPress → ActionDetailModal
      </TouchableOpacity>
      <TouchableOpacity>[+ 添加行动]</TouchableOpacity>

      {showCompleted && <Collapsible title="已完结">           ← 折叠态
        {doneActions}.map → <行动行/>
      </Collapsible>}

      {rootThought && <TouchableOpacity>                       ← 根想法追溯
        🌱 根想法: {rootThought.title}
        onPress → push BioDetail
      </TouchableOpacity>}

      <TouchableOpacity style={dangerZone}>🗑️ 删除</TouchableOpacity>

    </View>
  </ScrollView>
</Modal>
```

## 操作映射 (Interaction Map)

### 目标详情 (VisionDetailModal)
- **[标题与颜色]**：点击进入 inline 标题编辑，点击头部灵魂色胶囊打开 `ColorLabelPicker` 改变整体主题色。`ColorLabelPicker` 内部的中性色标签 chip / 色系 tab 统一复用“切换胶囊”合同，inactive 态必须有极淡体块和极轻结构边界。
- **[白板与河流]**：目标详情不再提供单目标白板入口；规划类空间统一从全景规划空间进入。下方仍潜入式渲染仅属该目标的 `TimeRiver`。
- **[添加/管理阶段]**：点击底部的 **[+ 添加阶段]** 弹出 Alert 输入阶段名；长按或左滑(Swipeable)现有的阶段行唤出 ActionSheet，用于重命名或删除此阶段。
- **[阶段内项目]**：点击项目所在行 `onProjectPress(project)` → 导航进入对应的 **PlanDetailModal** (项目详情)。

### 项目详情 (PlanDetailModal / ProjectDetailModal)
- **[思考与规划 → 白板]**：⚠️ **铁律** — 无论项目是否已挂到目标下，都统一 `getOrCreatePlanningBoard()` 进入 `boardType='panorama'` 的规划空间。**不再走 ThoughtPile，也不再创建单目标/单项目白板。**
- **[关联所属阶段]**：面包屑设计，点击打开 `ContextPicker`，重新将此项目分配给不同阶段或作为游离项目。
- **[行动管理]**：点击行内行动进入 **ActionDetailModal**；进度条基于『已完成行动数 / 总状态行动数 × 100%』实时计算；**[已完结]** 模块为折叠态，保留历史。
- **[根追溯]**：若项目由想法升级而来，可点击查看其初始的『🌱 根想法』(跳转 `BioDetail`)。
- **[平台宿主差异]**：`PlanPanoramaScreen` 的 `LayoutAnimation` 开启只能走共享 `enableLayoutAnimationExperimental()`；`PlanDetailModal.styles` 的 monospace 回退只能读取共享 capability，禁止在页面/样式文件再写 `Platform.OS`

### 规划全景与白板架构 (PlanPanorama & Whiteboard)

> ⚠️ **核心架构哲学：列表是真相源，白板是投影层**
>
> - **列表（Plans/Stages 表）= Source of Truth**：所有目标/阶段/项目/行动的增删改查，必须在列表层完成。
> - **白板（planning_board_items/links）= Visualization Layer**：白板是对列表数据的空间化投影。
> - **白板操作不影响列表数据**：在白板内删除卡片只删除 `planning_board_items` 投影记录，Plans 表记录不受影响。
> - **新增即自动投影**：在列表新增 Project 后，下次进入统一规划空间自动出现并连线。

#### ① 列表视图（List View）— 当前架构（2026-04-05 重构）

```
[PlanPanoramaScreen — 列表视角]

  ┌─ GoalCard ─────────────────────────────────────┐
  │ ║ (灵魂色竖条)  目标标题          [状态徽章]  │
  │                                                │
  │  ┌─ StageFrame ─────────────────────────────┐  │
  │  │ 阶段名（小型灰色标签，全大写）          │  │
  │  │                                          │  │
  │  │  ┌─ ProjectCard ─────────────────────┐  │  │
  │  │  │ 项目标题                  进度% │  │  │
  │  │  │ ─────────────────────────────────│  │  │
  │  │  │ · 行动1（只读，截断省略号）       │  │  │
  │  │  │ · 行动2                          │  │  │
  │  │  └──────────────────────────────────┘  │  │
  │  │                                          │  │
  │  │  ┌─ ProjectCard ─────────────────────┐  │  │
  │  │  │ ...                              │  │  │
  │  │  └──────────────────────────────────┘  │  │
  │  └──────────────────────────────────────────┘  │
  └──────────────────────────────────────────────────┘
```

**关键设计决策**（D1–2026-04-05）：
- **Stage = 时间框容器**：描边圆角框（`borderWidth:1, borderColor: soulColor+'35'`），不可折叠，不可点击，只起视觉分组作用。
- **Project = 内嵌行动卡片**：背景卡片，右侧显示进度百分比；下方用分隔线 + 行动 dot 列表内嵌所有行动。
- **Action = 只读内嵌**：细圆点 + 文字，`numberOfLines={1}`，点击项目卡片（不是行动本身）进入项目详情。
- **不允许出现的前缀**：禁止 `项目:`、`阶段01:`、`行动:` 等文字前缀（之前的废弃做法），直接显示标题。
- **顶部 3 个动作按钮走裸图标合同**：PlanPanorama 顶部的地图 / 视图切换 / 新增目标使用 `ToolbarIconButton`，禁止再包底色圆片或改成毛玻璃。
- **全景页平台兼容只走共享 helper**：列表/甘特切换涉及 `LayoutAnimation` 时，只允许复用共享 helper，不允许在 `PlanPanoramaScreen` 本地长 Android 条件分支。

#### ② 甘特视图（Gantt View）— 当前架构（2026-04-05 重构）

层级：**Goal → Project → Action**（Stage 不作为甘特行）

```
[左侧标签列 LABEL_W=140]    [右侧横向滚动时间轴 DAY_W=5px]

● 整合所学知识              ████████████████████ (Goal 条)
  完成个人记录软件           ████████████ (Project 条)
  · 开发功能 V1              ████ (Action 条)
  · 优化性能                 ████
● 拥有健康的身体             ████████████████████
  2026 健身计划              ████████
  · 哑铃塑型                 ████
  · 外环跑步                 ████
                             ↑ 今日红线
```

**关键设计决策**（D2–2026-04-05）：
- **Stage 不成行**：阶段信息仅体现在左列标签的缩进结构，不在甘特区域渲染。
- **无日期 item 渲染 45 天色带**：从今日起向右延伸 45 × 5px = 225px，`opacity * 0.55`（弱于有日期 item），边缘淡出。取代之前不可见的 6px 小圆点。
- **有日期 item**：精确日期条，`opacity = 0.80/0.65/0.45`（goal/project/action）。
- **时间窗口固定**：始终以今日为中心，前 3 个月 + 后 6 个月，`onLayout` 自动滚动到今日位置。
- **行高差异化**：goal:42 / project:36 / action:28，视觉层次清晰。

#### ③ UI0 收口（2026-04-18）

- **全景头部必须有规模摘要**：`PlanPanoramaScreen` 顶部不是只有标题，必须能一眼说明当前目标 / 阶段 / 项目 / 行动规模。
- **甘特使用单一默认密度**：移动端规划全景不再暴露 `紧凑 / 标准 / 聚焦` 三档切换；默认布局必须同时满足“全景浏览可扫读”和“项目卡内部可读”。
- **目标卡 = 摘要层，项目卡 = 执行层**：列表和甘特都要强化这种语义，禁止把目标 / 项目再次画成一套无差别的深色块。
- **未分阶段项目要显式分区**：不能静默混在阶段区里。

- **[全景白板 (Unified Board)]**：`PlanPanoramaScreen` 顶部 🗺️ 按钮进入的统一画布，也是项目详情中的 `[✨ 思考与规划]` 唯一白板入口。
- **[单目标深度白板]**：已废弃，不再是活跃产品路径。

> **职责说明**：统一规划白板解决「跨目标与跨阶段的空间化规划」，TidalFlow 解决「今日执行」。产品不再维护单目标白板这一独立职责层。

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Schedule/components/VisionDetailModal.js` | 目标详情（~614 行） |
| `src/features/Schedule/components/PlanDetailModal.js` | 项目列表详情（~529 行） |
| `src/features/Schedule/components/ProjectDetailModal.js` | 独立项目详情（~704 行）— 进度条/行动列表/根想法 |
| `src/features/Schedule/components/GanttChart.js` | 甘特图 — 左列固定标签（Goal/Project/Action 三层，Stage 不成行） + 右列横向时间轴；无日期 item 渲染45天色带，有日期显示精确条；被 PlanPanoramaScreen 调用 |
| `src/features/Schedule/screens/PlanPanoramaScreen.js` | 规划全景 — 列表/甘特双视角；列表视角：Stage 描边框容器 + Project 内嵌行动卡片 |
| `src/features/Schedule/components/ScheduleView.js` | 规划 tab 主视图 |
| `src/shared/hooks/usePlanActions.js` | 创建/更新/删除 plan 的共享逻辑 |
| `src/shared/components/domain/ContextPicker.js` | 上下文选择器 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色传递** | 目标色向下继承（阶段/项目/行动），不各自独立着色 | ← 子级丢失父级颜色 |
| 🟡 P1 | **一卡到底** | 所有章节在同一张白卡中，`borderRadius: 16` | ← 设计规范 |
| 🟡 P1 | **全景去重** | `getActiveActions(proj.id)` 不重复渲染（stage.actions 废弃，全走 proj 查询） | ← 行动重复显示 |
| 🟡 P1 | **根想法追溯** | 项目可追溯 `root_thought_id` → 点击跳转 BioDetail | ← 种植溯源 |
| 🟢 P2 | **目标白板唯一入口** | 全景白板入口仅在 `PlanPanoramaScreen` 顶部 🗺️ 按钮；`VisionDetailModal` 不再有白板入口 | ← 2026-04-03 决策 |
| 🔴 P0 | **Action 不独立上白板** | 全景白板中 Action 绝对不作为独立卡片节点，只内嵌在 Project 卡片内为只读列表 | ← Action 是执行层 |
| 🔴 P0 | **列表是真相源，白板是投影** | Plans/Stages 表是唯一真相。白板操作（删除卡片）不影响列表数据 | ← 2026-03-29 架构决策 |
| 🔴 P0 | **详情页结构骨架统一** | 目标/项目详情中的中心 badge 走 `MetaBadge`，章节标题走 `SectionHeaderRow`，归属/折叠入口走 `DisclosureRow`，空态走 `EmptyStateBlock`，新增入口走 `InlineCreateAction` | ← 避免 Vision / Project / Panorama 各写一套 |
| 🔴 P0 | **Goal→Project 自动归属连线** | 每次进入统一规划空间必须 upsert `link_origin='auto_goal_project'` 连线（幂等）；细灰线，编辑模式不可点击删除 | ← 2026-03-29 设计决策 |
| 🟡 P1 | **自动连线 vs 手动连线视觉区分** | auto 线：`strokeWidth=1.5, rgba(180,180,190,0.45)`；手动线：`strokeWidth=2, soulColor` | ← 避免背景线抢主戏 |
| 🔴 P0 | **全景 Stage 禁止成行** | 列表视图：Stage = 描边框容器（装项目），不可折叠，不可点击；甘特视图：Stage 完全不渲染为行 | ← 2026-04-05 重构决策 |
| 🔴 P0 | **Action 内嵌 Project 卡片** | 列表视图中 Action 只作为 ProjectCard 内部的只读 dot+文字列表，禁止作为独立行渲染 | ← 2026-04-05 重构决策 |
| 🟡 P1 | **甘特无日期 item = 45 天色带** | 无 start/end date 的 item 从今日起渲染 45 天宽的半透明色带，禁止用不可见的 6px 小圆点 | ← 2026-04-05，圆点不可见 |
| 🔴 P0 | **全景头部不是裸标题** | 顶部必须提供规划规模摘要；禁止退回“只有标题 + 三个按钮”的弱信息状态 | ← 2026-04-18 UI0 |
| 🟡 P1 | **甘特布局不能把复杂度暴露给用户** | 移动端规划全景甘特固定一套默认密度；若可读性不足，应在布局真相源内重构，而不是重新长出用户侧密度切换控件 | ← 2026-04-22 产品收口 |
| 🟡 P1 | **未分阶段项目显式分区** | loose projects 必须在列表中以单独区块呈现，不能悄悄混在阶段区里 | ← 2026-04-18 UI0 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改 ScheduleScreen 弹窗编排 | `mod-schedule-homepage` |
| 修改行动详情弹窗 | `../mod-schedule-homepage/resources/action-detail.md` |
| 涉及 @提及链接 | `eng-relationship-graph` |
| 涉及灵魂色/UI 样式 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 灵魂色从目标向下继承到子级？
- [ ] 🟡 全景页行动无重复？
- [ ] 🟡 根想法链接可跳转？
- [ ] 🟡 弹窗间跳转有 100ms 延迟？
- [ ] 🔴 进入 goal board 时是否执行了 `ensureGoalProjectLinks()` 同步归属连线？
- [ ] 🔴 白板删除卡片是否只删除 `planning_board_items` 投影，不删除 Plans 表记录？
- [ ] 🟡 auto 连线（`link_origin='auto_goal_project'`）是否以细灰线渲染，且编辑模式不可点击？
