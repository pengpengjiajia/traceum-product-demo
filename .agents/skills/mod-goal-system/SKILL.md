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
<Modal presentationStyle="pageSheet">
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
<Modal presentationStyle="pageSheet">
  <ScrollView>
    <View style={card} borderRadius=16>                        ← 一卡到底

      === 面包屑 ===
      <TouchableOpacity>[关联所属阶段 ▾]</TouchableOpacity>     ← ContextPicker 重新归属

      === 标题 ===
      <TextInput inline>{projectTitle}</TextInput>

      === 快捷入口 ===
      <TouchableOpacity row>[✨ 思考与规划]</TouchableOpacity>   ← 白板导航（见规则）
        - parent_id 存在 → getOrCreateGoalBoard(parent_id) → WhiteboardScreen
        - 无 parent_id  → getOrCreateProjectBoard(id) → WhiteboardScreen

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
- **[标题与颜色]**：点击进入 inline 标题编辑，点击头部灵魂色胶囊打开 `ColorLabelPicker` 改变整体主题色。
- **[白板与河流]**：点击白板区 → 进入 `getOrCreateGoalBoard(goalId)`；下方潜入式渲染仅属该目标的 `TimeRiver`。
- **[添加/管理阶段]**：点击底部的 **[+ 添加阶段]** 弹出 Alert 输入阶段名；长按或左滑(Swipeable)现有的阶段行唤出 ActionSheet，用于重命名或删除此阶段。
- **[阶段内项目]**：点击项目所在行 `onProjectPress(project)` → 导航进入对应的 **PlanDetailModal** (项目详情)。

### 项目详情 (PlanDetailModal / ProjectDetailModal)
- **[思考与规划 → 白板]**：⚠️ **铁律** — `parent_id` 存在 → `getOrCreateGoalBoard(parent_id)` 进入父目标白板；无 `parent_id` → `getOrCreateProjectBoard(id)` 进入项目自己的白板。**不再走 ThoughtPile**。
- **[关联所属阶段]**：面包屑设计，点击打开 `ContextPicker`，重新将此项目分配给不同阶段或作为游离项目。
- **[行动管理]**：点击行内行动进入 **ActionDetailModal**；进度条基于『已完成行动数 / 总状态行动数 × 100%』实时计算；**[已完结]** 模块为折叠态，保留历史。
- **[根追溯]**：若项目由想法升级而来，可点击查看其初始的『🌱 根想法』(跳转 `BioDetail`)。

### 规划全景与白板架构 (PlanPanorama & Whiteboard)

> ⚠️ **核心架构哲学：列表是真相源，白板是投影层**
>
> - **列表（Plans/Stages 表）= Source of Truth**：所有目标/阶段/项目/行动的增删改查，必须在列表层完成。数据真实性由列表保证。
> - **白板（board_x/board_y/links）= Visualization Layer**：白板是对列表数据的空间化投影，每次进入白板会自动同步（ensureGoalBoardLayout / ensureGoalProjectLinks）。
> - **白板操作不影响列表数据**：在白板内删除一张卡片，只是从白板移除（`board_x=NULL`），Plans 表的项目记录不受影响，随时可通过「导入」重新添加到白板。
> - **新增即自动投影**：在列表新增 Project 后，下次进入 goal board 会自动出现该卡片（坐标分配）并自动连接归属线（Goal→Project 细灰连线），无需手动操作。

- **[全览列表 (List View)]**：以缩进结构展示 `所有目标 → 阶段 → 项目 → 行动`。是目标系统的信息骨架，用于快速查阅和管理层级。
- **[全景白板 (Unified Board)]**：`PlanPanoramaScreen` 顶部唯一按钮进入的统一画布。核心视觉与结构定义：
  - **`Goal` (卡片节点)**：目标反转为**悬浮的节点卡片**（非框），具象化为大字体+带灵魂色底色的实体卡片，作为关系网络的锚点，支持跨目标连线。
  - **`Stage` (分组框容器)**：当前活跃阶段呈现为 `BoardGroupFrame`（分组框），位于其所属 Goal 卡片的视觉下方。
  - **`Project` (子卡片)**：作为 `PlanWhiteboardCard` 直接放置在 Stage 分组框内部，左侧保留 2px 灵魂色边线标示归属。
  - **`Action` (内嵌列表)**：行动**绝对不**作为独立白板节点。以「细灵魂色竖线 + 行动标题文字」形式列在 Project 卡片内部，**全部展示，无截断，无状态标志（只有文字）**，只读不可拖拽。视觉参照：仓库 ItemCard 的子项展示样式。
  - **唯一核心价值**：用连线展示跨目标的依赖、促进、资源竞争关系——这是列表视图永远做不到的事。
  - **Goal→Project 自动归属连线**：每次进入 goal board，系统自动 upsert `link_origin='auto_goal_project'` 的连线，从 Goal 卡片指向其下所有 Project 卡片。视觉：`strokeWidth=1.5, rgba(180,180,190,0.45)`（柔灰细线，背景结构线）。用户手动连线保持 `strokeWidth=2, soulColor`（重点突出）。编辑模式下自动连线不可点击/删除。
- **[单目标深度白板 (Deep Board)]**：从目标详情的 `[✨ 思考与规划]` 钻取进入。定位为该目标的自由思考草稿本，无结构数据约束。

> **职责说明**：全景白板解决「跨目标战略关联」，TidalFlow 解决「今日执行」，单目标白板解决「目标内发散思考」。三者职责不重叠。

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/VisionDetailModal.js` | 目标详情（~614 行） |
| `Schedule/components/PlanDetailModal.js` | 项目列表详情（~529 行） |
| `Schedule/components/ProjectDetailModal.js` | 独立项目详情（~704 行）— 进度条/行动列表/根想法 |
| `Schedule/screens/PlanPanoramaScreen.js` | 规划全景 |
| `Schedule/components/ScheduleView.js` | 规划 tab 主视图 |
| `shared/hooks/usePlanActions.js` | 创建/更新/删除 plan 的共享逻辑 |
| `shared/components/shared/ContextPicker.js` | 上下文选择器 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色传递** | 目标色向下继承（阶段/项目/行动），不各自独立着色 | ← 子级丢失父级颜色 |
| 🟡 P1 | **一卡到底** | 所有章节在同一张白卡中，`borderRadius: 16` | ← 设计规范 |
| 🟡 P1 | **全景去重** | `stage.actions` 和 `getActiveActions(proj.id)` 不重复渲染（用 Set 去重） | ← 行动重复显示 |
| 🟡 P1 | **根想法追溯** | 项目可追溯 `root_thought_id` → 点击跳转 BioDetail | ← 种植溯源 |
| 🟢 P2 | **目标白板唯一入口** | 全景白板入口仅在 `PlanPanoramaScreen` 顶部；`VisionDetailModal` 不再有白板入口，改为想法模板 | ← 2026-04-03 决策 |
| 🔴 P0 | **Action 不独立上白板** | 全景白板中 Action 绝对不作为独立卡片节点，只内嵌在 Project 卡片内为只读列表 | ← Action 是执行层，属于 TidalFlow 而非白板 |
| 🔴 P0 | **列表是真相源，白板是投影** | Plans/Stages 表是唯一真相。白板操作（删除卡片）不影响列表数据；新增 Project 后下次进入白板自动投影 | ← 2026-03-29 架构决策 |
| 🔴 P0 | **Goal→Project 自动归属连线** | 每次进入 goal board 必须 upsert `link_origin='auto_goal_project'` 连线（幂等）；连线可见（细灰线），编辑模式不可点击删除 | ← 2026-03-29 设计决策 |
| 🟡 P1 | **自动连线 vs 手动连线视觉区分** | auto 线：`strokeWidth=1.5, rgba(180,180,190,0.45)`；手动线：`strokeWidth=2, soulColor` | ← 避免背景线抢主戏 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改 ScheduleScreen 弹窗编排 | `mod-schedule-homepage` |
| 修改行动详情弹窗 | `mod-action-detail` |
| 涉及 @提及链接 | `eng-relationship-graph` |
| 涉及灵魂色/UI 样式 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 灵魂色从目标向下继承到子级？
- [ ] 🟡 全景页行动无重复？
- [ ] 🟡 根想法链接可跳转？
- [ ] 🟡 弹窗间跳转有 100ms 延迟？
- [ ] 🔴 进入 goal board 时是否执行了 `ensureGoalProjectLinks()` 同步归属连线？
- [ ] 🔴 白板删除卡片是否只清空 `board_x/board_y`，不删除 Plans 表记录？
- [ ] 🟡 auto 连线（`link_origin='auto_goal_project'`）是否以细灰线渲染，且编辑模式不可点击？
